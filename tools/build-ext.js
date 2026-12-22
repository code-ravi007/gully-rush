const esbuild = require('esbuild'), path = require('path');
esbuild.build({ entryPoints: [path.resolve(__dirname, '../src-ext/ext.js')], bundle: true, format: 'iife', minify: true, outfile: path.resolve(__dirname, '../vendor/ext.js'),
  plugins: [{ name: 'three-global', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: path.resolve(__dirname, '../src-ext/three-shim.js') })); } }] }).then(() => console.log('ok'));
