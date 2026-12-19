module.exports = {
  swSrc: 'src/sw.js',
  swDest: 'dist/sw.js',
  globDirectory: 'dist',
  globPatterns: ['index.html', 'assets/**/*.{js,css,svg}', 'manifest.webmanifest'],
  dontCacheBustURLsMatching: /-[0-9a-f]{8}\./,
  additionalManifestEntries: ['/offline.html'],
};
