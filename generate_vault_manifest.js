const fs = require('fs');
const path = require('path');

const vaultDir = path.join(__dirname, 'media', 'vault');
const manifestPath = path.join(vaultDir, 'manifest.json');

const mediaExtensions = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic', '.bmp', '.avif',
  '.mp4', '.mov', '.webm', '.m4v', '.ogv', '.ogg'
]);

const entries = fs.readdirSync(vaultDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'manifest.json')
  .map((entry) => entry.name)
  .filter((name) => mediaExtensions.has(path.extname(name).toLowerCase()) || name.toLowerCase().endsWith('.jpg.jpeg'))
  .sort((left, right) => left.localeCompare(right, 'en', { numeric: true, sensitivity: 'base' }));

const manifest = entries.map((name) => ({ src: name }));

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

console.log(`Updated ${path.relative(__dirname, manifestPath)} with ${manifest.length} entries.`);