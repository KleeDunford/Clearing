/** app.json, plus the one difference the private preview needs: a single script file. */
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_PREVIEW !== "1") return config;
  return {
    ...config,
    plugins: config.plugins.map((plugin) => {
      const [name, options] = [plugin].flat();
      if (name !== "expo-router") return plugin;
      return [name, { ...options, asyncRoutes: { web: false, default: false } }];
    }),
  };
};
