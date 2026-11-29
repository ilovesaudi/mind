// Bundles fb-shim.js (+ Firebase SDK, auth and Firestore only) into ../../site/fb.js
const esbuild = require('esbuild'), path = require('path');
esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'fb-shim.js')], bundle: true, minify: true, format: 'iife', target: ['es2019'], legalComments: 'none',
  outfile: path.join(__dirname, '../../site/fb.js'), logLevel: 'info',
  define: { 'process.env.NODE_ENV': '"production"' }
});
