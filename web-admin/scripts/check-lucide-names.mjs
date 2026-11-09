// Verifica que cada nombre Lucide del mapa existe en lucide-react instalado.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const icons = require('lucide-react');
const map = JSON.parse(readFileSync(new URL('./icon-map.json', import.meta.url), 'utf8'));
const missing = Object.entries(map).filter(([, lucide]) => !(lucide in icons));
if (missing.length) {
  console.error('Iconos Lucide inexistentes:', missing);
  process.exit(1);
}
console.log(`OK: ${Object.keys(map).length} iconos verificados`);
