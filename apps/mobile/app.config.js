/** app.json, plus the one difference the private preview needs: a single script file. */
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_PREVIEW !== "1") return config;
  return {
    ...config,
    plugins: config.plugins.map((p) =>
      p === "expo-router" ? ["expo-router", { asyncRoutes: { web: false, default: false } }] : p,
    ),
  };
};
