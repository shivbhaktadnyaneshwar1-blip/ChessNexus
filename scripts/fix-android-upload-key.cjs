/**
 * One-off: point com.dannyWorks.knightrix EAS credentials at the keystore
 * Play expects (SHA1 1F:6C:08:86:…), which is still on com.chessgame.app credentials.
 */
const path = require('path');

const EAS_ROOT =
  process.env.EAS_CLI_BUILD_ROOT ||
  path.dirname(require.resolve('eas-cli/package.json')) + '/build';

const SessionManager = require(path.join(EAS_ROOT, 'user/SessionManager')).default;
const {
  createGraphqlClient,
} = require(path.join(EAS_ROOT, 'commandUtils/context/contextUtils/createGraphqlClient'));
const androidApi = require(path.join(EAS_ROOT, 'credentials/android/api/GraphqlClient'));
const {
  AndroidAppBuildCredentialsMutation,
} = require(path.join(EAS_ROOT, 'credentials/android/api/graphql/mutations/AndroidAppBuildCredentialsMutation'));
const { AppQuery } = require(path.join(EAS_ROOT, 'graphql/queries/AppQuery'));

const EXPECTED_SHA1 = '1F6C088635CDD6E356C0B174DADF393E448750D1';
const TARGET_PACKAGE = 'com.dannyWorks.knightrix';
const SOURCE_PACKAGES = ['com.chessgame.app', TARGET_PACKAGE];
const PROJECT_FULL_NAME = '@dannyworks/chess-game';

function normalizeSha1(fp) {
  return (fp || '').replace(/:/g, '').toUpperCase();
}

async function main() {
  const analytics = { setActor() {} };
  const sessionManager = new SessionManager(analytics);
  const { authenticationInfo } = await sessionManager.ensureLoggedInAsync({
    nonInteractive: true,
  });
  const graphql = createGraphqlClient(authenticationInfo);

  const app = await AppQuery.byFullNameAsync(graphql, PROJECT_FULL_NAME);
  if (!app) {
    throw new Error(`Expo app not found: ${PROJECT_FULL_NAME}`);
  }
  const account = app.ownerAccount;

  let goodKeystoreId = null;

  for (const androidApplicationIdentifier of SOURCE_PACKAGES) {
    const appLookup = { account, projectName: app.slug, androidApplicationIdentifier };
    const buildList = await androidApi.getAndroidAppBuildCredentialsListAsync(
      graphql,
      appLookup
    );
    for (const bc of buildList) {
      const ks = bc.androidKeystore;
      if (!ks) continue;
      const sha1 = normalizeSha1(ks.sha1CertificateFingerprint);
      console.log(
        `${androidApplicationIdentifier} | ${bc.name} | default=${bc.isDefault} | SHA1=${sha1}`
      );
      if (sha1 === EXPECTED_SHA1) {
        goodKeystoreId = ks.id;
      }
    }
  }

  if (!goodKeystoreId) {
    throw new Error(
      'Could not find the Play upload keystore on EAS. Download from an old backup or request upload key reset in Play Console.'
    );
  }

  const targetLookup = {
    account,
    projectName: app.slug,
    androidApplicationIdentifier: TARGET_PACKAGE,
  };
  const targetList = await androidApi.getAndroidAppBuildCredentialsListAsync(
    graphql,
    targetLookup
  );
  const targetBc =
    targetList.find((bc) => bc.isDefault) ||
    targetList.find((bc) => bc.name === 'production') ||
    targetList[0];

  if (!targetBc) {
    throw new Error(`No EAS build credentials for ${TARGET_PACKAGE}`);
  }

  const currentSha1 = normalizeSha1(targetBc.androidKeystore?.sha1CertificateFingerprint);
  if (currentSha1 === EXPECTED_SHA1) {
    console.log('Upload key already correct on EAS. Nothing to change.');
    return;
  }

  await AndroidAppBuildCredentialsMutation.setKeystoreAsync(
    graphql,
    targetBc.id,
    goodKeystoreId
  );
  console.log(
    `Updated "${targetBc.name}" (${TARGET_PACKAGE}) to use keystore ${goodKeystoreId} (SHA1 ${EXPECTED_SHA1}).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});