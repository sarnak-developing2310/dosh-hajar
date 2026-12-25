// Splits a packed .bin into small JSON files (each a list of base64 lines) that download side by side.
// usage: node dosh-hajar/tools/pack_data.mjs <file.bin> <name> <parts>
import fs from 'fs';
const [, , file, name, parts] = process.argv, dir = new URL('../data/', import.meta.url), b = fs.readFileSync(file), k = +parts, step = Math.ceil(b.length / k / 48) * 48;
for (let p = 0; p < k; p++) {
  const q = b.subarray(p * step, (p + 1) * step), L = [];
  for (let i = 0; i < q.length; i += 24576) L.push(JSON.stringify(q.subarray(i, i + 24576).toString('base64')));
  fs.writeFileSync(new URL(`${name}-${String(p).padStart(2, '0')}.json`, dir), '[\n' + L.join(',\n') + '\n]\n');
}
console.log(name, k, 'parts of', (step / 1024).toFixed(0) + ' KB');
