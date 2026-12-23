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

/** app.json, plus the room for records, and two things that depend on which build it is. */
module.exports = ({ config }) => {
  const app = { ...config };

  // The private preview is a single script file.
  if (process.env.EXPO_PUBLIC_PREVIEW === "1")
    app.plugins = app.plugins.map((plugin) => {
      const [name, options] = [plugin].flat();
      if (name !== "expo-router") return plugin;
      return [name, { ...options, asyncRoutes: { web: false, default: false } }];
    });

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
