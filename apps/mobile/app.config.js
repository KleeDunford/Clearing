const { withGradleProperties } = require("expo/config-plugins");

/**
 * On Android the records may take up 6 MB unless told otherwise: a few years of evenings, and then
 * nothing more could be saved, however empty the phone is.
 */
const ROOM = { type: "property", key: "AsyncStorage_db_size_in_MB", value: "200" };
const withRoomForYears = (config) =>
  withGradleProperties(config, (android) => {
    android.modResults = android.modResults.filter((p) => p.key !== ROOM.key).concat(ROOM);
    return android;
  });

/**
 * app.json, plus the room for records, and what depends on which build it is.
 *
 * `asyncRoutes` is off in app.json: with it a browser fetched each page when it was first opened and
 * showed 300 ms of empty paper meanwhile. All of them are an eighth more to download, once, and then
 * every page opens at once, also with no connection.
 */
module.exports = ({ config }) => {
  const app = { ...config };

  // Without the online copy nothing leaves the phone, and Apple's privacy file says so (app.json).
  // With it, the file has to match the answers in docs/release/store-readiness.md.
  if (process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY)
    app.ios = {
      ...app.ios,
      privacyManifests: {
        ...app.ios.privacyManifests,
        NSPrivacyCollectedDataTypes: ["EmailAddress", "UserID", "Health", "OtherUserContent"].map(
          (type) => ({
            NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`,
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: [
              "NSPrivacyCollectedDataTypePurposeAppFunctionality",
            ],
          }),
        ),
      },
    };
  return withRoomForYears(app);
};
