import fs from 'node:fs';
fs.mkdirSync('dist/server',{recursive:true});
// Keep Sites build compatibility when a project manifest is present.
if (fs.existsSync('.openai/hosting.json')) {
  fs.mkdirSync('dist/.openai',{recursive:true});
  fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
}
const html=fs.readFileSync('src/index.html','utf8');
const qr=fs.readFileSync('src/jsQR.js','utf8');
const worker=fs.readFileSync('src/worker.js','utf8');
fs.writeFileSync('dist/server/index.js','const HTML='+JSON.stringify(html)+';\nconst JSQR='+JSON.stringify(qr)+';\n'+worker);
