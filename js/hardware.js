'use strict';
/* Klinik am Seepark – Hardware-Werkstatt: Explosionszeichnung, Bauteile tauschen, Strom und LEDs */
(() => {
const X = window.SEEPARK;
const { el, toast } = X;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

/* ======================= Katalog ======================= */
const CAT = {
  cpu: [
    { id: 'i3-14100', v: 'intel', for: 'pc', name: 'Intel Core i3-14100', socket: 'LGA1700', cores: '4 Kerne (4 P) / 8 Threads', tdp: 60, max: 110, igpu: 'Intel UHD 730', mem: ['DDR4', 'DDR5'], boxed: true },
    { id: 'i5-14400', v: 'intel', for: 'pc', name: 'Intel Core i5-14400', socket: 'LGA1700', cores: '10 Kerne (6 P + 4 E) / 16 Threads', tdp: 65, max: 148, igpu: 'Intel UHD 730', mem: ['DDR4', 'DDR5'], boxed: true },
    { id: 'i5-14400f', v: 'intel', for: 'pc', name: 'Intel Core i5-14400F', socket: 'LGA1700', cores: '10 Kerne (6 P + 4 E) / 16 Threads', tdp: 65, max: 148, igpu: '', mem: ['DDR4', 'DDR5'], boxed: true, note: '„F“ = ohne integrierte Grafik' },
    { id: 'i7-14700k', v: 'intel', for: 'pc', name: 'Intel Core i7-14700K', socket: 'LGA1700', cores: '20 Kerne (8 P + 12 E) / 28 Threads', tdp: 125, max: 253, igpu: 'Intel UHD 770', mem: ['DDR4', 'DDR5'], boxed: false, note: '„K“ = übertaktbar, ohne Boxed-Kühler' },
    { id: 'u5-245k', v: 'intel', for: 'pc', name: 'Intel Core Ultra 5 245K', socket: 'LGA1851', cores: '14 Kerne (6 P + 8 E) / 14 Threads', tdp: 125, max: 159, igpu: 'Intel Graphics (Xe)', mem: ['DDR5'], boxed: false },
    { id: 'r5-5600x', v: 'amd', for: 'pc', name: 'AMD Ryzen 5 5600X', socket: 'AM4', cores: '6 Kerne / 12 Threads', tdp: 65, max: 76, igpu: '', mem: ['DDR4'], boxed: true, note: 'AM4: Pins an der CPU (PGA)' },
    { id: 'r5-5600g', v: 'amd', for: 'pc', name: 'AMD Ryzen 5 5600G', socket: 'AM4', cores: '6 Kerne / 12 Threads', tdp: 65, max: 88, igpu: 'Radeon Vega 7', mem: ['DDR4'], boxed: true, note: '„G“ = mit integrierter Grafik' },
    { id: 'r5-7600', v: 'amd', for: 'pc', name: 'AMD Ryzen 5 7600', socket: 'AM5', cores: '6 Kerne / 12 Threads', tdp: 65, max: 88, igpu: 'Radeon (2 CUs)', mem: ['DDR5'], boxed: true },
    { id: 'r7-7800x3d', v: 'amd', for: 'pc', name: 'AMD Ryzen 7 7800X3D', socket: 'AM5', cores: '8 Kerne / 16 Threads', tdp: 120, max: 162, igpu: 'Radeon (2 CUs)', mem: ['DDR5'], boxed: false, note: '„X3D“ = zusätzlicher Cache, beliebt für Spiele' },
    { id: 'r9-7950x', v: 'amd', for: 'pc', name: 'AMD Ryzen 9 7950X', socket: 'AM5', cores: '16 Kerne / 32 Threads', tdp: 170, max: 230, igpu: 'Radeon (2 CUs)', mem: ['DDR5'], boxed: false },
    { id: 'xeon-4410y', v: 'intel', for: 'server', name: 'Intel Xeon Silver 4410Y', socket: 'LGA4677', cores: '12 Kerne / 24 Threads', tdp: 150, max: 150, igpu: '', mem: ['DDR5 RDIMM'], sockets: 2, boxed: false },
    { id: 'xeon-4514y', v: 'intel', for: 'server', name: 'Intel Xeon Silver 4514Y', socket: 'LGA4677', cores: '16 Kerne / 32 Threads', tdp: 150, max: 150, igpu: '', mem: ['DDR5 RDIMM'], sockets: 2, boxed: false },
    { id: 'epyc-9124', v: 'amd', for: 'server', name: 'AMD EPYC 9124', socket: 'SP5', cores: '16 Kerne / 32 Threads', tdp: 200, max: 200, igpu: '', mem: ['DDR5 RDIMM'], sockets: 2, boxed: false },
    { id: 'epyc-9354p', v: 'amd', for: 'server', name: 'AMD EPYC 9354P', socket: 'SP5', cores: '32 Kerne / 64 Threads', tdp: 280, max: 280, igpu: '', mem: ['DDR5 RDIMM'], sockets: 1, boxed: false, note: '„P“ = nur für 1-Sockel-Systeme' },
  ],
  board: [
    { id: 'b760-ddr5', v: 'intel', for: 'pc', name: 'Mainboard Intel B760 (ATX, DDR5)', socket: 'LGA1700', mem: 'DDR5', slots: 4, ff: 'ATX', color: '#1f2937' },
    { id: 'b760-ddr4', v: 'intel', for: 'pc', name: 'Mainboard Intel B760 (Micro-ATX, DDR4)', socket: 'LGA1700', mem: 'DDR4', slots: 2, ff: 'mATX', color: '#203a2f' },
    { id: 'z790', v: 'intel', for: 'pc', name: 'Mainboard Intel Z790 (ATX, DDR5, übertaktbar)', socket: 'LGA1700', mem: 'DDR5', slots: 4, ff: 'ATX', color: '#111827' },
    { id: 'b860', v: 'intel', for: 'pc', name: 'Mainboard Intel B860 (ATX, DDR5)', socket: 'LGA1851', mem: 'DDR5', slots: 4, ff: 'ATX', color: '#1e293b' },
    { id: 'a520', v: 'amd', for: 'pc', name: 'Mainboard AMD A520 (Micro-ATX, DDR4)', socket: 'AM4', mem: 'DDR4', slots: 2, ff: 'mATX', color: '#2a2f3a' },
    { id: 'b550', v: 'amd', for: 'pc', name: 'Mainboard AMD B550 (ATX, DDR4)', socket: 'AM4', mem: 'DDR4', slots: 4, ff: 'ATX', color: '#26303d' },
    { id: 'b650', v: 'amd', for: 'pc', name: 'Mainboard AMD B650 (ATX, DDR5)', socket: 'AM5', mem: 'DDR5', slots: 4, ff: 'ATX', color: '#1c2533' },
    { id: 'x670e', v: 'amd', for: 'pc', name: 'Mainboard AMD X670E (ATX, DDR5, PCIe 5.0)', socket: 'AM5', mem: 'DDR5', slots: 4, ff: 'ATX', color: '#151b26' },
    { id: 'srv-c741', v: 'intel', for: 'server', name: 'Server-Mainboard Intel C741 (2 Sockel)', socket: 'LGA4677', mem: 'DDR5 RDIMM', slots: 16, sockets: 2, ff: 'Server', color: '#1d3a5f' },
    { id: 'srv-sp5', v: 'amd', for: 'server', name: 'Server-Mainboard AMD SP5 (1 Sockel)', socket: 'SP5', mem: 'DDR5 RDIMM', slots: 12, sockets: 1, ff: 'Server', color: '#3b2f4a' },
    { id: 'srv-sp5-2p', v: 'amd', for: 'server', name: 'Server-Mainboard AMD SP5 (2 Sockel)', socket: 'SP5', mem: 'DDR5 RDIMM', slots: 16, sockets: 2, ff: 'Server', color: '#3b2f4a' },
  ],
  ram: [
    { id: 'ddr4-2x8', for: 'pc', name: '2 × 8 GB DDR4-3200', type: 'DDR4', sticks: 2, gb: 16 },
    { id: 'ddr4-2x16', for: 'pc', name: '2 × 16 GB DDR4-3200', type: 'DDR4', sticks: 2, gb: 32 },
    { id: 'ddr5-2x16', for: 'pc', name: '2 × 16 GB DDR5-5600', type: 'DDR5', sticks: 2, gb: 32 },
    { id: 'ddr5-2x32', for: 'pc', name: '2 × 32 GB DDR5-5600', type: 'DDR5', sticks: 2, gb: 64 },
    { id: 'ddr5-4x16', for: 'pc', name: '4 × 16 GB DDR5-5600', type: 'DDR5', sticks: 4, gb: 64 },
    { id: 'rdimm-4x32', for: 'server', name: '4 × 32 GB DDR5-4800 RDIMM (ECC)', type: 'DDR5 RDIMM', sticks: 4, gb: 128 },
    { id: 'rdimm-8x32', for: 'server', name: '8 × 32 GB DDR5-4800 RDIMM (ECC)', type: 'DDR5 RDIMM', sticks: 8, gb: 256 },
    { id: 'rdimm-16x32', for: 'server', name: '16 × 32 GB DDR5-4800 RDIMM (ECC)', type: 'DDR5 RDIMM', sticks: 16, gb: 512 },
    { id: 'ddr5-4x16-srv', for: 'server', name: '4 × 16 GB DDR5-5600 (Desktop, ohne ECC)', type: 'DDR5', sticks: 4, gb: 64 },
  ],
  gpu: [
    { id: 'none', for: 'pc', name: 'keine – Grafik der CPU nutzen', w: 0 },
    { id: 'rtx4060', for: 'pc', name: 'NVIDIA GeForce RTX 4060', w: 115, fans: 2, color: '#1f2937' },
    { id: 'rx7600', for: 'pc', name: 'AMD Radeon RX 7600', w: 165, fans: 2, color: '#3f1d1d' },
    { id: 'rx7800xt', for: 'pc', name: 'AMD Radeon RX 7800 XT', w: 263, fans: 3, color: '#3f1d1d' },
    { id: 'rtx4080s', for: 'pc', name: 'NVIDIA GeForce RTX 4080 Super', w: 320, fans: 3, color: '#111827' },
    { id: 'bmc', for: 'server', name: 'Basis-Grafik des Server-Managements (BMC)', w: 0 },
  ],
  psu: [
    { id: 'psu-300', for: 'pc', name: 'Netzteil 300 W', w: 300 },
    { id: 'psu-550', for: 'pc', name: 'Netzteil 550 W (80 PLUS Bronze)', w: 550 },
    { id: 'psu-750', for: 'pc', name: 'Netzteil 750 W (80 PLUS Gold)', w: 750 },
    { id: 'psu-1000', for: 'pc', name: 'Netzteil 1000 W (80 PLUS Platinum)', w: 1000 },
    { id: 'srv-800x1', for: 'server', name: '1 × 800 W (ohne Redundanz)', w: 800, n: 1 },
    { id: 'srv-800x2', for: 'server', name: '2 × 800 W redundant (Hot-Plug)', w: 800, n: 2 },
    { id: 'srv-1600x2', for: 'server', name: '2 × 1600 W redundant (Hot-Plug)', w: 1600, n: 2 },
  ],
  storage: [
    { id: 'nvme-1tb', for: 'pc', name: 'NVMe-SSD 1 TB (M.2)', w: 6, kind: 'nvme' },
    { id: 'sata-500', for: 'pc', name: 'SATA-SSD 500 GB', w: 4, kind: 'ssd' },
    { id: 'hdd-2tb', for: 'pc', name: 'Festplatte (HDD) 2 TB', w: 8, kind: 'hdd' },
    { id: 'none', for: 'pc', name: 'kein Laufwerk', w: 0, kind: 'none' },
    { id: 'srv-r1r5', for: 'server', name: '2 × SSD (RAID 1, System) + 4 × HDD 8 TB (RAID 5, Daten)', w: 50, kind: 'raid', drives: 6 },
    { id: 'srv-r1', for: 'server', name: '2 × SSD (RAID 1)', w: 10, kind: 'raid', drives: 2 },
    { id: 'srv-none', for: 'server', name: 'keine Laufwerke', w: 0, kind: 'none', drives: 0 },
  ],
  cooler: [
    { id: 'boxed', for: 'pc', name: 'Boxed-Kühler (liegt manchen CPUs bei)', cap: 90, kind: 'boxed' },
    { id: 'tower', for: 'pc', name: 'Tower-Luftkühler', cap: 220, kind: 'tower' },
    { id: 'aio', for: 'pc', name: 'AIO-Wasserkühlung 360 mm', cap: 300, kind: 'aio' },
    { id: 'srv-passive', for: 'server', name: 'Passive Kühlkörper + Gehäuselüfter', cap: 300, kind: 'passive' },
  ],
  case: [
    { id: 'atx-midi', for: 'pc', name: 'Midi-Tower (ATX und Micro-ATX)', fits: ['ATX', 'mATX'] },
    { id: 'matx', for: 'pc', name: 'Mini-Tower (nur Micro-ATX)', fits: ['mATX'] },
    { id: 'rack-2u', for: 'server', name: '2-HE-Rackgehäuse (19 Zoll)', fits: ['Server'] },
  ],
};
const SLOT_NAMES = { cpu: 'Prozessor (CPU)', board: 'Mainboard', ram: 'Arbeitsspeicher (RAM)', gpu: 'Grafikkarte (GPU)', psu: 'Netzteil', storage: 'Speicher', cooler: 'CPU-Kühler', case: 'Gehäuse' };
const SLOTS = ['case', 'board', 'cpu', 'cooler', 'ram', 'gpu', 'storage', 'psu'];
const item = (slot, id) => CAT[slot].find(x => x.id === id);
const KIND = d => d.type === 'server' ? 'server' : d.type === 'pc' ? 'pc' : d.type === 'switch' ? 'switch' : 'router';
const SUPPORTED = ['pc', 'server', 'switch', 'router', 'firewall'];

/* ======================= Standardausstattung ======================= */
const BUILD = {
  intel: { case: 'atx-midi', board: 'b760-ddr5', cpu: 'i5-14400', cooler: 'boxed', ram: 'ddr5-2x16', gpu: 'none', storage: 'nvme-1tb', psu: 'psu-550' },
  amd: { case: 'atx-midi', board: 'b650', cpu: 'r5-7600', cooler: 'boxed', ram: 'ddr5-2x16', gpu: 'none', storage: 'nvme-1tb', psu: 'psu-550' },
  amdGamer: { case: 'atx-midi', board: 'b650', cpu: 'r7-7800x3d', cooler: 'tower', ram: 'ddr5-2x32', gpu: 'rx7600', storage: 'nvme-1tb', psu: 'psu-750' },
  srvIntel: { case: 'rack-2u', board: 'srv-c741', cpu: 'xeon-4410y', cooler: 'srv-passive', ram: 'rdimm-8x32', gpu: 'bmc', storage: 'srv-r1r5', psu: 'srv-800x2' },
  srvAmd: { case: 'rack-2u', board: 'srv-sp5', cpu: 'epyc-9124', cooler: 'srv-passive', ram: 'rdimm-4x32', gpu: 'bmc', storage: 'srv-r1', psu: 'srv-800x2' },
};
function hwEnsure(d) {
  if (d.hw && d.hw.kind) return d.hw;
  const k = KIND(d);
  const hw = { kind: k, on: true, plug: k === 'server' ? [true, true] : [true], parts: null, cpus: 1 };
  if (k === 'pc') hw.parts = { ...(/IT/.test(d.name) ? BUILD.amdGamer : /ST2|SL|HOME/.test(d.name) ? BUILD.amd : BUILD.intel) };
  if (k === 'server') { const amd = /INTRA|PORTAL/.test(d.name); hw.parts = { ...(amd ? BUILD.srvAmd : BUILD.srvIntel) }; hw.cpus = amd ? 1 : 2; }
  if (k === 'switch') hw.parts = { psu: 'intern' };
  if (k === 'router') hw.parts = { psu: 'intern' };
  d.hw = hw; recompute(d);
  return hw;
}

/* ======================= Prüfung ======================= */
function evaluate(d) {
  const hw = hwEnsure(d), k = hw.kind, errors = [], warns = [], info = [];
  if (k === 'switch' || k === 'router') return { errors, warns, info, watts: k === 'switch' ? 18 : 25, psuW: k === 'switch' ? 30 : 60 };
  const p = hw.parts, g = s => item(s, p[s]);
  const cpu = g('cpu'), board = g('board'), ram = g('ram'), gpu = g('gpu'), psu = g('psu'), sto = g('storage'), cool = g('cooler'), cas = g('case');
  const err = (stage, msg) => errors.push({ stage, msg });
  if (!cas.fits.includes(board.ff)) err('BAU', `Das ${board.ff}-Mainboard passt nicht in das Gehäuse „${cas.name}“.`);
  if (cpu.socket !== board.socket) err('CPU', `CPU-Sockel ${cpu.socket} passt nicht zum Mainboard-Sockel ${board.socket}.`);
  const cpus = k === 'server' ? Math.min(hw.cpus || 1, board.sockets || 1) : 1;
  if (k === 'server' && (hw.cpus || 1) > (board.sockets || 1)) warns.push(`Das Mainboard hat nur ${board.sockets} Sockel – es wird 1 CPU verwendet.`);
  if (k === 'server' && cpus > (cpu.sockets || 1)) err('CPU', `${cpu.name} ist nur für Systeme mit einem Sockel gedacht (P-Modell).`);
  if (!ram.type.startsWith(board.mem.split(' ')[0]) || (board.mem.includes('RDIMM') !== ram.type.includes('RDIMM'))) err('DRAM', `Arbeitsspeicher ${ram.type} passt nicht – das Mainboard braucht ${board.mem}.`);
  if (ram.sticks > board.slots) err('DRAM', `${ram.sticks} Module, aber das Mainboard hat nur ${board.slots} Steckplätze.`);
  if (!errors.some(e => e.stage === 'CPU') && !cpu.mem.some(m => m === ram.type || (m.includes('RDIMM') && ram.type.includes('RDIMM')))) err('DRAM', `${cpu.name} unterstützt ${cpu.mem.join(' oder ')}, nicht ${ram.type}.`);
  if (k === 'pc' && gpu.id === 'none' && !cpu.igpu) err('VGA', `Keine Grafikkarte und ${cpu.name} hat keine integrierte Grafik – der Bildschirm bleibt schwarz.`);
  if (sto.kind === 'none') err('BOOT', 'Kein Laufwerk eingebaut – es gibt nichts zum Starten (kein Betriebssystem).');
  const watts = 45 + cpu.max * cpus + gpu.w + ram.sticks * 4 + sto.w + (k === 'server' ? 60 : 10);
  const psuW = psu.w;
  if (watts > psuW) err('PWR', `Das Netzteil (${psuW} W) ist zu schwach für etwa ${watts} W Spitzenlast – der Rechner schaltet sich ab.`);
  else if (watts > psuW * 0.8) warns.push(`Das Netzteil ist mit etwa ${Math.round(watts / psuW * 100)} % stark ausgelastet. Empfehlung: etwa 20–30 % Reserve.`);
  if (cool.kind === 'boxed' && !cpu.boxed) warns.push(`${cpu.name} wird ohne Kühler verkauft – ein Boxed-Kühler müsste extra besorgt werden.`);
  if (cool.cap < cpu.tdp) warns.push(`Der Kühler (bis ca. ${cool.cap} W) ist für ${cpu.name} (${cpu.tdp} W) zu schwach – die CPU drosselt sich (Throttling).`);
  if (k === 'server') {
    if (psu.n < 2) warns.push('Nur ein Netzteil: Fällt es aus, steht der Server. Server haben üblicherweise zwei (redundant).');
    else if (hw.plug.filter(Boolean).length === 1) warns.push('Nur ein Netzteil hat Strom – die Redundanz ist verloren (gelbe LED).');
    if (!ram.type.includes('RDIMM')) info.push('Server nutzen ECC-RAM (RDIMM): Speicherfehler werden erkannt und korrigiert.');
  }
  if (k === 'pc' && cpu.v !== (gpu.id.startsWith('r') && gpu.id !== 'none' ? 'amd' : cpu.v)) info.push('CPU und Grafikkarte dürfen von verschiedenen Herstellern sein – das ist kein Problem.');
  return { errors, warns, info, watts, psuW, cpu, board, ram, gpu, psu, sto, cool, cas, cpus };
}
const plugged = d => d.hw.plug.some(Boolean);
function recompute(d) {
  const hw = d.hw; const e = evaluate(d);
  const blocking = e.errors.length > 0;
  hw.state = !plugged(d) ? 'nostrom' : !hw.on ? 'aus' : blocking ? 'fehler' : 'an';
  hw.up = hw.state === 'an';
  hw.reason = hw.state === 'nostrom' ? 'kein Strom angeschlossen' : hw.state === 'aus' ? 'ausgeschaltet' : blocking ? `Startfehler: ${e.errors[0].msg}` : '';
  return e;
}
function commit(d, msg) { recompute(d); X.changed(); renderHW(); if (msg) toast(msg); }

/* ======================= Zeichnen: Isometrie ======================= */
const C = Math.cos(Math.PI / 6), S0 = 0.5;
let BB;
const P = (x, y, z) => { const p = [(x - y) * C, (x + y) * S0 - z]; if (BB) { BB.x0 = Math.min(BB.x0, p[0]); BB.x1 = Math.max(BB.x1, p[0]); BB.y0 = Math.min(BB.y0, p[1]); BB.y1 = Math.max(BB.y1, p[1]); } return p; };
const pts = a => a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function box(g, b, col, o = {}) {
  const { x, y, z, w, d, h } = b;
  const gg = sv('g', { class: 'iso' + (o.cls ? ' ' + o.cls : ''), opacity: o.op ?? null }, g);
  const st = { stroke: o.stroke || 'rgba(15,23,42,.35)', 'stroke-width': 0.8, 'stroke-linejoin': 'round' };
  sv('polygon', { points: pts([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]), fill: shade(col, -0.22), ...st }, gg);
  sv('polygon', { points: pts([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)]), fill: shade(col, -0.08), ...st }, gg);
  sv('polygon', { points: pts([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]), fill: shade(col, 0.12), ...st }, gg);
  return gg;
}
const top = (g, b) => { const [tx, ty] = P(b.x, b.y, b.z + b.h); return sv('g', { transform: `matrix(${C},${S0},${-C},${S0},${tx},${ty})` }, g); };
const front = (g, b) => { const [tx, ty] = P(b.x, b.y + b.d, b.z + b.h); return sv('g', { transform: `matrix(${C},${S0},0,1,${tx},${ty})` }, g); };
const side = (g, b) => { const [tx, ty] = P(b.x + b.w, b.y + b.d, b.z + b.h); return sv('g', { transform: `matrix(${C},${-S0},0,1,${tx},${ty})` }, g); };
function wire(g, b, o = {}) {
  const { x, y, z, w, d, h } = b; const e = [[P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h), P(x, y, z + h)], [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y, z)], [P(x, y + d, z), P(x, y + d, z + h)], [P(x + w, y + d, z), P(x + w, y + d, z + h)], [P(x + w, y, z), P(x + w, y, z + h)]];
  e.forEach(l => sv('polyline', { points: pts(l), fill: 'none', stroke: o.color || '#64748b', 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: o.op ?? 1 }, g));
}
const fanTop = (g, b, cx, cy, r, col = '#0f172a') => { const t = top(g, b); sv('circle', { cx, cy, r, fill: col, stroke: '#475569', 'stroke-width': 1 }, t); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; sv('path', { d: `M${cx} ${cy} q${Math.cos(a) * r * .5} ${Math.sin(a) * r * .5} ${Math.cos(a + .6) * r * .9} ${Math.sin(a + .6) * r * .9}`, stroke: '#64748b', 'stroke-width': 2, fill: 'none' }, t); } sv('circle', { cx, cy, r: r * .25, fill: '#334155' }, t); return t; };
const txt = (g, x, y, s, size = 7, col = '#e2e8f0', anchor = 'middle') => { const t = sv('text', { x, y, 'font-size': size, fill: col, 'text-anchor': anchor, 'font-family': 'system-ui, sans-serif', 'font-weight': 600 }, g); t.textContent = s; return t; };
const ex = (b, t, dx = 0, dy = 0, dz = 0) => ({ ...b, x: b.x + dx * t, y: b.y + dy * t, z: b.z + dz * t });

/* Teile eines Geräts mit Position (zusammengebaut) und Explosionsrichtung */
function partsFor(d, e, t) {
  const hw = d.hw, k = hw.kind, L = [];
  const add = (key, b, dir, draw, label) => L.push({ key, b: ex(b, t, ...dir), draw, label });
  const q = qstage(d, e);
  if (k === 'pc') {
    const { cpu, board, ram, gpu, psu, sto, cool } = e, mATX = board.ff === 'mATX';
    const BW = mATX ? 140 : 170, BD = mATX ? 130 : 150;
    add('tray', { x: 0, y: 0, z: 0, w: 300, d: 220, h: 6 }, [0, 0, 0], (g, b) => box(g, b, '#334155'));
    add('board', { x: 30, y: 20, z: 6, w: BW, d: BD, h: 4 }, [0, 0, 8], (g, b) => drawBoard(g, b, board, cpu, q), `Mainboard · ${board.name.replace('Mainboard ', '')}`);
    if (sto.kind === 'nvme') add('nvme', { x: 50, y: 98, z: 10, w: 44, d: 10, h: 2 }, [0, 40, 40], (g, b) => { box(g, b, '#0f3d2e'); const tp = top(g, b); for (let i = 0; i < 3; i++) sv('rect', { x: 6 + i * 12, y: 2, width: 9, height: 6, fill: '#111827' }, tp); }, `SSD · ${sto.name}`);
    add('cpu', { x: 88, y: 48, z: 10, w: 26, d: 26, h: 4 }, [0, 0, 80], (g, b) => drawCPU(g, b, cpu), `CPU · ${cpu.name} (${cpu.socket})`);
    const ramX = mATX ? 128 : 150;
    for (let i = 0; i < Math.min(ram.sticks, board.slots, 4); i++) add('ram' + i, { x: ramX + i * 8, y: 30, z: 10, w: 4, d: 84, h: 26 }, [30, 0, 110], (g, b) => drawRAM(g, b, ram), i === 0 ? `RAM · ${ram.name}` : null);
    if (cool.kind === 'aio') {
      add('pump', { x: 86, y: 46, z: 14, w: 30, d: 30, h: 12 }, [0, 0, 150], (g, b) => { box(g, b, '#1f2937'); const tp = top(g, b); sv('circle', { cx: 15, cy: 15, r: 10, fill: '#0ea5e9', opacity: .7 }, tp); }, `Kühler · ${cool.name}`);
      add('rad', { x: 30, y: 4, z: 150, w: 170, d: 34, h: 14 }, [0, 0, 70], (g, b) => { box(g, b, '#111827'); [28, 85, 142].forEach(cx => fanTop(g, b, cx, 17, 14)); }, null);
    } else {
      const h = cool.kind === 'tower' ? 70 : 22, w = cool.kind === 'tower' ? 50 : 44;
      add('cooler', { x: 101 - w / 2, y: 61 - w / 2, z: 14, w, d: w, h }, [0, 0, 160], (g, b) => { box(g, b, cool.kind === 'tower' ? '#94a3b8' : '#475569'); const fr = front(g, b); for (let i = 4; i < b.h - 2; i += 4) sv('line', { x1: 2, y1: i, x2: b.w - 2, y2: i, stroke: 'rgba(15,23,42,.25)' }, fr); fanTop(g, b, b.w / 2, b.d / 2, b.w * 0.42); }, `Kühler · ${cool.name}`);
    }
    if (gpu.id !== 'none') add('gpu', { x: 30, y: 125, z: 18, w: Math.min(190, 110 + gpu.w / 4), d: 34, h: 16 }, [0, 130, 40], (g, b) => { box(g, b, gpu.color || '#1f2937'); const n = gpu.fans || 2; for (let i = 0; i < n; i++) fanTop(g, b, b.w / (n * 2) * (2 * i + 1), b.d / 2, 13); const fr = front(g, b); txt(fr, b.w / 2, 11, gpu.name.replace('NVIDIA GeForce ', '').replace('AMD Radeon ', ''), 6, '#cbd5e1'); }, `GPU · ${gpu.name} (${gpu.w} W)`);
    add('psu', { x: 210, y: 140, z: 6, w: 80, d: 70, h: 52 }, [120, 0, 0], (g, b) => { box(g, b, '#1f2937'); fanTop(g, b, 40, 35, 26); const fr = front(g, b); txt(fr, b.w / 2, 30, `${psu.w} W`, 10); }, `Netzteil · ${psu.name}`);
    if (sto.kind === 'ssd' || sto.kind === 'hdd') add('drive', { x: 215, y: 20, z: 6, w: 64, d: 46, h: sto.kind === 'hdd' ? 18 : 8 }, [110, -50, 0], (g, b) => { box(g, b, sto.kind === 'hdd' ? '#9ca3af' : '#1e293b'); const tp = top(g, b); if (sto.kind === 'hdd') sv('circle', { cx: 32, cy: 23, r: 16, fill: '#cbd5e1', stroke: '#64748b' }, tp); else txt(tp, 32, 26, 'SSD', 9); }, `Laufwerk · ${sto.name}`);
    add('fan', { x: 225, y: 100, z: 70, w: 60, d: 12, h: 60 }, [70, 0, 50], (g, b) => { box(g, b, '#0f172a'); const fr = front(g, b); sv('circle', { cx: 30, cy: 30, r: 25, fill: '#1e293b', stroke: '#475569' }, fr); sv('circle', { cx: 30, cy: 30, r: 7, fill: '#334155' }, fr); }, 'Gehäuselüfter');
    add('cover', { x: 0, y: 0, z: 0, w: 300, d: 220, h: 180 }, [0, 0, 0], (g, b) => wire(g, b, { op: 1 - t * 0.85 }), null);
  }
  if (k === 'server') {
    const { cpu, board, ram, psu, sto, cpus } = e;
    add('tray', { x: 0, y: 0, z: 0, w: 460, d: 330, h: 6 }, [0, 0, 0], (g, b) => box(g, b, '#334155'));
    add('board', { x: 20, y: 30, z: 6, w: 310, d: 220, h: 4 }, [0, 0, 8], (g, b) => drawBoard(g, b, board, cpu, q, cpus), `Server-Mainboard · ${board.name.replace('Server-Mainboard ', '')}`);
    const sx = cpus === 2 ? [80, 210] : [140];
    sx.forEach((x, i) => {
      add('cpu' + i, { x: x - 22, y: 90, z: 10, w: 44, d: 44, h: 5 }, [0, 0, 90], (g, b) => drawCPU(g, b, cpu), i === 0 ? `CPU · ${cpus} × ${cpu.name} (${cpu.socket})` : null);
      add('hs' + i, { x: x - 30, y: 82, z: 15, w: 60, d: 60, h: 28 }, [0, 0, 160], (g, b) => { box(g, b, '#cbd5e1'); const tp = top(g, b); for (let j = 3; j < 60; j += 5) sv('line', { x1: j, y1: 2, x2: j, y2: 58, stroke: 'rgba(15,23,42,.25)' }, tp); }, i === 0 ? `Kühlkörper (passiv)` : null);
    });
    const per = Math.ceil(Math.min(ram.sticks, board.slots) / sx.length);
    let n = 0;
    sx.forEach((x, ci) => { for (let j = 0; j < per && n < Math.min(ram.sticks, board.slots); j++, n++) { const side_ = j % 2 ? 1 : -1, off = 38 + Math.floor(j / 2) * 6; add('ram' + n, { x: x + side_ * off - 2, y: 70, z: 10, w: 3, d: 100, h: 24 }, [0, 0, 115], (g, b) => drawRAM(g, b, ram), n === 0 ? `RAM · ${ram.name}` : null); } });
    for (let i = 0; i < 5; i++) add('sfan' + i, { x: 28 + i * 58, y: 232, z: 6, w: 50, d: 14, h: 42 }, [0, 60, 40], (g, b) => { box(g, b, '#0f172a'); const fr = front(g, b); sv('circle', { cx: 25, cy: 21, r: 18, fill: '#1e293b', stroke: '#475569' }, fr); }, i === 0 ? 'Lüfterreihe (redundant)' : null);
    const nd = sto.drives || 0;
    for (let i = 0; i < nd; i++) add('drive' + i, { x: 18 + i * 52, y: 288, z: 8, w: 46, d: 40, h: 24 }, [0, 130, 0], (g, b) => { box(g, b, i < 2 ? '#1e293b' : '#9ca3af'); const fr = front(g, b); sv('rect', { x: 4, y: 6, width: 30, height: 12, rx: 2, fill: '#0f172a' }, fr); sv('circle', { cx: 40, cy: 12, r: 2.4, class: 'led disk' + (d.hw.up ? ' g blink-rnd' : ''), style: `animation-delay:${(i * 0.37) % 1}s` }, fr); txt(fr, 19, 15, i < 2 ? 'SSD' : 'HDD', 6); }, i === 0 ? `Laufwerke · ${sto.name}` : null);
    if (sto.kind === 'raid') add('raid', { x: 250, y: 150, z: 10, w: 64, d: 30, h: 18 }, [40, 40, 70], (g, b) => { box(g, b, '#14532d'); const tp = top(g, b); txt(tp, 32, 19, 'RAID', 9, '#bbf7d0'); }, 'RAID-Controller (Ausfallsicherheit der Platten)');
    for (let i = 0; i < psu.n; i++) add('psu' + i, { x: 352 + i * 50, y: 20, z: 6, w: 44, d: 170, h: 38 }, [130 + i * 60, 0, 0], (g, b) => { box(g, b, '#1f2937'); const tp = top(g, b); txt(tp, 22, 90, `${psu.w} W`, 9); sv('circle', { cx: 22, cy: 160, r: 3, class: 'led ' + (d.hw.plug[i] ? 'g' : '') }, tp); }, i === 0 ? `Netzteile · ${psu.name}` : null);
    add('cover', { x: 0, y: 0, z: 0, w: 460, d: 330, h: 70 }, [0, 0, 0], (g, b) => wire(g, b, { op: 1 - t * 0.85 }), null);
  }
  if (k === 'switch' || k === 'router') {
    const sw = k === 'switch', W = sw ? 380 : 270, D = 170, nports = d.ifaces.length;
    add('tray', { x: 0, y: 0, z: 0, w: W, d: D, h: 5 }, [0, 0, 0], (g, b) => box(g, b, '#334155'));
    add('board', { x: 14, y: 14, z: 5, w: W - 28, d: D - 40, h: 3 }, [0, 0, 6], (g, b) => { box(g, b, '#14532d'); const tp = top(g, b); for (let i = 0; i < 14; i++) sv('line', { x1: 10 + i * 20, y1: 8, x2: 10 + i * 20, y2: b.d - 8, stroke: 'rgba(250,204,21,.18)' }, tp); }, sw ? 'Platine mit Switch-Chip (ASIC)' : 'Platine');
    add('chip', { x: W / 2 - 22, y: 48, z: 8, w: 44, d: 44, h: 4 }, [0, 0, 50], (g, b) => { box(g, b, '#111827'); const tp = top(g, b); txt(tp, 22, 25, sw ? 'ASIC' : 'SoC', 8); }, sw ? 'Switch-ASIC: vergleicht MAC-Adressen in Hardware' : (d.type === 'firewall' ? 'Prozessor (SoC) – prüft Regeln für jedes Paket' : 'Prozessor (SoC) – trifft Routing-Entscheidungen'));
    add('hs', { x: W / 2 - 28, y: 42, z: 12, w: 56, d: 56, h: 16 }, [0, 0, 100], (g, b) => { box(g, b, '#cbd5e1'); const tp = top(g, b); for (let j = 3; j < 56; j += 5) sv('line', { x1: j, y1: 2, x2: j, y2: 54, stroke: 'rgba(15,23,42,.25)' }, tp); }, 'Kühlkörper');
    if (!sw) add('mem', { x: W / 2 + 40, y: 55, z: 8, w: 30, d: 14, h: 3 }, [30, 0, 40], (g, b) => box(g, b, '#1e293b'), 'Arbeitsspeicher und Flash (Konfiguration, Betriebssystem)');
    add('psu', { x: W - 80, y: 22, z: 5, w: 64, d: 56, h: 22 }, [100, 0, 0], (g, b) => { box(g, b, '#1f2937'); fanTop(g, b, 32, 28, 16); }, `Netzteil (intern, ${sw ? 30 : 60} W)`);
    for (let i = 0; i < 2; i++) add('fan' + i, { x: 18 + i * 38, y: 20, z: 5, w: 30, d: 10, h: 24 }, [0, -40, 30], (g, b) => { box(g, b, '#0f172a'); const fr = front(g, b); sv('circle', { cx: 15, cy: 12, r: 9, fill: '#1e293b', stroke: '#475569' }, fr); }, i === 0 ? 'Lüfter' : null);
    const pbW = Math.min(W - 60, nports * 30 + 20);
    add('ports', { x: 30, y: D - 18, z: 5, w: pbW, d: 18, h: 20 }, [0, 80, 0], (g, b) => drawPortBlock(g, b, d), `${nports} Netzwerk-Ports (RJ45) – Kabel und LEDs wie im Labor`);
    add('cover', { x: 0, y: 0, z: 0, w: W, d: D, h: 44 }, [0, 0, 0], (g, b) => wire(g, b, { op: 1 - t * 0.85 }), null);
  }
  return L;
}
function qstage(d, e) { if (!plugged(d) || !d.hw.on || !e.errors.length) return null; return e.errors[0].stage; }
function drawBoard(g, b, board, cpu, qst, cpus = 1) {
  box(g, b, board.color);
  const tp = top(g, b), intel = cpu.v === 'intel';
  for (let i = 0; i < 12; i++) sv('line', { x1: 6, y1: 8 + i * (b.d / 12), x2: b.w - 6, y2: 8 + i * (b.d / 12), stroke: 'rgba(148,163,184,.10)' }, tp);
  const sockets = b.w > 250 ? (cpus === 2 ? [80 - b.x, 210 - b.x] : [140 - b.x]) : [101 - b.x];
  sockets.forEach(cx => {
    const sz = b.w > 250 ? 50 : 34, sy = b.w > 250 ? 112 - b.y : 61 - b.y;
    sv('rect', { x: cx - sz / 2, y: sy - sz / 2, width: sz, height: sz, fill: '#cbd5e1', stroke: '#64748b' }, tp);
    const pga = board.socket === 'AM4';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) sv('circle', { cx: cx - sz / 2 + 4 + i * (sz - 8) / 5, cy: sy - sz / 2 + 4 + j * (sz - 8) / 5, r: pga ? 0.9 : 0.7, fill: pga ? '#334155' : '#b45309' }, tp);
    if (!pga) sv('line', { x1: cx + sz / 2 + 2, y1: sy - sz / 2, x2: cx + sz / 2 + 2, y2: sy + sz / 2, stroke: '#94a3b8', 'stroke-width': 1.5 }, tp);
    txt(tp, cx, sy + sz / 2 + 7, board.socket + (pga ? ' · Löcher (Pins an CPU)' : ' · Pins im Sockel'), 4.5, '#e2e8f0');
  });
  const slots = Math.min(board.slots, b.w > 250 ? 16 : 4);
  if (b.w <= 250) for (let i = 0; i < slots; i++) sv('rect', { x: (b.w > 150 ? 120 : 98) + i * 8, y: 10, width: 3, height: 84, fill: '#0f172a' }, tp);
  if (b.w <= 250) { sv('rect', { x: 10, y: 106, width: 120, height: 5, fill: '#0f172a' }, tp); sv('rect', { x: 10, y: 122, width: 120, height: 4, fill: '#0f172a' }, tp); }
  const chip = b.w > 250 ? [200, 170] : [b.w - 40, b.d - 34];
  sv('rect', { x: chip[0], y: chip[1], width: 22, height: 18, fill: '#475569' }, tp); txt(tp, chip[0] + 11, chip[1] + 11, board.socket.startsWith('LGA') ? (board.id.startsWith('srv') ? 'C741' : board.id.split('-')[0].toUpperCase()) : (board.id.startsWith('srv') ? 'SP5' : board.id.split('-')[0].toUpperCase()), 5);
  const qs = ['CPU', 'DRAM', 'VGA', 'BOOT'];
  qs.forEach((s, i) => { const lit = qst === s || (qst === 'PWR' && i === 0); sv('circle', { cx: 10 + i * 13, cy: b.d - 8, r: 2.6, class: 'led ' + (lit ? 'r blink' : '') }, tp); txt(tp, 10 + i * 13, b.d - 2, s, 3.5, '#cbd5e1'); });
}
function drawCPU(g, b, cpu) {
  const intel = cpu.v === 'intel';
  box(g, b, '#cbd5e1');
  const tp = top(g, b);
  sv('rect', { x: 2, y: 2, width: b.w - 4, height: b.d - 4, rx: 1.5, fill: '#e2e8f0', stroke: '#94a3b8', 'stroke-width': .6 }, tp);
  sv('rect', { x: 2, y: b.d - 7, width: b.w - 4, height: 5, fill: intel ? '#0071c5' : '#d9312b' }, tp);
  txt(tp, b.w / 2, b.d / 2, intel ? 'INTEL' : 'AMD', b.w > 30 ? 7 : 5, '#334155');
  txt(tp, b.w / 2, b.d - 3.4, cpu.socket, 3.4, '#fff');
  if (cpu.socket === 'AM4') { const fr = front(g, b); for (let i = 0; i < 10; i++) sv('line', { x1: 2 + i * 2.4, y1: b.h, x2: 2 + i * 2.4, y2: b.h + 3, stroke: '#ca8a04', 'stroke-width': .7 }, fr); }
}
function drawRAM(g, b, ram) {
  const ecc = ram.type.includes('RDIMM');
  box(g, b, ram.type.startsWith('DDR5') ? '#166534' : '#1e3a8a');
  const fr = side(g, b);
  for (let i = 0; i < (ecc ? 9 : 8); i++) sv('rect', { x: 4 + i * (b.d - 8) / (ecc ? 9 : 8), y: 6, width: (b.d - 8) / (ecc ? 9 : 8) - 2, height: 8, fill: '#0f172a' }, fr);
  sv('rect', { x: 0, y: b.h - 3, width: b.d, height: 3, fill: '#ca8a04' }, fr);
  sv('rect', { x: ram.type.startsWith('DDR5') ? b.d / 2 - 1 : b.d * 0.42, y: b.h - 3, width: 2, height: 3, fill: '#0b1220' }, fr);
}
function drawPortBlock(g, b, d) {
  box(g, b, '#1f2937');
  const fr = front(g, b), n = d.ifaces.length, gap = (b.w - 20) / n;
  for (let i = 0; i < n; i++) {
    const x = 10 + i * gap;
    const st = portState(d, i);
    sv('rect', { x, y: 7, width: gap - 6, height: 10, rx: 1, fill: '#0b1220', stroke: '#475569', 'stroke-width': .6 }, fr);
    if (st.cable) sv('rect', { x: x + 2, y: 9, width: gap - 10, height: 6, fill: '#38bdf8' }, fr);
    sv('circle', { cx: x + (gap - 6) / 2, cy: 3.5, r: 2, class: 'led ' + st.cls, 'data-port': i }, fr);
  }
}

/* ======================= Ports und LEDs ======================= */
function portState(d, i) {
  const nb = NET.neighbor(d, i);
  const cable = !!nb;
  const link = cable && NET.isUp(d) && NET.isUp(nb.dev);
  return { cable, link, peer: nb ? `${nb.dev.name} (${nb.dev.ifaces[nb.idx].name})` : '', cls: link ? 'g' : '' };
}
function portLabel(d, i) { return d.type === 'firewall' ? NET.fwIfName(d, i) : d.ifaces[i].name; }

/* ======================= Seite ======================= */
const H = { sel: null, view: 'explode', t: 0.75, anim: null };
function devices() { return NET.state().devices.filter(d => SUPPORTED.includes(d.type)); }
function renderHW() {
  const page = $('#page-hardware'); if (!page || page.hidden) return;
  const list = devices();
  if (!list.some(d => d.id === H.sel)) H.sel = list[0]?.id || null;
  const L = $('#hw-devs'); L.innerHTML = '';
  if (!list.length) L.append(el('p', { class: 'small muted' }, 'Im Labor gibt es noch keine PCs, Server, Switches oder Router. Lade eine Vorlage im Netzwerk-Labor.'));
  const groups = [['pc', 'PCs'], ['server', 'Server'], ['switch', 'Switches'], ['router', 'Router'], ['firewall', 'Firewalls']];
  groups.forEach(([t, lbl]) => {
    const ds = list.filter(d => d.type === t); if (!ds.length) return;
    L.append(el('h4', {}, lbl));
    ds.forEach(d => { hwEnsure(d); recompute(d); L.append(el('button', { class: 'hw-dev' + (d.id === H.sel ? ' active' : ''), onclick: () => { H.sel = d.id; renderHW(); } }, el('span', { class: 'hw-dot ' + d.hw.state }), d.name, el('small', {}, { an: 'läuft', aus: 'aus', nostrom: 'kein Strom', fehler: 'Startfehler' }[d.hw.state]))); });
  });
  const d = H.sel && NET.byId(H.sel);
  $('#hw-title').textContent = d ? `${d.name} · ${NET.TYPES[d.type].label}` : 'Hardware-Werkstatt';
  $$('#hw-viewtabs button').forEach(b => b.classList.toggle('active', b.dataset.v === H.view));
  $('#hw-explode-row').style.display = H.view === 'explode' ? '' : 'none';
  $('#hw-t').value = H.t;
  if (!d) { $('#hw-svg').innerHTML = ''; $('#hw-panel').innerHTML = ''; return; }
  const e = recompute(d);
  if (H.view === 'explode') drawExplode(d, e); else drawFront(d, e);
  renderPanel(d, e);
}
function drawExplode(d, e) {
  const svg = $('#hw-svg'); svg.innerHTML = '';
  const defs = sv('defs', {}, svg);
  const rg = sv('radialGradient', { id: 'hwbg', cx: '50%', cy: '45%', r: '70%' }, defs);
  sv('stop', { offset: '0', 'stop-color': 'var(--hw-bg1)' }, rg); sv('stop', { offset: '1', 'stop-color': 'var(--hw-bg2)' }, rg);
  const bgRect = sv('rect', { x: -2000, y: -2000, width: 4000, height: 4000, fill: 'url(#hwbg)' }, svg);
  const g = sv('g', {}, svg);
  BB = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const t = H.t;
  const parts = partsFor(d, e, t);
  const shadowRef = parts[0].b;
  const c0 = P(shadowRef.x + shadowRef.w / 2, shadowRef.y + shadowRef.d / 2, 0);
  sv('ellipse', { cx: c0[0], cy: c0[1] + 10, rx: (shadowRef.w + shadowRef.d) * C * 0.5, ry: (shadowRef.w + shadowRef.d) * S0 * 0.42, fill: 'rgba(15,23,42,.14)' }, g);
  const anchors = [];
  parts.forEach(p => { const pg = sv('g', { class: 'hw-part', 'data-key': p.key }, g); p.draw(pg, p.b); if (p.label) anchors.push({ p: P(p.b.x + p.b.w / 2, p.b.y + p.b.d / 2, p.b.z + p.b.h), label: p.label }); });
  if (t > 0.35) {
    const sc = Math.max(1, (BB.x1 - BB.x0 + 40) / 400);
    const lx = BB.x1 + 40 * sc, op = Math.min(1, (t - 0.35) * 3);
    anchors.sort((a, b) => a.p[1] - b.p[1]);
    let y = Math.max(BB.y0, anchors[0]?.p[1] ?? 0) - 10 * sc;
    const lg = sv('g', { opacity: op }, g);
    anchors.forEach(a => {
      y = Math.max(y + 24 * sc, a.p[1]);
      sv('polyline', { points: pts([a.p, [lx - 30 * sc, y], [lx - 6 * sc, y]]), fill: 'none', stroke: 'var(--hw-line)', 'stroke-width': sc }, lg);
      sv('circle', { cx: a.p[0], cy: a.p[1], r: 2.5 * sc, fill: 'var(--hw-line)' }, lg);
      const tt = sv('text', { x: lx, y: y + 4 * sc, class: 'hw-label', style: `font-size:${(11 * sc).toFixed(1)}px;stroke-width:${3 * sc}px` }, lg); tt.textContent = a.label;
      BB.x1 = Math.max(BB.x1, lx + a.label.length * 6.3 * sc); BB.y1 = Math.max(BB.y1, y + 10 * sc);
    });
  }
  const pad = 30;
  svg.setAttribute('viewBox', `${BB.x0 - pad} ${BB.y0 - pad} ${BB.x1 - BB.x0 + pad * 2} ${BB.y1 - BB.y0 + pad * 2}`);
  BB = null;
}

/* ======================= Vorder- und Rückseite mit Strom ======================= */
function led(g, cx, cy, cls, attrs = {}) { return sv('circle', { cx, cy, r: 5, class: 'led ' + cls, ...attrs }, g); }
function drawFront(d, e) {
  const svg = $('#hw-svg'); svg.innerHTML = '';
  svg.setAttribute('viewBox', '0 0 960 560');
  sv('rect', { x: 0, y: 0, width: 960, height: 560, fill: 'var(--hw-bg2)' }, svg);
  const hw = d.hw, k = hw.kind, up = hw.up, st = hw.state;
  const pwrCls = st === 'an' ? 'g' : st === 'fehler' ? 'a blink' : st === 'aus' ? 'a dim' : '';
  const T = (x, y, s, size = 13, anchor = 'start', cls = 'hw-ftxt') => { const t = sv('text', { x, y, 'text-anchor': anchor, class: cls, 'font-size': size }, svg); t.textContent = s; return t; };
  const inlets = [];
  const panel = (x, y, w, h, label) => { sv('rect', { x, y, width: w, height: h, rx: 10, class: 'hw-case' }, svg); T(x, y - 10, label, 13, 'start', 'hw-ftitle'); };
  const rj = (x, y, i, label) => {
    const ps = portState(d, i);
    sv('rect', { x, y, width: 34, height: 26, rx: 3, fill: '#0b1220', stroke: '#64748b' }, svg);
    sv('rect', { x: x + 9, y: y + 20, width: 16, height: 6, fill: '#1e293b' }, svg);
    if (ps.cable) { sv('rect', { x: x + 6, y: y + 4, width: 22, height: 16, rx: 2, fill: '#38bdf8' }, svg); sv('path', { d: `M${x + 17} ${y + 4} q0 -22 ${(i % 2 ? 14 : -14)} -34`, stroke: '#38bdf8', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, svg); }
    led(svg, x + 6, y - 7, ps.cls, { r: 3.6, 'data-port': i });
    led(svg, x + 28, y - 7, ps.link ? 'a dim' : '', { r: 3.6, 'data-act': i });
    const tt = T(x + 17, y + 42, label, 10, 'middle'); if (ps.peer) { const ti = sv('title', {}, tt); ti.textContent = `verbunden mit ${ps.peer}`; }
  };
  const inlet = (x, y, i) => {
    const g = sv('g', { class: 'hw-inlet', 'data-plug': i, role: 'button', tabindex: 0 }, svg);
    sv('rect', { x, y, width: 40, height: 30, rx: 5, fill: '#0b1220', stroke: '#94a3b8', 'stroke-width': 1.5 }, g);
    for (let j = 0; j < 3; j++) sv('rect', { x: x + 9 + j * 9, y: y + 10, width: 4, height: 10, fill: '#94a3b8' }, g);
    const ti = sv('title', {}, g); ti.textContent = hw.plug[i] ? 'Klicken: Netzkabel abziehen' : 'Klicken: Netzkabel einstecken';
    inlets.push({ x: x + 20, y: y + 15, i });
  };
  if (k === 'pc') {
    panel(70, 50, 190, 360, 'Vorderseite');
    const btn = sv('g', { class: 'hw-btn', 'data-power': 1, role: 'button', tabindex: 0 }, svg);
    sv('circle', { cx: 165, cy: 110, r: 22, fill: '#1e293b', stroke: '#94a3b8', 'stroke-width': 2 }, btn);
    sv('path', { d: 'M165 98 v10 M155 104 a12 12 0 1 0 20 0', stroke: up ? '#4ade80' : '#cbd5e1', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, btn);
    sv('title', {}, btn).textContent = 'Einschalter';
    led(svg, 140, 152, pwrCls); T(140, 172, 'Power', 10, 'middle');
    led(svg, 190, 152, up ? 'a blink-rnd' : '', { 'data-disk': 1 }); T(190, 172, 'HDD', 10, 'middle');
    for (let i = 0; i < 2; i++) sv('rect', { x: 120 + i * 50, y: 195, width: 30, height: 10, rx: 2, fill: '#0b1220', stroke: '#64748b' }, svg);
    for (let i = 0; i < 9; i++) sv('line', { x1: 95, y1: 240 + i * 16, x2: 235, y2: 240 + i * 16, stroke: 'var(--hw-grill)', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
    T(165, 395, d.name, 12, 'middle');
    panel(420, 50, 220, 360, 'Rückseite');
    sv('rect', { x: 440, y: 70, width: 70, height: 140, rx: 4, fill: '#475569' }, svg);
    for (let i = 0; i < 4; i++) sv('rect', { x: 452, y: 82 + i * 14, width: 18, height: 8, fill: '#0b1220' }, svg);
    rj(450, 160, 0, 'Netzwerk');
    for (let i = 0; i < 5; i++) { sv('rect', { x: 530, y: 80 + i * 26, width: 92, height: 18, rx: 2, fill: '#64748b' }, svg); }
    if (e.gpu && e.gpu.id !== 'none') { [0, 1, 2].forEach(j => sv('rect', { x: 545 + j * 24, y: 84, width: 16, height: 10, rx: 2, fill: '#0b1220' }, svg)); T(576, 120, 'GPU-Ausgänge', 9, 'middle'); }
    else if (e.cpu?.igpu) T(475, 228, 'Monitor hier (CPU-Grafik)', 9, 'middle');
    sv('rect', { x: 435, y: 300, width: 190, height: 90, rx: 6, fill: '#1f2937' }, svg);
    sv('circle', { cx: 490, cy: 345, r: 32, fill: '#0f172a', stroke: '#475569' }, svg);
    T(580, 320, `${e.psu.w} W`, 12, 'middle');
    inlet(565, 340, 0);
  }
  if (k === 'server') {
    panel(40, 60, 420, 120, 'Vorderseite (2 HE)');
    const nd = e.sto.drives || 0;
    for (let i = 0; i < 6; i++) { sv('rect', { x: 55 + i * 56, y: 78, width: 48, height: 84, rx: 4, fill: i < nd ? '#334155' : '#1e293b', stroke: '#64748b' }, svg); if (i < nd) { led(svg, 70 + i * 56, 150, up ? 'g blink-rnd' : '', { r: 3.5, style: `animation-delay:${i * .23}s` }); led(svg, 88 + i * 56, 150, '', { r: 3.5 }); } }
    const btn = sv('g', { class: 'hw-btn', 'data-power': 1, role: 'button', tabindex: 0 }, svg);
    sv('circle', { cx: 425, cy: 100, r: 15, fill: '#1e293b', stroke: '#94a3b8', 'stroke-width': 2 }, btn);
    sv('path', { d: 'M425 92 v7 M418 96 a9 9 0 1 0 14 0', stroke: up ? '#4ade80' : '#cbd5e1', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round' }, btn);
    sv('title', {}, btn).textContent = 'Einschalter';
    led(svg, 410, 140, pwrCls, { r: 4 }); led(svg, 440, 140, up ? (e.warns.length ? 'a' : 'g') : '', { r: 4 }); T(425, 165, 'Power · Status', 9, 'middle');
    panel(500, 60, 420, 120, 'Rückseite');
    for (let i = 0; i < e.psu.n; i++) { sv('rect', { x: 515 + i * 90, y: 75, width: 80, height: 90, rx: 4, fill: '#1f2937', stroke: '#475569' }, svg); led(svg, 540 + i * 90, 150, hw.plug[i] ? (up ? 'g' : 'a') : (hw.plug.some(Boolean) ? 'a blink' : ''), { r: 4 }); T(555 + i * 90, 92, `NT ${i + 1}`, 10, 'middle'); inlet(535 + i * 90, 100, i); }
    rj(730, 110, 0, 'LAN 1');
    sv('rect', { x: 790, y: 110, width: 34, height: 26, rx: 3, fill: '#0b1220', stroke: '#64748b' }, svg); T(807, 152, 'LAN 2', 10, 'middle');
    sv('rect', { x: 845, y: 110, width: 34, height: 26, rx: 3, fill: '#0b1220', stroke: '#64748b' }, svg); T(862, 152, 'BMC', 10, 'middle');
  }
  if (k === 'switch' || k === 'router') {
    const n = d.ifaces.length, W = k === 'switch' ? 860 : 620, X0 = (960 - W) / 2;
    panel(X0, 60, W, 110, 'Vorderseite');
    led(svg, X0 + 30, 95, pwrCls, { r: 4.5 }); T(X0 + 30, 118, 'PWR', 10, 'middle');
    led(svg, X0 + 70, 95, up ? 'g' : '', { r: 4.5 }); T(X0 + 70, 118, k === 'switch' ? 'SYST' : 'SYS', 10, 'middle');
    const gap = Math.min(70, (W - 220) / n);
    for (let i = 0; i < n; i++) rj(X0 + 120 + i * gap, 110, i, portLabel(d, i));
    sv('rect', { x: X0 + W - 70, y: 110, width: 34, height: 26, rx: 3, fill: '#0e7490', stroke: '#64748b' }, svg); T(X0 + W - 53, 152, 'Console', 10, 'middle');
    T(X0 + W - 20, 82, d.name, 12, 'end');
    panel(X0, 240, W, 90, 'Rückseite');
    for (let i = 0; i < 12; i++) sv('circle', { cx: X0 + 40 + i * 14, cy: 285, r: 4, fill: 'var(--hw-grill)' }, svg);
    inlet(X0 + W - 90, 270, 0);
    T(X0 + W - 110, 290, k === 'switch' ? '100–240 V' : '12 V / 100–240 V', 10, 'end');
  }
  // Steckdosenleiste und Kabel
  const sy = 470, sx = 300;
  sv('rect', { x: sx, y: sy, width: 380, height: 54, rx: 12, class: 'hw-strip' }, svg);
  led(svg, sx + 30, sy + 27, 'r', { r: 5 }); T(sx + 30, sy + 50, 'Netz', 9, 'middle');
  const sockets = [];
  for (let i = 0; i < 4; i++) { const cx = sx + 90 + i * 72; sv('circle', { cx, cy: sy + 27, r: 19, fill: '#e2e8f0', stroke: '#94a3b8' }, svg); sv('circle', { cx: cx - 6, cy: sy + 27, r: 2.5, fill: '#334155' }, svg); sv('circle', { cx: cx + 6, cy: sy + 27, r: 2.5, fill: '#334155' }, svg); sockets.push([cx, sy + 27]); }
  T(sx + 190, sy + 72, 'Steckdosenleiste', 11, 'middle');
  inlets.forEach((p, j) => {
    const s = sockets[j];
    if (hw.plug[p.i]) {
      const mid = (p.y + s[1]) / 2 + 60;
      sv('path', { d: `M${p.x} ${p.y} C ${p.x} ${mid}, ${s[0]} ${mid}, ${s[0]} ${s[1]}`, stroke: '#111827', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, svg);
      sv('rect', { x: p.x - 14, y: p.y - 11, width: 28, height: 22, rx: 4, fill: '#111827' }, svg);
      sv('rect', { x: s[0] - 12, y: s[1] - 12, width: 24, height: 24, rx: 6, fill: '#111827' }, svg);
    } else {
      sv('path', { d: `M${s[0]} ${s[1] - 50} C ${s[0]} ${s[1] - 10}, ${s[0] + 40} ${s[1] - 90}, ${s[0] + 10} ${s[1] - 110}`, stroke: '#111827', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round', opacity: .55 }, svg);
      sv('rect', { x: s[0] - 4, y: s[1] - 126, width: 28, height: 22, rx: 4, fill: '#111827', opacity: .55 }, svg);
    }
  });
  T(20, 545, 'Klicken: Netzkabel an der Buchse ein- oder ausstecken · Einschalter drücken · LEDs zeigen Strom, Festplatte, Link und Aktivität', 11, 'start', 'hw-hint');
  $$('#hw-svg [data-plug]').forEach(g => g.addEventListener('click', () => { const i = +g.dataset.plug; hw.plug[i] = !hw.plug[i]; commit(d, hw.plug[i] ? 'Netzkabel eingesteckt' : 'Netzkabel abgezogen'); }));
  $$('#hw-svg [data-power]').forEach(g => g.addEventListener('click', () => {
    if (!plugged(d)) { toast('Kein Strom – zuerst das Netzkabel einstecken.', true); return; }
    hw.on = !hw.on; const r = recompute(d);
    commit(d, hw.on ? (r.errors.length ? `Startet nicht: ${r.errors[0].msg}` : `${d.name} fährt hoch`) : `${d.name} heruntergefahren`);
  }));
}

/* ======================= Rechte Seite: Bauteile und Prüfungen ======================= */
function compatHint(slot, it, d) {
  const p = d.hw.parts, cpu = item('cpu', p.cpu), board = item('board', p.board);
  if (slot === 'cpu' && it.socket !== board.socket) return ' ✗ Sockel';
  if (slot === 'board' && it.socket !== cpu.socket) return ' ✗ Sockel';
  if (slot === 'ram' && (!it.type.startsWith(board.mem.split(' ')[0]) || board.mem.includes('RDIMM') !== it.type.includes('RDIMM'))) return ' ✗ RAM-Typ';
  return '';
}
function renderPanel(d, e) {
  const box_ = $('#hw-panel'); box_.innerHTML = '';
  const hw = d.hw, k = hw.kind;
  const stTxt = { an: ['läuft', 'ok'], aus: ['ausgeschaltet', 'off'], nostrom: ['kein Strom', 'off'], fehler: ['startet nicht', 'bad'] }[hw.state];
  box_.append(el('div', { class: 'hw-status ' + stTxt[1] }, el('b', {}, `${d.name}: ${stTxt[0]}`), hw.reason ? el('span', {}, hw.reason) : el('span', {}, 'Im Netzwerk-Labor erreichbar.')),
    el('div', { class: 'row', style: 'margin:8px 0' },
      el('button', { onclick: () => { hw.plug = hw.plug.map(() => true); hw.on = true; commit(d, 'Strom an und eingeschaltet'); } }, '⚡ Strom an + Einschalten'),
      el('button', { onclick: () => { hw.on = false; commit(d, 'Ausgeschaltet'); } }, '⏻ Ausschalten'),
      el('button', { onclick: () => { location.hash = '#labor'; X.ui.sel = d.id; X.ui.tab = 'config'; setTimeout(() => { X.renderInspector(); X.render(); }, 0); } }, 'Im Labor zeigen')));
  if (k === 'pc' || k === 'server') {
    const sec = el('div', { class: 'hw-parts' });
    SLOTS.forEach(slot => {
      const opts = CAT[slot].filter(x => x.for === k);
      const s = el('select', {}, opts.map(o => el('option', { value: o.id, selected: hw.parts[slot] === o.id }, o.name + (slot === 'cpu' ? ` · ${o.socket}` : '') + compatHint(slot, o, d))));
      s.addEventListener('change', () => { hw.parts[slot] = s.value; commit(d); });
      sec.append(el('label', { class: 'fld' }, el('span', {}, SLOT_NAMES[slot]), s));
      if (slot === 'cpu' && k === 'server') {
        const c = el('select', {}, [1, 2].map(n => el('option', { value: n, selected: (hw.cpus || 1) === n }, `${n} CPU${n > 1 ? 's' : ''}`)));
        c.addEventListener('change', () => { hw.cpus = +c.value; commit(d); });
        sec.append(el('label', { class: 'fld' }, el('span', {}, 'Anzahl CPUs'), c));
      }
    });
    box_.append(el('h4', {}, 'Bauteile'), sec);
    const pct = Math.min(130, Math.round(e.watts / e.psuW * 100));
    box_.append(el('h4', {}, 'Strombedarf'), el('div', { class: 'hw-bar' }, el('div', { class: pct > 100 ? 'bad' : pct > 80 ? 'warn' : 'ok', style: `width:${Math.min(100, pct)}%` })), el('p', { class: 'small muted', style: 'margin:4px 0 0' }, `ca. ${e.watts} W Spitzenlast von ${e.psuW} W Netzteil (${pct} %)`));
    const checks = el('ul', { class: 'issues' });
    e.errors.forEach(x => checks.append(el('li', {}, el('span', { class: 'dot err' }), `${x.stage === 'BAU' ? '' : '[' + x.stage + '] '}${x.msg}`)));
    e.warns.forEach(x => checks.append(el('li', {}, el('span', { class: 'dot warn' }), x)));
    e.info.forEach(x => checks.append(el('li', {}, el('span', { class: 'dot' }), x)));
    if (!e.errors.length && !e.warns.length) checks.append(el('li', {}, el('span', { class: 'dot ok' }), 'Alle Bauteile passen zusammen.'));
    box_.append(el('h4', {}, 'Prüfung'), checks);
    if (e.errors.some(x => ['CPU', 'DRAM', 'VGA', 'BOOT'].includes(x.stage))) box_.append(el('p', { class: 'tiny muted' }, 'Viele Mainboards haben vier Kontroll-LEDs (CPU, DRAM, VGA, BOOT). Beim Start leuchtet die LED der Stufe, an der es scheitert – in der Explosionszeichnung unten links auf dem Mainboard.'));
    const c = e.cpu;
    box_.append(el('h4', {}, 'Prozessor'), el('table', { class: 'tbl small' },
      el('tr', {}, el('th', {}, 'Hersteller'), el('td', {}, c.v === 'intel' ? 'Intel' : 'AMD')), el('tr', {}, el('th', {}, 'Sockel'), el('td', {}, c.socket)),
      el('tr', {}, el('th', {}, 'Kerne'), el('td', {}, c.cores)), el('tr', {}, el('th', {}, 'Leistung'), el('td', {}, `${c.tdp} W (Basis) · bis ${c.max} W`)),
      el('tr', {}, el('th', {}, 'Grafik'), el('td', {}, c.igpu || 'keine integrierte Grafik')), el('tr', {}, el('th', {}, 'RAM'), el('td', {}, c.mem.join(', '))),
      c.note ? el('tr', {}, el('th', {}, 'Hinweis'), el('td', {}, c.note)) : null));
    box_.append(el('h4', {}, 'Intel oder AMD?'), cmpTable(c.v, k));
  } else {
    const t = el('table', { class: 'tbl small' }, el('tr', {}, el('th', {}, 'Port'), el('th', {}, 'Kabel zu'), el('th', {}, 'Link')));
    d.ifaces.forEach((f, i) => { const ps = portState(d, i); t.append(el('tr', {}, el('td', {}, portLabel(d, i)), el('td', {}, ps.peer || '–'), el('td', {}, el('span', { class: 'dot ' + (ps.link ? 'ok' : ps.cable ? 'err' : '') }), ps.link ? ' aktiv' : ps.cable ? ' kein Link' : ''))); });
    box_.append(el('h4', {}, 'Ports (aus dem Netzwerk-Labor)'), t,
      el('p', { class: 'small muted' }, k === 'switch' ? 'Jedes Kabel im Labor steckt hier in einem Port. Grün = Link (beide Geräte an). Läuft im Labor ein Paket durch den Switch, blinken die beteiligten Ports. Ist der Switch aus, sind alle Geräte daran im Labor nicht erreichbar.' : 'Die Ports entsprechen den Schnittstellen im Labor. Ohne Strom routet das Gerät nicht – die Netze dahinter sind getrennt.'),
      el('h4', {}, 'Bauteile'), el('ul', { class: 'small' }, el('li', {}, k === 'switch' ? 'Switch-ASIC: ein Spezialchip, der Rahmen anhand der MAC-Adresse in Hardware weiterleitet' : 'Prozessor (SoC) mit Arbeitsspeicher und Flash für Betriebssystem und Konfiguration'), el('li', {}, 'Internes Netzteil und Lüfter'), el('li', {}, `${d.ifaces.length} RJ45-Ports mit Link-/Aktivitäts-LEDs`), el('li', {}, 'Console-Port für die Erstkonfiguration')));
  }
}
function cmpTable(v, k) {
  const rows = k === 'server' ? [
    ['Produktreihe', 'Xeon (z. B. Silver, Gold)', 'EPYC'],
    ['Sockel (aktuell)', 'LGA4677', 'SP5'],
    ['Pins', 'im Sockel (LGA)', 'im Sockel (LGA)'],
    ['Speicher', 'DDR5 RDIMM mit ECC, 8 Kanäle je CPU', 'DDR5 RDIMM mit ECC, 12 Kanäle je CPU'],
    ['Typisch', 'viele Varianten, verbreitet in Firmenservern', 'sehr viele Kerne je Sockel, „P“-Modelle nur für 1 Sockel'],
  ] : [
    ['Sockel (aktuell)', 'LGA1700, neu LGA1851', 'AM5 (älter: AM4)'],
    ['Pins', 'im Sockel des Mainboards (LGA)', 'AM5 im Sockel (LGA) · AM4 an der CPU (PGA)'],
    ['Kerne', 'Hybrid: Performance- (P) und Effizienzkerne (E)', 'gleichartige Kerne (Zen)'],
    ['Grafik in der CPU', 'meist ja · „F“-Modelle ohne', 'AM5 meist einfache Grafik · AM4 nur „G“-Modelle'],
    ['RAM', 'LGA1700: DDR4 oder DDR5 (je nach Board) · LGA1851: nur DDR5', 'AM5: nur DDR5 · AM4: nur DDR4'],
    ['Sockel-Lebensdauer', 'wechselt meist nach 2–3 CPU-Generationen', 'oft mehrere Generationen (AM4: 2017–2022)'],
  ];
  return el('table', { class: 'tbl small hw-cmp' }, el('tr', {}, el('th', {}, ''), el('th', { class: v === 'intel' ? 'cur' : '' }, 'Intel'), el('th', { class: v === 'amd' ? 'cur' : '' }, 'AMD')),
    rows.map(r => el('tr', {}, el('th', {}, r[0]), el('td', { class: v === 'intel' ? 'cur' : '' }, r[1]), el('td', { class: v === 'amd' ? 'cur' : '' }, r[2]))));
}

/* ======================= Aktivität aus dem Labor ======================= */
window.addEventListener('seepark-traffic', ev => {
  const page = $('#page-hardware'); if (!page || page.hidden || !H.sel) return;
  const ports = new Set();
  (ev.detail.paths || []).forEach(p => p.forEach(h => { if (h.id === H.sel) { if (h.in != null) ports.add(h.in); if (h.out != null) ports.add(h.out); } }));
  ports.forEach(i => $$(`#hw-svg [data-port="${i}"], #hw-svg [data-act="${i}"]`).forEach(n => { n.classList.add('act'); setTimeout(() => n.classList.remove('act'), 260); }));
});

/* ======================= Anbindung ======================= */
function bind() {
  $$('#hw-viewtabs button').forEach(b => b.addEventListener('click', () => { H.view = b.dataset.v; renderHW(); }));
  $('#hw-t').addEventListener('input', e => { H.t = +e.target.value; renderHW(); });
  $('#hw-anim').addEventListener('click', () => {
    if (H.anim) cancelAnimationFrame(H.anim);
    const from = H.t, to = H.t > 0.5 ? 0 : 1, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 1100); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; H.t = from + (to - from) * e; renderHW(); if (k < 1) H.anim = requestAnimationFrame(step); else H.anim = null; };
    H.anim = requestAnimationFrame(step);
  });
  window.addEventListener('hashchange', () => { if (location.hash === '#hardware') setTimeout(renderHW, 0); });
}
bind();
X.openHardware = id => { H.sel = id; location.hash = '#hardware'; setTimeout(renderHW, 0); };
X.renderHW = renderHW;
X.hwEnsure = hwEnsure;
if (location.hash === '#hardware') setTimeout(renderHW, 0);
})();
