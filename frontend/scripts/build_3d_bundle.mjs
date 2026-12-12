import { build } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const web3dDir = path.resolve(__dirname, '../../smriti_mobile/assets/web_3d');

console.log('📦 Bundling Three.js 3D Living World for Flutter...');
console.log('Source directory:', web3dDir);

try {
  await build({
    root: web3dDir,
    resolve: {
      alias: {
        'three/examples/jsm': path.resolve(__dirname, '../node_modules/three/examples/jsm'),
        'three/addons': path.resolve(__dirname, '../node_modules/three/examples/jsm'),
        'three': path.resolve(__dirname, '../node_modules/three/build/three.module.js')
      }
    },
    build: {
      outDir: web3dDir,
      emptyOutDir: false,
      lib: {
        entry: path.resolve(web3dDir, 'entry_3d.js'),
        name: 'Smriti3DBundle',
        formats: ['iife'],
        fileName: () => 'bundle_3d.js'
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true
        }
      },
      minify: true
    }
  });
  console.log('✅ Three.js 3D Living World bundled successfully into bundle_3d.js!');
} catch (err) {
  console.error('❌ Bundle error:', err);
  process.exit(1);
}
