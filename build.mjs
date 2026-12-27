import fs from 'node:fs';

fs.mkdirSync('dist/server', { recursive: true });
// Keep Sites build compatibility when a project manifest is present.
if (fs.existsSync('.openai/hosting.json')) {
  fs.mkdirSync('dist/.openai', { recursive: true });
  fs.copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json');
}
const javascript = 'text/javascript; charset=utf-8';
const assets = {};

function addAsset(route, file, contentType, cacheControl = 'no-store') {
  assets[route] = {
    body: fs.readFileSync(file, 'utf8'),
    contentType,
    cacheControl,
  };
}

addAsset('/index.html', 'src/index.html', 'text/html; charset=utf-8');
addAsset('/styles.css', 'src/styles.css', 'text/css; charset=utf-8');
addAsset('/icons.svg', 'src/icons.svg', 'image/svg+xml; charset=utf-8');
addAsset('/jsqr.js', 'src/jsQR.js', javascript, 'public, max-age=86400');
for (const name of fs.readdirSync('src/client').sort()) {
  if (name.endsWith('.js'))
    addAsset('/client/' + name, 'src/client/' + name, javascript);
}

const worker = fs.readFileSync('src/worker.js', 'utf8');
fs.writeFileSync(
  'dist/server/index.js',
  'const ASSETS = ' + JSON.stringify(assets) + ';\n' + worker,
);
