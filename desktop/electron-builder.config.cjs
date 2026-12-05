// The three identity values come from Partner Center
// (Product management → Product identity). The GitHub Actions workflow passes them in.
const required = name => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} (see Partner Center → Product identity)`);
  return value;
};

module.exports = {
  appId: 'io.github.lsbjordao.agla',
  productName: 'AGLA Calculator',
  directories: {output: 'dist', buildResources: 'build'},
  files: ['main.js', 'zoom.js', 'web/**/*', 'package.json'],
  win: {icon: 'build/icon.png'},
  appx: {
    identityName: required('APPX_IDENTITY_NAME'),
    publisher: required('APPX_PUBLISHER'),
    publisherDisplayName: required('APPX_PUBLISHER_DISPLAY_NAME'),
    applicationId: 'AGLACalculator',
    displayName: 'AGLA Calculator',
    backgroundColor: 'transparent',
    languages: ['en-US', 'pt-BR'],
    showNameOnTiles: true,
    artifactName: 'AGLA-Calculator-${version}-${arch}.${ext}',
  },
};
