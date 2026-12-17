// Build the self-contained play file: inlines src/logic.cjs and src/game.js
// into src/play-template.html -> play/strada-clone.html
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname);
const template = fs.readFileSync(path.join(root, 'src', 'play-template.html'), 'utf8');
const logic = fs.readFileSync(path.join(root, 'src', 'logic.cjs'), 'utf8');
const game = fs.readFileSync(path.join(root, 'src', 'game.js'), 'utf8');

let out = template.replace('/*__LOGIC__*/', () => logic);
out = out.replace('/*__GAME__*/', () => game);

const outDir = path.join(root, 'play');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'strada-clone.html'), out);
console.log('Built play/strada-clone.html (' + out.length + ' bytes)');
