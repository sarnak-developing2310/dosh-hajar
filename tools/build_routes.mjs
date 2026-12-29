// Builds data/transit.json and data/streets.json. Run from anywhere:  node dosh-hajar/tools/build_routes.mjs [-v]
// Inputs (all on disk): the packed city, data/raw_transit.json, research/*.json, lab/routes/build/inputs.json (OpenStreetMap bus relations, stops and
// points of interest, packed by lab/routes/build/pack_inputs.mjs). The work is done by the modules in lab/routes/build/. Formats: notes/routes.md.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (f) => path.join(ROOT, f), read = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8')), lib = (f) => import(at('lab/routes/' + f));
const { loadCity, loadBuildings } = await lib('city.mjs'), { r1, plen, at: along, D, P } = await lib('build/geo.mjs'), { Roads, trafficAt } = await import(at('src/world/roads.js')); void trafficAt;
const { buildSignals, buildCrossings } = await lib('build/signals.mjs'), { buildRail } = await lib('build/rails.mjs'), { buildMetro } = await lib('build/metro.mjs'), { buildTrams } = await lib('build/trams.mjs'), { buildFerries } = await lib('build/ferries.mjs');
const { buildBuses, buildAutos, kerb } = await lib('build/roadlines.mjs'), { relationArcs } = await lib('build/paths.mjs'), { buildPlaces, CATS } = await lib('build/places.mjs'), { buildNodes, buildWalks } = await lib('build/nodes.mjs'), { buildStands, taxiTariff } = await lib('build/stands.mjs');
const { METRO, metroNames, railService, railBn, railCrowd, DEST } = await lib('build/service.mjs');
const verbose = process.argv.includes('-v'), log = verbose ? console.log : () => {}, T0 = performance.now(), step = (n) => console.log(`${((performance.now() - T0) / 1000).toFixed(1)} s  ${n}`);

const I = read('lab/routes/build/inputs.json'), raw = read('data/raw_transit.json'), road = read('research/road.json'), railR = read('research/rail.json'), metroR = read('research/metro.json'), tramR = read('research/tram_ferry.json');
const info = loadCity(), inside = await loadBuildings(); step('city decoded');

// ---- 1. roads: missing underpasses, streets where buses run both ways, traffic signals
let R = new Roads(info, { links: I.links, signals: [] }); const both = [];
for (const rel of I.bus) for (const t of [9 * 3600, 16 * 3600]) for (const a of relationArcs(R, rel, t).contra) { const e = a >> 1, k = (R.e0[e] + R.e1[e]) >> 1, n = Math.min(k + 1, R.e1[e]), q = [r1((R.X[k] + R.X[n]) / 2), r1((R.Z[k] + R.Z[n]) / 2)]; if (!both.some((b) => b[0] === q[0] && b[1] === q[1])) both.push(q); }
R = new Roads(info, { links: I.links, both, signals: [] }); const signals = buildSignals(R, I.stops); R = new Roads(info, { links: I.links, both, signals }); R.signals.forEach((s, i) => { signals[i][3] = s.cycle = Math.min(s.cycle, s.groups > 2 ? 114 : 138); }); /* nobody waits longer than half a minute */ step(`roads: ${signals.length} signals, ${both.length} two-way repairs`);

// ---- 2. lines
const metro = buildMetro(raw, metroR, null, log).map((l) => { const s = METRO[l.id], n = metroNames(l.id); return { ...l, bn: n.bn, hi: n.hi, min: s.min, svc: s.svc }; });
const RAILCOL = '#3f4668', { lines: railLines, plats, yards } = buildRail(R, raw, railR, log);
const rail = railLines.map((l) => { const s = railService(l.id, railR); return { ...l, bn: railBn(l.id), col: RAILCOL, cars: s.cars, carL: 20.73, ends: [l.st[0].n, l.st[l.st.length - 1].n], svc: s.svc, crowd: s.crowd, dest: DEST[l.id] }; });
const { trams, gaps } = buildTrams(R, raw); const tramX = tramR.trams.running_routes;
const tram = trams.map((l) => { const x = tramX.find((q) => q.no === l.no), c = l.dir.map(plen); for (const s of l.st) s.p = [0, 1].map((d) => (s.s[d] === null ? null : kerb(R, { pts: l.dir[d], c: c[d] }, s.s[d], inside))); return { ...l, sig: l.dir.map((p, d) => tramLights(p, c[d])), col: '#2f7d55', ends: [l.st[0].n, l.st[l.st.length - 1].n], min: x.one_way_min, first: x.first, last: x.last, head: x.headway_min }; });
// lights on the rails: where the track enters the circle of a signal, with the group whose road runs the same way
function tramLights(p, c) { const o = []; R.signals.forEach((S, i) => { let s = -1; for (let q = 0; q < c[c.length - 1]; q += 2) { const v = along(p, c, q); if (D(v, [S.x, S.z]) < S.r) { s = q; break; } } if (s < 25) return; const a = along(p, c, s - 4), b = along(p, c, s + 4), u = (Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI) % Math.PI; let g = 0, best = 9; S.axes.forEach((w, k) => { const e = Math.abs(((u - w + Math.PI * 1.5) % Math.PI) - Math.PI / 2); if (e < best) { best = e; g = k; } }); o.push([r1(s - 1.5), i, g]); }); return o.sort((a, b) => a[0] - b[0]); }
const { ghats, lines: ferry } = buildFerries(info.sdfAt); step(`metro ${metro.length}, rail ${rail.length}, tram ${tram.length}, ferry ${ferry.length}`);
const B = buildBuses(R, I.bus, I.stops, road.buses.useful_routes, inside, log), bus = B.buses, auto = buildAutos(R, B.gaz, road.autos.shared_routes, inside, log); step(`bus ${bus.length}, auto ${auto.length}`);
const crossings = buildCrossings(R, rail, I.stops);

// ---- 3. boarding places, walks between them, stands
const T = { metro, rail, tram, ferry, bus, auto, ghats }; const nodes = buildNodes(R, T, inside), walks = buildWalks(R, nodes), stands = buildStands(R, T, inside); step(`${nodes.length} boarding places, ${walks.length / 3} walks, ${stands.length} stands`);
// changes that are quicker than walking out and in again: [node, node, seconds, note]
const nodeOf = (k, n, line) => nodes.findIndex((q) => q.k === k && q.n === n && (!line || q.l.includes(line))); const changes = [
  [nodeOf('metro', 'Esplanade', 'blue'), nodeOf('metro', 'Esplanade', 'green'), 360, 'Inside the gates: follow the coloured line on the floor'], [nodeOf('metro', 'Noapara', 'blue'), nodeOf('metro', 'Noapara', 'yellow'), 180, 'Inside the gates'],
  [nodeOf('metro', 'Howrah', 'green'), nodeOf('rail', 'Howrah Junction', 'howrah'), 420, 'By the subway'], [nodeOf('metro', 'Howrah', 'green'), nodeOf('rail', 'Howrah Junction', 'ser'), 480, 'By the subway'], [nodeOf('metro', 'Sealdah', 'green'), nodeOf('rail', 'Sealdah', 'north'), 300, 'By the subway'], [nodeOf('metro', 'Sealdah', 'green'), nodeOf('rail', 'Sealdah', 'south'), 330, 'By the subway'],
  [nodeOf('metro', 'Dum Dum', 'blue'), nodeOf('rail', 'Dum Dum Junction'), 270, 'Down the stairs and across'], [nodeOf('metro', 'Dum Dum Cantonment', 'yellow'), nodeOf('rail', 'Dum Dum Cantonment'), 300, ''], [nodeOf('metro', 'Majerhat', 'purple'), nodeOf('rail', 'Majerhat'), 300, ''], [nodeOf('metro', 'Kavi Subhash', 'orange'), nodeOf('rail', 'New Garia'), 300, ''], [nodeOf('metro', 'Rabindra Sarobar', 'blue'), nodeOf('rail', 'Tollygunge'), 360, ''], [nodeOf('rail', 'Sealdah', 'north'), nodeOf('rail', 'Sealdah', 'south'), 270, 'Along the concourse'],
  [nodeOf('metro', 'Dakshineswar', 'blue'), nodeOf('rail', 'Dakshineswar'), 300, ''], [nodeOf('metro', 'Baranagar', 'blue'), nodeOf('rail', 'Baranagar Road'), 300, ''],
]; for (const c of changes) if (c[0] < 0 || c[1] < 0) throw new Error('change without a station: ' + c[3] + ' ' + c);

// ---- 4. places
const { poi, places, count } = buildPlaces(I.pois); log(count);

// ---- 5. write
const round = (l) => ({ ...l, dir: l.dir.map((p) => p.map(pt)) }), pt = (q) => (q[2] ? [r1(q[0]), r1(q[1]), Math.round(q[2] * 100) / 100] : [r1(q[0]), r1(q[1])]); // height is left out when it is 0
const busOut = (l) => { const o = round(l); if (l.am) o.am = l.am.map((q) => q && { ...q, pts: q.pts.map(pt) }); return o; };
const transit = {
  v: 1, note: 'Built by tools/build_routes.mjs. Format: notes/routes.md. Lines, stops and tracks: (c) OpenStreetMap contributors, ODbL. e = 1 marks an estimate.',
  metro: metro.map(round), closed: [{ n: 'Kavi Subhash', bn: 'কবি সুভাষ', line: 'blue', from: 'Shahid Khudiram', note: 'Closed for rebuilding since July 2025. Trains turn at Shahid Khudiram.' }], rail: rail.map(round), yards, tram: tram.map(round), ferry: ferry.map((l) => ({ ...l, col: '#1b7a8c' })), bus: bus.map(busOut), auto: auto.map(round), ghats,
  plats: plats.map((p) => ({ ...p, p: p.p.map((q) => [r1(q[0]), r1(q[1])]) })), stopRef: raw.stopRef, tramGaps: gaps.map((p) => p.map(pt)),
  nodes: nodes.map((n) => (n.k === 'kerb' ? n.p[0] : n)), walks, changes, stands, lights: R.signals.map((s) => [s.cycle, s.shift, s.groups]), crowd: railCrowd(railR),
  fares: { metro: { blue: [[2, 5], [5, 10], [10, 15], [20, 20], [999, 25]], other: [[2, 5], [5, 10], [10, 20], [999, 30]] }, rail: [[20, 5], [45, 10], [70, 15], [80, 20], [115, 25]], platform: 10, bus: [[4, 10], [8, 12], [12, 15], [20, 18], [999, 20]], ac: [[4, 20], [8, 25], [12, 30], [16, 35], [20, 40], [999, 45]], tram: [[4, 6], [999, 7]] }, taxi: taxiTariff(road),
};
const streets = { v: 1, note: 'Built by tools/build_routes.mjs. Format: notes/routes.md. (c) OpenStreetMap contributors, ODbL.', signals, links: I.links, both, crossings: crossings.map((c) => ({ x: r1(c.x), z: r1(c.z), yaw: Math.round(c.yaw * 100) / 100, w: c.w, c: c.c, n: c.name, ref: c.ref.map(([id, a, b]) => [id, r1(a), r1(b)]) })), stops: busStops(), cats: CATS, poi, places };
// bus stops of the map plus every stop of our lines, gathered per kerb: { n, bn, x, z, yaw (the way the bus faces), r: [route numbers], e? }
function busStops() {
  const out = []; for (const l of [...bus, ...tram]) l.st.forEach((s, i) => { for (const d of [0, 1]) { const p = s.p[d]; if (!p) continue; const c = plen(l.dir[d]), a = along(l.dir[d], c, s.s[d] - 2), b = along(l.dir[d], c, s.s[d] + 2), yaw = Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * 100) / 100, tag = l.kind === 'tram' ? 'T' + l.no : l.no; const o = out.find((q) => D([q.x, q.z], p) < 14 && Math.cos(q.yaw - yaw) > 0.5); if (o) { if (!o.r.includes(tag)) o.r.push(tag); } else out.push({ n: s.n, bn: s.bn, x: p[0], z: p[1], yaw, r: [tag], ...(s.e ? { e: 1 } : {}) }); void i; } });
  let more = 0; for (const e of I.stops) { if (e.tags.highway !== 'bus_stop') continue; const p = P(e); if (Math.abs(p[0]) > 16300 || Math.abs(p[1]) > 16300 || out.some((q) => D([q.x, q.z], p) < 45)) continue; const q = R.near(p[0], p[1], { max: 30 }); if (!q || q.c > 4) continue; const s = (p[0] - q.x) * -q.dz + (p[1] - q.z) * q.dx > 0 ? 1 : -1, w = q.w / 2 + 1.5, n = (e.tags['name:en'] || e.tags.name || '').trim(); const g = B.gaz.find((k) => k.ps.some((v) => D(v, p) < 4)); let x = r1(q.x - q.dz * w * s), z = r1(q.z + q.dx * w * s); if (inside(x, z)) { x = r1(p[0]); z = r1(p[1]); } void n; out.push({ n: g ? g.n : q.name ? q.name : '', bn: g ? g.bn : q.bn || '', x, z, yaw: Math.round(Math.atan2(-q.dx * s, -q.dz * s) * 100) / 100, r: [] }); more++; } log('mapped stops without one of our routes', more); return out;
}
const save = (f, o) => { const s = JSON.stringify(o); fs.writeFileSync(at(f), s); return `${f} ${(s.length / 1000).toFixed(0)} k characters, ${(Buffer.byteLength(s) / 1000).toFixed(0)} KB`; };
step(save('data/transit.json', transit)); step(save('data/streets.json', streets));
if (verbose) for (const [k, o] of [['transit', transit], ['streets', streets]]) console.log(k, Object.entries(o).map(([a, b]) => `${a} ${(JSON.stringify(b).length / 1000).toFixed(0)}`).join(', '));
