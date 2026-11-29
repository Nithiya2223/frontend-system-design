// workbox-build.config.js: run after your bundler: node workbox-build.config.js. Needs: npm install workbox-build (VERIFY options).
const { injectManifest } = require('workbox-build');
injectManifest({
  swSrc: 'src/sw.js',                       // your service worker source, containing self.__WB_MANIFEST
  swDest: 'dist/sw.js',
  globDirectory: 'dist',
  globPatterns: ['**/*.{js,css,html,woff2}'],   // hashed files: the revision comes from the file name or a content hash
  maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
}).then(({ count, size, warnings }) => { console.log(`precaching ${count} files, ${(size / 1024).toFixed(0)} KB`); warnings.forEach(console.warn); });
