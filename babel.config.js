//exportar la configuracion
module.exports = function(api) {
  //cachea para compilar mas rapido
  api.cache(true);
  return {
    //configuracion base de expo
    presets: ['babel-preset-expo'],
    //pugin de Reanimated
    plugins: ['react-native-reanimated/plugin'],
  };
};
