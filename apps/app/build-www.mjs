// Arma www/ para las apps: la misma página de app/ más el puente con el teléfono (native.js).
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aca = dirname(fileURLToPath(import.meta.url));
const www = join(aca, 'www');

rmSync(www, { recursive: true, force: true });
cpSync(join(aca, '../../app'), www, { recursive: true });
cpSync(join(aca, 'node_modules/@capacitor/core/dist/capacitor.js'), join(www, 'capacitor.js'));
cpSync(join(aca, 'native.js'), join(www, 'native.js'));

const index = join(www, 'index.html'), html = readFileSync(index, 'utf8');
const marca = '<script src="textos.js"></script>';
if (!html.includes(marca)) throw new Error('Cambió index.html: no encuentro dónde poner native.js');
writeFileSync(index, html.replace(marca, `<script src="capacitor.js"></script>\n<script src="native.js"></script>\n${marca}`));
console.log('www listo:', www);
