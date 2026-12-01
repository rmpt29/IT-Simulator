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
/* Drehung um die senkrechte Achse (nur Explosionszeichnung) */
let ROT = { c: 1, s: 0, cx: 0, cy: 0 };
const R2 = (x, y) => { const dx = x - ROT.cx, dy = y - ROT.cy; return [ROT.cx + dx * ROT.c - dy * ROT.s, ROT.cy + dx * ROT.s + dy * ROT.c]; };
/* Kamera: Neigung (Elevation) wie beim Orbit in CAD-Programmen. Standard 35,26° = Isometrie */
const ISO_E = Math.atan(1 / Math.SQRT2) * 180 / Math.PI, KZ = Math.sqrt(1.5);
let CAM = null;
function setCam(eDeg) { const e = eDeg * Math.PI / 180; CAM = { a: KZ / Math.SQRT2, b: KZ * Math.sin(e) / Math.SQRT2, c: KZ * Math.cos(e), se: Math.sin(e), ce: Math.cos(e) }; }
setCam(ISO_E);
const dep = (x, y, z = 0) => { const [a, b] = R2(x, y); return (a + b) / Math.SQRT2 * CAM.ce + z * CAM.se; };
const vis = (nx, ny) => ((nx * ROT.c - ny * ROT.s) + (nx * ROT.s + ny * ROT.c)) * CAM.ce > 1e-6;
const faceShade = (nx, ny) => -0.15 + 0.07 * ((nx * ROT.c - ny * ROT.s) - (nx * ROT.s + ny * ROT.c));
const P = (x, y, z) => { [x, y] = R2(x, y); const p = [(x - y) * CAM.a, (x + y) * CAM.b - z * CAM.c]; if (BB) { BB.x0 = Math.min(BB.x0, p[0]); BB.x1 = Math.max(BB.x1, p[0]); BB.y0 = Math.min(BB.y0, p[1]); BB.y1 = Math.max(BB.y1, p[1]); } return p; };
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
  [[0, 1, [[x, y + d], [x + w, y + d]]], [1, 0, [[x + w, y], [x + w, y + d]]], [0, -1, [[x, y], [x + w, y]]], [-1, 0, [[x, y], [x, y + d]]]].forEach(([nx, ny, [a, b2]]) => {
    if (vis(nx, ny)) sv('polygon', { points: pts([P(a[0], a[1], z), P(b2[0], b2[1], z), P(b2[0], b2[1], z + h), P(a[0], a[1], z + h)]), fill: shade(col, faceShade(nx, ny)), ...st }, gg);
  });
  if (CAM.se > 1e-6) sv('polygon', { points: pts([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]), fill: shade(col, 0.12), ...st }, gg);
  else if (CAM.se < -1e-6) sv('polygon', { points: pts([P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)]), fill: shade(col, -0.35), ...st }, gg);
  return gg;
}
/* Fläche als 2D-Koordinatensystem: Ursprung o, Achse u (+1 in u-Richtung), Achse v */
const face = (g, o, u, v, show = true) => { const O = P(...o), U = P(...u), V = P(...v); return sv('g', { transform: `matrix(${U[0] - O[0]},${U[1] - O[1]},${V[0] - O[0]},${V[1] - O[1]},${O[0]},${O[1]})`, display: show ? null : 'none' }, g); };
const top = (g, b) => { const z = b.z + b.h; return face(g, [b.x, b.y, z], [b.x + 1, b.y, z], [b.x, b.y + 1, z], CAM.se > 1e-6); };
const front = (g, b) => { const y = b.y + b.d, z = b.z + b.h; return face(g, [b.x, y, z], [b.x + 1, y, z], [b.x, y, z - 1], vis(0, 1)); };
const side = (g, b) => { const x = b.x + b.w, y = b.y + b.d, z = b.z + b.h; return face(g, [x, y, z], [x, y - 1, z], [x, y, z - 1], vis(1, 0)); };
function wire(g, b, o = {}) {
  const { x, y, z, w, d, h } = b; const e = [[P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h), P(x, y, z + h)], [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z), P(x, y, z)], [P(x, y, z), P(x, y, z + h)], [P(x, y + d, z), P(x, y + d, z + h)], [P(x + w, y + d, z), P(x + w, y + d, z + h)], [P(x + w, y, z), P(x + w, y, z + h)]];
  e.forEach(l => sv('polyline', { points: pts(l), fill: 'none', stroke: o.color || '#64748b', 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: o.op ?? 1 }, g));
}
const fanTop = (g, b, cx, cy, r, col = '#0f172a') => { const t = top(g, b); sv('circle', { cx, cy, r, fill: col, stroke: '#475569', 'stroke-width': 1 }, t); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; sv('path', { d: `M${cx} ${cy} q${Math.cos(a) * r * .5} ${Math.sin(a) * r * .5} ${Math.cos(a + .6) * r * .9} ${Math.sin(a + .6) * r * .9}`, stroke: '#64748b', 'stroke-width': 2, fill: 'none' }, t); } sv('circle', { cx, cy, r: r * .25, fill: '#334155' }, t); return t; };
const txt = (g, x, y, s, size = 7, col = '#e2e8f0', anchor = 'middle') => { const t = sv('text', { x, y, 'font-size': size, fill: col, 'text-anchor': anchor, 'font-family': 'system-ui, sans-serif', 'font-weight': 600 }, g); t.textContent = s; return t; };
const ex = (b, t, dx = 0, dy = 0, dz = 0) => ({ ...b, x: b.x + dx * t, y: b.y + dy * t, z: b.z + dz * t });

/* ======================= Mainboard-Layouts (nach ATX, Micro-ATX und Server-Boards) ======================= */
/* PC: Maße in mm wie auf dem echten Board (hochkant: X = von der I/O-Kante nach rechts, Y = von oben nach unten), Maßstab 0,6.
   In der Zeichnung liegt das Board flach: Y läuft entlang der x-Achse, X entlang der y-Achse. */
function boardLayout(board, cpu, bx, by, cpus = 1) {
  if (board.ff !== 'Server') {
    const s = 0.6, m = board.ff === 'mATX', H_ = m ? 244 : 305;
    const R = (X1, X2, Y1, Y2) => ({ x: bx + Y1 * s, y: by + X1 * s, w: (Y2 - Y1) * s, d: (X2 - X1) * s });
    const sock = board.socket.startsWith('LGA') ? R(86, 124, 52, 98) : R(85, 125, 55, 95);
    const dimmX = board.slots === 4 ? [165, 173.5, 182, 190.5] : [170, 180];
    const dimmNames = board.slots === 4 ? ['A1', 'A2', 'B1', 'B2'] : ['A1', 'B1'];
    return {
      kind: 'pc', w: H_ * s, d: 244 * s, s,
      sockets: [sock],
      dimms: dimmX.map((c, i) => ({ ...R(c - 3, c + 3, 25, 158), name: dimmNames[i] })),
      fill: board.slots === 4 ? [1, 3, 0, 2] : [0, 1],
      pcie: m ? [{ ...R(40, 129, 158, 164), x16: true, name: 'PCIEX16_1' }, { ...R(40, 65, 200, 205), name: 'PCIEX1_1' }]
              : [{ ...R(40, 65, 180, 185), name: 'PCIEX1_1' }, { ...R(40, 129, 158, 164), x16: true, name: 'PCIEX16_1' }, { ...R(40, 129, 240, 246), x16: true, x4: true, name: 'PCIEX16_2 (x4)' }, { ...R(40, 65, 270, 275), name: 'PCIEX1_2' }],
      m2: [{ ...R(60, 140, 128, 150), name: 'M.2_1' }, ...(m ? [] : [{ ...R(60, 140, 210, 232), name: 'M.2_2' }])],
      atx24: R(232, 244, 80, 130), eps: R(20, 40, 3, 13),
      vrm: [R(40, 150, 15, 35), R(20, 45, 35, 120)], io: R(0, 20, 10, 170),
      chipset: m ? R(170, 215, 180, 220) : R(170, 220, 200, 250),
      sata: [0, 1, 2, 3].map(i => R(230, 244, (m ? 176 : 210) + i * 13, (m ? 186 : 220) + i * 13)),
      battery: { x: bx + (m ? 225 : 225) * s, y: by + 150 * s, r: 6 },
      qled: { x: bx + 140 * s, y: by + 224 * s },
      front: R(200, 230, H_ - 13, H_ - 5), usb: R(120, 160, H_ - 13, H_ - 5), audio: R(15, 35, H_ - 45, H_ - 25),
      fanHdr: R(150, 160, 18, 23),
    };
  }
  /* Server-Board (Rückseite bei y = by, Vorderseite mit Lüftern und Laufwerken bei y = by + 200) */
  const R = (u1, u2, v1, v2) => ({ x: bx + u1, y: by + v1, w: u2 - u1, d: v2 - v1 });
  const amd = board.socket === 'SP5', dual = (board.sockets || 1) === 2;
  const centers = dual ? [85, 215] : [150];
  const sw_ = amd ? 50 : 44, sd_ = amd ? 54 : 58;
  const per = board.slots / centers.length, side = per / 2;
  const dimms = [];
  centers.forEach((c, ci) => {
    for (let i = 0; i < side; i++) dimms.push({ ...R(c - sw_ / 2 - 15 - (side - i) * 5, c - sw_ / 2 - 15 - (side - i) * 5 + 3.4, 54, 147), cpu: ci, name: `CPU${ci + 1}_${String.fromCharCode(65 + i)}1` });
    for (let i = 0; i < side; i++) dimms.push({ ...R(c + sw_ / 2 + 15 + i * 5, c + sw_ / 2 + 15 + i * 5 + 3.4, 54, 147), cpu: ci, name: `CPU${ci + 1}_${String.fromCharCode(65 + side + i)}1` });
  });
  return {
    kind: 'server', w: 310, d: 200,
    sockets: centers.map(c => R(c - sw_ / 2, c + sw_ / 2, 100 - sd_ / 2, 100 + sd_ / 2)),
    dimms, risers: [R(20, 80, 4, 13), R(120, 180, 4, 13), R(225, 285, 4, 13)], ocp: R(289, 307, 0, 22),
    bmc: R(146, 160, 26, 40), pch: R(138, 172, 158, 182), m2: [R(285, 292, 118, 176), R(296, 303, 118, 176)],
    slimsas: [0, 1, 2, 3].map(i => R(40 + i * 24, 58 + i * 24, 188, 196)), pwr: [R(296, 308, 40, 64), R(296, 308, 70, 94)],
    fanHdr: [0, 1, 2, 3, 4].map(i => R(48 + i * 58, 56 + i * 58, 196, 199)),
  };
}
/* Reihenfolge, in der RAM-Module bestückt werden (Dual Channel bzw. ein Modul je Kanal) */
function ramSlots(lay, n, cpus) {
  if (lay.kind === 'pc') return lay.fill.slice(0, Math.min(n, lay.dimms.length)).sort((a, b) => a - b).map(i => lay.dimms[i]);
  const out = [], per = Math.ceil(n / cpus);
  for (let c = 0; c < cpus; c++) {
    const mine = lay.dimms.filter(dm => dm.cpu === c), half = mine.length / 2, order = [];
    for (let i = 0; i < half; i++) { order.push(mine[half - 1 - i]); order.push(mine[half + i]); }
    order.slice(0, per).forEach(x => { if (out.length < n) out.push(x); });
  }
  return out;
}
function drawBoard(g, b, board, cpu, qst, lay, used) {
  box(g, b, board.color);
  if (CAM.se <= 0) return;
  const tp = top(g, b);
  for (let i = 1; i < 14; i++) sv('line', { x1: 4, y1: i * b.d / 14, x2: b.w - 4, y2: i * b.d / 14 + (i % 3) * 2, stroke: 'rgba(148,163,184,.08)', 'stroke-width': .6 }, tp);
  [[4, 4], [b.w - 6, 4], [4, b.d - 6], [b.w - 6, b.d - 6], [b.w / 2, 4], [b.w / 2, b.d - 6]].forEach(([x, y]) => sv('circle', { cx: x + 1, cy: y + 1, r: 1.8, fill: '#cbd5e1', stroke: '#64748b', 'stroke-width': .4 }, tp));
  const z = b.z + b.h, items = [];
  const it = (bb, h, col, deco, tag) => items.push({ b: { ...bb, z, h }, col, deco, tag });
  const lbl = (bb, s, size = 3.2, dy = 0) => items.push({ label: true, b: bb, s, size, dy });
  /* große Aufdrucke wie auf der Platine: CPU, RAM, GPU, SSD … */
  const big = (bb, s, dy = 0, size = 6.5) => items.push({ label: true, b: bb, s, size: size * BIGK, dy: dy + Math.sign(dy) * size * (BIGK - 1) * 0.45, col: '#fde047', big: true });
  const BIGK = lay.kind === 'pc' ? 1.5 : 1.8;
  const grp = a => { const x0 = Math.min(...a.map(q => q.x)), y0 = Math.min(...a.map(q => q.y)), x1 = Math.max(...a.map(q => q.x + q.w)), y1 = Math.max(...a.map(q => q.y + q.d)); return { x: x0, y: y0, w: x1 - x0, d: y1 - y0 }; };
  const used_ = new Set(used || []);
  // CPU-Sockel
  lay.sockets.forEach(sk => it(sk, 1.6, '#94a3b8', (gg, bb) => {
    const t2 = top(gg, bb), lga = board.socket !== 'AM4';
    sv('rect', { x: 1.5, y: 1.5, width: bb.w - 3, height: bb.d - 3, fill: lga ? '#b45309' : '#f1f5f9', stroke: '#64748b', 'stroke-width': .4 }, t2);
    const nx = Math.round(bb.w / 2.2), ny = Math.round(bb.d / 2.2);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2 === 0) sv('rect', { x: 2.5 + i * (bb.w - 5) / nx, y: 2.5 + j * (bb.d - 5) / ny, width: .7, height: .7, fill: lga ? '#fde68a' : '#475569' }, t2);
    if (board.ff !== 'Server') { sv('line', { x1: bb.w + 1.5, y1: 0, x2: bb.w + 1.5, y2: bb.d, stroke: '#cbd5e1', 'stroke-width': 1.2 }, t2); sv('line', { x1: bb.w + 1.5, y1: 0, x2: bb.w + 5, y2: -2, stroke: '#cbd5e1', 'stroke-width': 1.2 }, t2); }
    else { sv('rect', { x: -2, y: -2, width: bb.w + 4, height: bb.d + 4, fill: 'none', stroke: '#cbd5e1', 'stroke-width': 1.4 }, t2); }
  }, 'socket'));
  lay.sockets.forEach((sk, i) => { big(sk, lay.sockets.length > 1 ? `CPU ${i + 1}` : 'CPU', sk.d / 2 + 8); lbl(sk, `${board.socket} – ${board.socket === 'AM4' ? 'Pins an der CPU (PGA)' : 'Kontakte im Sockel (LGA)'}`, 2.8, sk.d / 2 + 12.5); });
  if (lay.kind === 'pc') {
    it(lay.io, 14, '#64748b', (gg, bb) => { const fr = side(gg, bb); for (let i = 0; i < 5; i++) sv('rect', { x: 2 + i * (bb.d - 4) / 5, y: 3, width: (bb.d - 4) / 5 - 1.5, height: 4, fill: '#0f172a' }, fr); }, 'io');
    lay.vrm.forEach(v => it(v, 7, '#334155', (gg, bb) => { const t2 = top(gg, bb); const along = bb.w > bb.d; for (let i = 2; i < (along ? bb.w : bb.d) - 1; i += 2.2) sv('line', along ? { x1: i, y1: .8, x2: i, y2: bb.d - .8, stroke: 'rgba(148,163,184,.35)', 'stroke-width': .5 } : { x1: .8, y1: i, x2: bb.w - .8, y2: i, stroke: 'rgba(148,163,184,.35)', 'stroke-width': .5 }, t2); }, 'vrm'));
    lay.dimms.forEach(dm => it(dm, 3, used_.has(dm) ? '#111827' : '#1f2937', (gg, bb) => { const t2 = top(gg, bb); sv('rect', { x: 0, y: 0, width: 3, height: bb.d, fill: '#e5e7eb' }, t2); sv('rect', { x: bb.w - 3, y: 0, width: 3, height: bb.d, fill: '#e5e7eb' }, t2); sv('line', { x1: 3, y1: bb.d / 2, x2: bb.w - 3, y2: bb.d / 2, stroke: '#6b7280', 'stroke-width': .5 }, t2); }, 'dimm'));
    lay.dimms.forEach(dm => lbl({ ...dm, x: dm.x + dm.w + 4 }, dm.name, 3.4));
    { const g_ = grp(lay.dimms); big(g_, 'RAM', g_.d / 2 + 7); }
    { const gp = lay.pcie.find(x => x.x16 && !x.x4); big(gp, 'GPU', -gp.d / 2 - 3); }
    big(lay.m2[0], 'SSD', -6, 5.5);
    lay.pcie.forEach(pc => it(pc, 3.2, pc.x16 && !pc.x4 ? '#cbd5e1' : '#111827', (gg, bb) => { const t2 = top(gg, bb); sv('line', { x1: bb.w / 2, y1: 1, x2: bb.w / 2, y2: bb.d - 1, stroke: '#475569', 'stroke-width': .5 }, t2); sv('rect', { x: .5, y: bb.d * (pc.x16 ? 0.13 : 0.4), width: bb.w - 1, height: .8, fill: '#0b1220' }, t2); }, 'pcie'));
    lay.pcie.forEach(pc => lbl({ ...pc, y: pc.y + pc.d + 2 }, pc.name, 3));
    lay.m2.forEach(m => { it({ x: m.x, y: m.y, w: m.w, d: 3 }, 2, '#111827', null, 'm2'); it({ x: m.x + m.w / 2 - 1, y: m.y + m.d - 2, w: 2, d: 2 }, 2.5, '#d4d4d8', null, 'm2'); lbl({ ...m, y: m.y + m.d / 2 }, m.name, 3); });
    it(lay.atx24, 5, '#111827', (gg, bb) => { const t2 = top(gg, bb); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) sv('rect', { x: 1 + i * (bb.w - 2) / 12, y: 1 + j * (bb.d - 2) / 2, width: (bb.w - 2) / 12 - .6, height: (bb.d - 2) / 2 - .6, fill: '#334155' }, t2); }, 'atx');
    big({ ...lay.atx24, x: lay.atx24.x + lay.atx24.w + 14 }, 'Netzteil', 2, 4.5); lbl(lay.atx24, '24-Pin', 3, 1.2);
    it(lay.eps, 5, '#111827', (gg, bb) => { const t2 = top(gg, bb); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) sv('rect', { x: .8 + i * (bb.w - 1.6) / 4, y: .8 + j * (bb.d - 1.6) / 2, width: (bb.w - 1.6) / 4 - .5, height: (bb.d - 1.6) / 2 - .5, fill: '#334155' }, t2); }, 'eps');
    lbl(lay.eps, 'CPU-Strom 8-Pin', 3, -4);
    it(lay.chipset, 5, '#475569', (gg, bb) => { const t2 = top(gg, bb); txt(t2, bb.w / 2, bb.d / 2 + 2, board.id.split('-')[0].toUpperCase(), 5, '#e2e8f0'); }, 'chip');
    lbl({ ...lay.chipset, y: lay.chipset.y + lay.chipset.d + 4 }, 'Chipsatz', 3.2);
    lay.sata.forEach(st => it(st, 4, '#1d4ed8', null, 'sata'));
    { const g_ = grp(lay.sata); big(g_, 'SATA', -g_.d / 2 - 3, 4.5); }
    it({ x: lay.front.x, y: lay.front.y, w: lay.front.w, d: lay.front.d }, 2.5, '#111827', null, 'hdr');
    it({ x: lay.usb.x, y: lay.usb.y, w: lay.usb.w, d: lay.usb.d }, 2.5, '#111827', null, 'hdr');
    it(lay.audio, 1, '#0f172a', (gg, bb) => { const t2 = top(gg, bb); for (let i = 0; i < 3; i++) sv('circle', { cx: 2 + i * 3.5, cy: bb.d + 3, r: 1.3, fill: '#ca8a04' }, t2); }, 'audio');
    it({ x: lay.fanHdr.x, y: lay.fanHdr.y, w: lay.fanHdr.w, d: lay.fanHdr.d }, 2.5, '#f8fafc', null, 'hdr');
    items.push({ deco2: true, f: (gg) => { const t2 = top(gg, b); const ox = lay.battery.x - b.x, oy = lay.battery.y - b.y; sv('circle', { cx: ox, cy: oy, r: lay.battery.r, fill: '#e5e7eb', stroke: '#9ca3af', 'stroke-width': .6 }, t2); txt(t2, ox, oy + 1.2, 'CR2032', 2.2, '#475569');
      const qx = lay.qled.x - b.x, qy = lay.qled.y - b.y; ['CPU', 'DRAM', 'VGA', 'BOOT'].forEach((s_, i) => { const lit = qst === s_ || (qst === 'PWR' && i === 0); sv('circle', { cx: qx + i * 6, cy: qy, r: 1.6, class: 'led ' + (lit ? 'r blink' : '') }, t2); txt(t2, qx + i * 6, qy + 4.2, s_, 2.1, '#cbd5e1'); }); } });
  } else {
    lay.dimms.forEach((dm, i) => it(dm, 3, (Math.floor(i / 2) % 2) ? '#1e3a8a' : '#111827', (gg, bb) => { const t2 = top(gg, bb); sv('rect', { x: 0, y: 0, width: bb.w, height: 3, fill: '#e5e7eb' }, t2); sv('rect', { x: 0, y: bb.d - 3, width: bb.w, height: 3, fill: '#e5e7eb' }, t2); }, 'dimm'));
    for (let c = 0; c < lay.sockets.length; c++) [0, 1].forEach(sd => { const mine = lay.dimms.filter(dm => dm.cpu === c), half = mine.length / 2; const g_ = grp(mine.slice(sd * half, sd * half + half)); big(g_, 'RAM', -g_.d / 2 - 4, 6); });
    lay.risers.forEach((r, i) => { it(r, 4, '#111827', null, 'riser'); lbl({ ...r, y: r.y + r.d + 3 }, `Riser ${i + 1} (PCIe)`, 3.4); });
    big(lay.risers[1], 'Erweiterungskarten', lay.risers[1].d / 2 + 9, 4.5);
    it(lay.ocp, 6, '#64748b', null, 'ocp'); lbl({ ...lay.ocp, y: lay.ocp.y + lay.ocp.d + 3 }, 'OCP-NIC', 3.4); big({ ...lay.ocp, x: lay.ocp.x - 12 }, 'Netzwerk', lay.ocp.d / 2 + 9, 4.5);
    it(lay.bmc, 2, '#111827', (gg, bb) => { const t2 = top(gg, bb); txt(t2, bb.w / 2, bb.d / 2 + 1.5, 'BMC', 4, '#e2e8f0'); }, 'bmc');
    lbl({ ...lay.bmc, x: lay.bmc.x + lay.bmc.w + 4 }, 'BMC (Fernwartung, Grafik)', 3.4);
    it(lay.pch, 6, '#475569', (gg, bb) => { const t2 = top(gg, bb); txt(t2, bb.w / 2, bb.d / 2 + 2, board.socket === 'SP5' ? '' : 'C741', 5, '#e2e8f0'); }, 'pch');
    lay.m2.forEach(m => it(m, 1.6, '#0f3d2e', null, 'm2')); { const g_ = grp(lay.m2); big(g_, 'SSD', -g_.d / 2 - 9, 5); lbl(g_, 'M.2 (Boot)', 3.4, -g_.d / 2 - 4); }
    lay.slimsas.forEach(s_ => it(s_, 4, '#111827', null, 'sas')); { const g_ = grp(lay.slimsas); big(g_, 'Laufwerke', -g_.d / 2 - 9, 5); lbl(g_, 'SlimSAS → Backplane', 3.4, -g_.d / 2 - 3.5); }
    lay.pwr.forEach(p_ => it(p_, 6, '#111827', null, 'pwr')); { const g_ = grp(lay.pwr); big({ ...g_, x: g_.x - 16 }, 'Netzteil', 0, 5); }
    lay.fanHdr.forEach(f => it(f, 2.5, '#f8fafc', null, 'hdr'));
  }
  items.filter(x => !x.label && !x.deco2).sort((p, q) => dep(p.b.x + p.b.w / 2, p.b.y + p.b.d / 2) - dep(q.b.x + q.b.w / 2, q.b.y + q.b.d / 2)).forEach(x => { const gg = box(g, x.b, x.col); if (x.deco) x.deco(g, x.b); });
  items.filter(x => x.deco2).forEach(x => x.f(g));
  /* Beschriftung nur im explodierten Zustand (blendet zwischen 20 % und 50 % ein) */
  const lop = Math.max(0, Math.min(1, (H.t - 0.2) / 0.3));
  if (!lop) return;
  const t3 = top(g, b); if (lop < 1) t3.setAttribute('opacity', lop.toFixed(2));
  items.filter(x => x.label).forEach(x => { const t_ = txt(t3, x.b.x - b.x + x.b.w / 2, x.b.y - b.y + x.b.d / 2 + x.dy, x.s, x.size, x.col || '#cbd5e1'); if (x.big) { t_.setAttribute('font-weight', 800); t_.setAttribute('letter-spacing', '0.04em'); } });
}

/* Teile eines Geräts mit Position (zusammengebaut) und Explosionsrichtung */
function partsFor(d, e, t) {
  const hw = d.hw, k = hw.kind, L = [];
  const add = (key, b, dir, draw, label) => L.push({ key, b: ex(b, t, ...dir), draw, label });
  const q = qstage(d, e);
  if (k === 'pc') {
    const { cpu, board, ram, gpu, psu, sto, cool } = e;
    const BX = 20, BY = 25, lay = boardLayout(board, cpu, BX, BY);
    const slots = ramSlots(lay, ram.sticks, 1);
    const sk = lay.sockets[0], scx = sk.x + sk.w / 2, scy = sk.y + sk.d / 2, BZ = 10;
    add('tray', { x: 0, y: 0, z: 0, w: 300, d: 220, h: 6 }, [0, 0, 0], (g, b) => box(g, b, '#334155'));
    add('board', { x: BX, y: BY, z: 6, w: lay.w, d: lay.d, h: 4 }, [0, 0, 8], (g, b) => { const lay2 = boardLayout(board, cpu, b.x, b.y); drawBoard(g, b, board, cpu, q, lay2, ramSlots(lay2, ram.sticks, 1)); }, `Mainboard · ${board.name.replace('Mainboard ', '')}`);
    if (sto.kind === 'nvme') { const m = lay.m2[0]; add('nvme', { x: m.x + 1, y: m.y + 2, z: BZ + 2, w: m.w - 2, d: m.d - 3, h: 1.5 }, [0, 0, 55], (g, b) => { box(g, b, '#0f3d2e'); const tp = top(g, b); for (let i = 0; i < 3; i++) sv('rect', { x: 1.5, y: 4 + i * (b.d - 8) / 3, width: b.w - 3, height: (b.d - 8) / 3 - 2, fill: '#111827' }, tp); sv('rect', { x: 0, y: 0, width: b.w, height: 2, fill: '#ca8a04' }, tp); }, `SSD · ${sto.name} im Steckplatz ${m.name}`); }
    add('cpu', { x: scx - 12, y: scy - 12, z: BZ + 1.6, w: 24, d: 24, h: 3.4 }, [0, 0, 80], (g, b) => drawCPU(g, b, cpu), `CPU · ${cpu.name} (${cpu.socket})`);
    slots.forEach((sl, i) => add('ram' + i, { x: sl.x + 3, y: sl.y + 1.2, z: BZ + 3, w: sl.w - 6, d: 3.4, h: 20 }, [0, 0, 110], (g, b) => drawRAM(g, b, ram), i === 0 ? `RAM · ${ram.name} in ${slots.map(x => x.name).join(' + ')}${slots.length === 2 && lay.dimms.length === 4 ? ' (Dual Channel)' : ''}` : null));
    if (cool.kind === 'aio') {
      add('pump', { x: scx - 16, y: scy - 16, z: BZ + 5, w: 32, d: 32, h: 12 }, [0, 0, 150], (g, b) => { box(g, b, '#1f2937'); const tp = top(g, b); sv('circle', { cx: 16, cy: 16, r: 11, fill: '#0ea5e9', opacity: .7 }, tp); }, `Kühler · ${cool.name}`);
      add('rad', { x: 30, y: 4, z: 160, w: 170, d: 34, h: 14 }, [0, 0, 70], (g, b) => { box(g, b, '#111827'); [28, 85, 142].forEach(cx => fanTop(g, b, cx, 17, 14)); }, null);
    } else {
      const h = cool.kind === 'tower' ? 72 : 22, w = cool.kind === 'tower' ? 46 : 40;
      add('cooler', { x: scx - w / 2, y: scy - w / 2, z: BZ + 5, w, d: w, h }, [0, 0, 160], (g, b) => { box(g, b, cool.kind === 'tower' ? '#94a3b8' : '#475569'); const fr = front(g, b); for (let i = 4; i < b.h - 2; i += 3.5) sv('line', { x1: 2, y1: i, x2: b.w - 2, y2: i, stroke: 'rgba(15,23,42,.25)' }, fr); fanTop(g, b, b.w / 2, b.d / 2, b.w * 0.42); }, `Kühler · ${cool.name}`);
    }
    if (gpu.id !== 'none') {
      const sl = lay.pcie.find(x => x.x16 && !x.x4), len = Math.round((gpu.w > 250 ? 300 : gpu.w > 150 ? 267 : 240) * lay.s), thick = (gpu.fans || 2) >= 3 ? 32 : 26;
      add('gpu', { x: sl.x - 1, y: BY - 2, z: BZ + 3, w: thick, d: len, h: 66 }, [0, 0, 120], (g, b) => { box(g, b, gpu.color || '#1f2937'); const sd = side(g, b), n = gpu.fans || 2; for (let i = 0; i < n; i++) { const cx = b.d / (n * 2) * (2 * i + 1); sv('circle', { cx, cy: b.h / 2, r: Math.min(b.d / (n * 2), b.h / 2) - 3, fill: '#0f172a', stroke: '#475569' }, sd); sv('circle', { cx, cy: b.h / 2, r: 5, fill: '#334155' }, sd); } const tp = top(g, b); txt(tp, b.w / 2, b.d / 2, gpu.name.replace('NVIDIA GeForce ', '').replace('AMD Radeon ', ''), 6, '#cbd5e1'); sv('rect', { x: 0, y: -3, width: b.w, height: 3, fill: '#94a3b8' }, tp); }, `GPU · ${gpu.name} im Steckplatz ${sl.name} (${gpu.w} W)`);
    }
    add('psu', { x: 210, y: 140, z: 6, w: 80, d: 70, h: 52 }, [120, 0, 0], (g, b) => { box(g, b, '#1f2937'); fanTop(g, b, 40, 35, 26); const fr = front(g, b); txt(fr, b.w / 2, 30, `${psu.w} W`, 10); }, `Netzteil · ${psu.name}`);
    if (sto.kind === 'ssd' || sto.kind === 'hdd') add('drive', { x: 215, y: 20, z: 6, w: 64, d: 46, h: sto.kind === 'hdd' ? 18 : 8 }, [110, -50, 0], (g, b) => { box(g, b, sto.kind === 'hdd' ? '#9ca3af' : '#1e293b'); const tp = top(g, b); if (sto.kind === 'hdd') sv('circle', { cx: 32, cy: 23, r: 16, fill: '#cbd5e1', stroke: '#64748b' }, tp); else txt(tp, 32, 26, 'SSD', 9); }, `Laufwerk · ${sto.name} (am SATA-Port)`);
    if (L.at(-1).key === 'drive') L.at(-1).short = sto.kind === 'hdd' ? 'HDD' : 'SSD';
    add('fan', { x: 225, y: 100, z: 70, w: 60, d: 12, h: 60 }, [70, 0, 50], (g, b) => { box(g, b, '#0f172a'); const fr = front(g, b); sv('circle', { cx: 30, cy: 30, r: 25, fill: '#1e293b', stroke: '#475569' }, fr); sv('circle', { cx: 30, cy: 30, r: 7, fill: '#334155' }, fr); }, 'Gehäuselüfter');
    add('cover', { x: 0, y: 0, z: 0, w: 300, d: 220, h: 180 }, [0, 0, 0], (g, b) => wire(g, b, { op: 1 - t * 0.85 }), null);
  }
  if (k === 'server') {
    const { cpu, board, ram, psu, sto, cpus } = e;
    const BX = 20, BY = 30, lay = boardLayout(board, cpu, BX, BY, cpus), BZ = 10;
    const slots = ramSlots(lay, Math.min(ram.sticks, board.slots), cpus);
    add('tray', { x: 0, y: 0, z: 0, w: 460, d: 330, h: 6 }, [0, 0, 0], (g, b) => box(g, b, '#334155'));
    add('board', { x: BX, y: BY, z: 6, w: lay.w, d: lay.d, h: 4 }, [0, 0, 8], (g, b) => { const lay2 = boardLayout(board, cpu, b.x, b.y, cpus); drawBoard(g, b, board, cpu, q, lay2, ramSlots(lay2, Math.min(ram.sticks, board.slots), cpus)); }, `Server-Mainboard · ${board.name.replace('Server-Mainboard ', '')}`);
    lay.sockets.forEach((sk, i) => {
      if (i >= cpus) return;
      add('cpu' + i, { x: sk.x + 3, y: sk.y + 3, z: BZ + 1.6, w: sk.w - 6, d: sk.d - 6, h: 4 }, [0, 0, 90], (g, b) => drawCPU(g, b, cpu), i === 0 ? `CPU · ${cpus} × ${cpu.name} (${cpu.socket})` : null);
      add('hs' + i, { x: sk.x - 6, y: sk.y - 6, z: BZ + 5.6, w: sk.w + 12, d: sk.d + 12, h: 26 }, [0, 0, 160], (g, b) => { box(g, b, '#cbd5e1'); const tp = top(g, b); for (let j = 3; j < b.w; j += 4) sv('line', { x1: j, y1: 2, x2: j, y2: b.d - 2, stroke: 'rgba(15,23,42,.25)' }, tp); }, i === 0 ? 'Kühlkörper (passiv – die Gehäuselüfter blasen durch)' : null);
    });
    if (cpus < lay.sockets.length) L.push({ key: 'sockinfo', b: lay.sockets[1], draw: () => {}, label: 'Sockel 2 leer: Steckplätze von CPU 2 sind ohne CPU nicht nutzbar' });
    slots.forEach((sl, i) => add('ram' + i, { x: sl.x + .2, y: sl.y + 3, z: BZ + 3, w: 3, d: sl.d - 6, h: 22 }, [0, 0, 115], (g, b) => drawRAM(g, b, ram), i === 0 ? `RAM · ${ram.name} (${slots.length} von ${board.slots} Steckplätzen, je Kanal ein Modul)` : null));
    for (let i = 0; i < 5; i++) add('sfan' + i, { x: 28 + i * 58, y: 234, z: 6, w: 50, d: 14, h: 42 }, [0, 60, 40], (g, b) => { box(g, b, '#0f172a'); const fr = front(g, b); sv('circle', { cx: 25, cy: 21, r: 18, fill: '#1e293b', stroke: '#475569' }, fr); }, i === 0 ? 'Lüfterreihe (redundant, Luft strömt von vorn nach hinten)' : null);
    const nd = sto.drives || 0;
    for (let i = 0; i < nd; i++) add('drive' + i, { x: 18 + i * 52, y: 288, z: 8, w: 46, d: 40, h: 24 }, [0, 130, 0], (g, b) => { box(g, b, i < 2 ? '#1e293b' : '#9ca3af'); const fr = front(g, b); sv('rect', { x: 4, y: 6, width: 30, height: 12, rx: 2, fill: '#0f172a' }, fr); sv('circle', { cx: 40, cy: 12, r: 2.4, class: 'led disk' + (d.hw.up ? ' g blink-rnd' : ''), style: `animation-delay:${(i * 0.37) % 1}s` }, fr); txt(fr, 19, 15, i < 2 ? 'SSD' : 'HDD', 6); }, i === 0 ? `Laufwerke · ${sto.name} (Hot-Swap-Schächte)` : null);
    if (sto.kind === 'raid') { const r = lay.risers[1]; add('raid', { x: r.x + 4, y: r.y + 2, z: BZ + 4, w: r.w - 8, d: 5, h: 50 }, [0, -60, 90], (g, b) => { box(g, b, '#14532d'); const fr = front(g, b); txt(fr, b.w / 2, 20, 'RAID-Controller', 6, '#bbf7d0'); for (let j = 0; j < 4; j++) sv('rect', { x: 6 + j * 12, y: 30, width: 8, height: 6, fill: '#0f172a' }, fr); }, 'RAID-Controller im Riser 2 (Ausfallsicherheit der Platten)'); }
    { const o = lay.ocp; add('ocpcard', { x: o.x + 1, y: o.y - 18, z: BZ + 2, w: o.w - 2, d: 30, h: 4 }, [0, -50, 30], (g, b) => { box(g, b, '#1e3a8a'); }, 'Netzwerkkarte (OCP 3.0) mit LAN 1 und LAN 2'); }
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
function drawCPU(g, b, cpu) {
  const intel = cpu.v === 'intel';
  box(g, b, '#cbd5e1');
  const tp = top(g, b);
  sv('rect', { x: 1.5, y: 1.5, width: b.w - 3, height: b.d - 3, rx: 1.5, fill: '#e2e8f0', stroke: '#94a3b8', 'stroke-width': .5 }, tp);
  sv('rect', { x: 1.5, y: b.d - 6, width: b.w - 3, height: 4.5, fill: intel ? '#0071c5' : '#d9312b' }, tp);
  txt(tp, b.w / 2, b.d / 2, intel ? 'INTEL' : 'AMD', b.w > 30 ? 7 : 4.5, '#334155');
  txt(tp, b.w / 2, b.d - 2.8, cpu.socket, 3, '#fff');
  sv('path', { d: 'M1.5 4 L4 1.5 L1.5 1.5 Z', fill: '#ca8a04' }, tp);
  if (cpu.socket === 'AM4') { const fr = front(g, b); for (let i = 0; i < 10; i++) sv('line', { x1: 2 + i * 2.2, y1: b.h, x2: 2 + i * 2.2, y2: b.h + 3, stroke: '#ca8a04', 'stroke-width': .7 }, fr); }
}
function drawRAM(g, b, ram) {
  const ecc = ram.type.includes('RDIMM'), d5 = ram.type.startsWith('DDR5');
  box(g, b, d5 ? '#166534' : '#1e3a8a');
  const along = b.w > b.d, L_ = along ? b.w : b.d, fr = along ? front(g, b) : side(g, b), n = ecc ? 9 : 8;
  for (let i = 0; i < n; i++) sv('rect', { x: 3 + i * (L_ - 6) / n, y: 5, width: (L_ - 6) / n - 1.5, height: 7, fill: '#0f172a' }, fr);
  if (d5) sv('rect', { x: L_ / 2 - 3, y: 13.5, width: 6, height: 2.5, fill: '#111827' }, fr);
  sv('rect', { x: 0, y: b.h - 2.5, width: L_, height: 2.5, fill: '#ca8a04' }, fr);
  sv('rect', { x: d5 ? L_ / 2 - .8 : L_ * 0.42, y: b.h - 2.5, width: 1.6, height: 2.5, fill: '#0b1220' }, fr);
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
const H = { sel: null, view: 'explode', t: 0.75, anim: null, rot: 0, elev: ISO_E };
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
    ds.forEach(d => { hwEnsure(d); recompute(d); L.append(el('button', { class: 'hw-dev' + (d.id === H.sel ? ' active' : ''), onclick: () => { H.sel = d.id; H.z = { k: 1, cx: null, cy: null }; renderHW(); } }, el('span', { class: 'hw-dot ' + d.hw.state }), d.name, el('small', {}, { an: 'läuft', aus: 'aus', nostrom: 'kein Strom', fehler: 'Startfehler' }[d.hw.state]))); });
  });
  const d = H.sel && NET.byId(H.sel);
  $('#hw-title').textContent = d ? `${d.name} · ${NET.TYPES[d.type].label}` : 'Hardware-Werkstatt';
  $$('#hw-viewtabs button').forEach(b => b.classList.toggle('active', b.dataset.v === H.view));
  $('#hw-explode-row').style.display = H.view === 'explode' ? '' : 'none';
  $('#hw-gizmo').hidden = H.view !== 'explode';
  $('#hw-t').value = H.t; $('#hw-rot').value = H.rot;
  if (!d) { $('#hw-svg').innerHTML = ''; $('#hw-panel').innerHTML = ''; return; }
  const e = recompute(d);
  const hasPlan = d.hw.kind === 'pc' || d.hw.kind === 'server';
  $$('#hw-viewtabs button').forEach(b => { if (b.dataset.v === 'plan') b.style.display = hasPlan ? '' : 'none'; });
  if (H.view === 'plan' && !hasPlan) H.view = 'explode';
  if (H.view === 'explode') drawExplode(d, e); else if (H.view === 'plan') drawPlan(d, e); else drawFront(d, e);
  applyZoom();
  renderPanel(d, e);
}
function drawExplode(d, e) {
  const svg = $('#hw-svg'); svg.innerHTML = '';
  const defs = sv('defs', {}, svg);
  const rg = sv('radialGradient', { id: 'hwbg', cx: '50%', cy: '45%', r: '70%' }, defs);
  sv('stop', { offset: '0', 'stop-color': 'var(--hw-bg1)' }, rg); sv('stop', { offset: '1', 'stop-color': 'var(--hw-bg2)' }, rg);
  const bgRect = sv('rect', { x: -2000, y: -2000, width: 4000, height: 4000, fill: 'url(#hwbg)' }, svg);
  const g = sv('g', {}, svg);
  const t = H.t;
  const parts = partsFor(d, e, t);
  const shadowRef = parts[0].b;
  const rcx = shadowRef.x + shadowRef.w / 2, rcy = shadowRef.y + shadowRef.d / 2, ra = (H.rot || 0) * Math.PI / 180;
  ROT = { c: Math.cos(ra), s: Math.sin(ra), cx: rcx, cy: rcy };
  setCam(H.elev);
  /* Rahmen unabhängig von der Blickrichtung: Kugel um alle Teile (bei Parallelprojektion immer ein Kreis) */
  let rad = 0, zTop = 0;
  parts.forEach(p => { const b = p.b; zTop = Math.max(zTop, b.z + b.h); });
  const rcz = zTop / 2;
  parts.forEach(p => { const b = p.b; [b.x, b.x + b.w].forEach(x => [b.y, b.y + b.d].forEach(y => [b.z, b.z + b.h].forEach(z => { rad = Math.max(rad, Math.hypot(x - rcx, y - rcy, z - rcz)); }))); });
  const cc = P(rcx, rcy, rcz), rr = rad * KZ * 0.82;
  BB = { x0: cc[0] - rr, y0: cc[1] - rr, x1: cc[0] + rr, y1: cc[1] + rr };
  const below = CAM.se < 0;
  const fixed = below ? { board: 1e9 - 2, tray: 1e9 - 1 } : { tray: -1e9, board: -1e9 + 1 };
  const order = parts.map((p, i) => ({ p, i, k: p.key in fixed ? fixed[p.key] : p.key === 'cover' ? 1e9 : dep(p.b.x + p.b.w / 2, p.b.y + p.b.d / 2, p.b.z + p.b.h / 2) }));
  order.sort((a, b) => a.k - b.k || a.i - b.i);
  if (CAM.se > 0.15 && CAM.se < 0.97) { const c0 = P(rcx, rcy, 0), r0 = (shadowRef.w + shadowRef.d) * 0.36 * KZ; sv('ellipse', { cx: c0[0], cy: c0[1] + 10, rx: r0, ry: r0 * CAM.se, fill: `rgba(15,23,42,${(0.14 * Math.min(1, (1 - CAM.se) * 3)).toFixed(3)})` }, g); }
  order.forEach(({ p }) => { const pg = sv('g', { class: 'hw-part', 'data-key': p.key }, g); p.draw(pg, p.b); if (p.label) sv('title', {}, pg).textContent = `${shortLabel(p, d)}: ${p.label}`; });
  const pad = 10;
  H.vb = [BB.x0 - pad, BB.y0 - pad, BB.x1 - BB.x0 + pad * 2, BB.y1 - BB.y0 + pad * 2];
  svg.setAttribute('viewBox', H.vb.join(' '));
  BB = null; ROT = { c: 1, s: 0, cx: 0, cy: 0 }; setCam(ISO_E);
  drawGizmo();
}

/* ======================= Orientierungskugel (wie der ViewCube in CAD-Programmen) ======================= */
const GZ_DIRS = [
  { n: 'Oben', v: [0, 0, 1], yaw: -45, el: 90 }, { n: 'Unten', v: [0, 0, -1], yaw: -45, el: -90 },
  { n: 'Vorne', v: [0, 1, 0], yaw: -45, el: 0 }, { n: 'Hinten', v: [0, -1, 0], yaw: 135, el: 0 },
  { n: 'Rechts', v: [1, 0, 0], yaw: 45, el: 0 }, { n: 'Links', v: [-1, 0, 0], yaw: -135, el: 0 },
];
function gzProj(v) {
  const a = (H.rot || 0) * Math.PI / 180, e = H.elev * Math.PI / 180;
  const x = v[0] * Math.cos(a) - v[1] * Math.sin(a), y = v[0] * Math.sin(a) + v[1] * Math.cos(a), z = v[2];
  const w = (x + y) / Math.SQRT2;
  return { sx: (x - y) / Math.SQRT2, sy: w * Math.sin(e) - z * Math.cos(e), dp: w * Math.cos(e) + z * Math.sin(e) };
}
function drawGizmo() {
  const gz = $('#hw-gizmo'); if (!gz) return;
  gz.hidden = H.view !== 'explode';
  const svg = gz.querySelector('svg'); svg.innerHTML = '';
  const R = 44, c = 60;
  const defs = sv('defs', {}, svg), rg = sv('radialGradient', { id: 'gzball', cx: '38%', cy: '32%', r: '75%' }, defs);
  sv('stop', { offset: '0', 'stop-color': 'var(--gz-hi)' }, rg); sv('stop', { offset: '1', 'stop-color': 'var(--gz-lo)' }, rg);
  sv('circle', { cx: c, cy: c, r: R, fill: 'url(#gzball)', class: 'gz-ball' }, svg);
  /* Äquator (Boden) und Meridian */
  const ring = f => { const p = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = gzProj(f(a)); p.push([c + q.sx * R, c + q.sy * R]); } sv('polyline', { points: pts(p), fill: 'none', class: 'gz-ring' }, svg); };
  ring(a => [Math.cos(a), Math.sin(a), 0]); ring(a => [Math.cos(a), 0, Math.sin(a)]); ring(a => [0, Math.cos(a), Math.sin(a)]);
  const items = GZ_DIRS.map(d => ({ d, q: gzProj(d.v) })).sort((a, b) => a.q.dp - b.q.dp);
  const AX = { Rechts: '#ef4444', Vorne: '#22c55e', Oben: '#3b82f6' };
  items.forEach(({ d, q }) => {
    const x = c + q.sx * R, y = c + q.sy * R, back = q.dp < -0.05;
    if (AX[d.n]) sv('line', { x1: c, y1: c, x2: x, y2: y, stroke: AX[d.n], 'stroke-width': 2.2, opacity: back ? .35 : .9 }, svg);
    const bt = sv('g', { class: 'gz-btn' + (back ? ' back' : ''), 'data-dir': d.n, tabindex: 0 }, svg);
    sv('circle', { cx: x, cy: y, r: back ? 6 : 8.5, class: 'gz-dot', style: AX[d.n] ? `fill:${AX[d.n]}` : '' }, bt);
    if (!back) { const t_ = sv('text', { x, y: y - 11, 'text-anchor': 'middle', class: 'gz-txt' }, bt); t_.textContent = d.n; }
    sv('title', {}, bt).textContent = `Ansicht von ${d.n.toLowerCase()}`;
  });
  $('#hw-gizmo-info').textContent = `${Math.round(H.rot)}° · ${Math.round(H.elev)}°`;
}
function animateView(yaw, el) {
  if (H.viewAnim) cancelAnimationFrame(H.viewAnim);
  const y0 = H.rot, e0 = H.elev; let dy = ((yaw - y0) % 360 + 540) % 360 - 180;
  const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 450), f = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; H.rot = ((y0 + dy * f + 180) % 360 + 360) % 360 - 180; H.elev = e0 + (el - e0) * f; const d = H.sel && NET.byId(H.sel); if (d && H.view === 'explode') { drawExplode(d, recompute(d)); applyZoom(); $('#hw-rot').value = Math.round(H.rot); } H.viewAnim = k < 1 ? requestAnimationFrame(step) : null; };
  H.viewAnim = requestAnimationFrame(step);
}
/* Kurze Namen für die Beschriftung in der Zeichnung (Details stehen rechts und im Tooltip) */
const SHORT = { tray: 'Gehäuse', board: 'Mainboard', nvme: 'SSD', cpu: 'CPU', ram: 'RAM', pump: 'CPU-Kühler', cooler: 'CPU-Kühler', gpu: 'GPU', psu: 'Netzteil', drive: 'Laufwerke', fan: 'Lüfter', sfan: 'Lüfter', hs: 'Kühlkörper', sockinfo: 'Sockel 2 (leer)', raid: 'RAID-Controller', ocpcard: 'Netzwerkkarte', mem: 'RAM + Flash', ports: 'Ports' };
function shortLabel(p, d) {
  if (p.short) return p.short;
  const k = p.key.replace(/\d+$/, '');
  if (k === 'chip') return d.hw.kind === 'switch' ? 'ASIC' : 'Prozessor';
  if (k === 'board' && d.hw.kind !== 'pc' && d.hw.kind !== 'server') return 'Platine';
  return SHORT[k] || p.label.split(' · ')[0].split(' (')[0];
}

/* ======================= Vorder- und Rückseite mit Strom ======================= */
function led(g, cx, cy, cls, attrs = {}) { return sv('circle', { cx, cy, r: 5, class: 'led ' + cls, ...attrs }, g); }
function drawFront(d, e) {
  const svg = $('#hw-svg'); svg.innerHTML = '';
  H.vb = [0, 0, 960, 560]; svg.setAttribute('viewBox', '0 0 960 560');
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

/* ======================= Mainboard-Plan (Draufsicht) ======================= */
const TIPS = {
  io: 'Rückseiten-I/O: USB, Netzwerk, Audio, Monitor-Ausgänge der CPU-Grafik', vrm: 'Spannungswandler (VRM) mit Kühlkörper: erzeugen die genaue CPU-Spannung',
  eps: 'CPU-Stromanschluss (8-Pin EPS) vom Netzteil', socket: 'CPU-Sockel', dimm: 'DIMM-Steckplatz für Arbeitsspeicher', atx: '24-Pin-Hauptstromanschluss vom Netzteil',
  chip: 'Chipsatz: verbindet CPU mit USB, SATA, weiteren PCIe-Lanes', pcie16: 'PCIe x16: für die Grafikkarte (verstärkt)', pcie1: 'PCIe x1: z. B. für Netzwerk- oder WLAN-Karten',
  m2: 'M.2-Steckplatz für NVMe-SSDs', sata: 'SATA-Anschlüsse für 2,5″-SSDs und Festplatten', bat: 'CMOS-Batterie: hält Uhrzeit und BIOS-Einstellungen',
  front: 'Frontpanel-Anschlüsse: Einschalter, Reset, LEDs', usb: 'Interne USB-Anschlüsse für die Gehäusefront', audio: 'Audio-Chip mit Kondensatoren', qled: 'Kontroll-LEDs: zeigen, an welcher Stufe der Start scheitert',
  fan: 'Lüfteranschluss (CPU_FAN)', riser: 'Riser-Steckplatz: hier sitzen PCIe-Karten (z. B. RAID-Controller) im Winkel', ocp: 'OCP-3.0-Steckplatz für die Netzwerkkarte', bmc: 'BMC: eigener kleiner Rechner für Fernwartung (IPMI/Redfish), auch bei ausgeschaltetem Server',
  pch: 'PCH (Chipsatz)', sas: 'SlimSAS: Datenkabel zur Laufwerks-Backplane vorne', pwr: 'Stromanschlüsse von den Netzteilen',
};
function drawPlan(d, e) {
  const svg = $('#hw-svg'); svg.innerHTML = '';
  const { board, cpu, ram, gpu, sto } = e, cpus = e.cpus || 1;
  const lay = boardLayout(board, cpu, 0, 0, cpus), pc = lay.kind === 'pc';
  const T = r => pc ? { x: r.y, y: r.x, w: r.d, h: r.w } : { x: r.x, y: r.y, w: r.w, h: r.d };
  const W = pc ? lay.d : lay.w, Hh = pc ? lay.w : lay.d;
  const fs = pc ? 4.2 : 5.2;
  const g = sv('g', {}, svg);
  sv('rect', { x: -40, y: -40, width: W + 400, height: Hh + 100, fill: 'var(--hw-bg2)' }, g);
  sv('rect', { x: 0, y: 0, width: W, height: Hh, rx: 2, fill: board.color, stroke: '#0b1220', 'stroke-width': .8 }, g);
  for (let i = 1; i < 20; i++) sv('line', { x1: 3, y1: i * Hh / 20, x2: W - 3, y2: i * Hh / 20 + (i % 4) * 1.5, stroke: 'rgba(148,163,184,.07)', 'stroke-width': .5 }, g);
  [[5, 5], [W - 5, 5], [5, Hh - 5], [W - 5, Hh - 5], [W / 2, 5], [W / 2, Hh - 5]].forEach(([x, y]) => sv('circle', { cx: x, cy: y, r: 2, fill: '#cbd5e1', stroke: '#64748b', 'stroke-width': .4 }, g));
  const outs = [];
  const el_ = (r, fill, tip, label, o = {}) => {
    const q = T(r); const gg = sv('g', { class: 'plan-el' }, g);
    sv('rect', { x: q.x, y: q.y, width: q.w, height: q.h, rx: o.rx ?? .6, fill, stroke: o.stroke || 'rgba(0,0,0,.45)', 'stroke-width': .4 }, gg);
    if (tip) sv('title', {}, gg).textContent = tip;
    if (label) { if (o.inside && q.w > label.length * fs * 0.55) txt(gg, q.x + q.w / 2, q.y + q.h / 2 + fs * 0.35, label, fs, o.col || '#e2e8f0'); else outs.push({ x: q.x + q.w, y: q.y + q.h / 2, label }); }
    return { q, gg };
  };
  const used = new Set(ramSlots(lay, Math.min(ram.sticks, board.slots), cpus));
  if (pc) {
    el_(lay.io, '#64748b', TIPS.io, 'Rückseiten-I/O');
    lay.vrm.forEach((v, i) => el_(v, '#334155', TIPS.vrm, i === 0 ? 'Spannungswandler (VRM)' : null));
    el_(lay.eps, '#111827', TIPS.eps, 'CPU-Strom 8-Pin');
    el_(lay.atx24, '#111827', TIPS.atx, 'ATX 24-Pin');
    el_(lay.chipset, '#475569', TIPS.chip, 'Chipsatz ' + board.id.split('-')[0].toUpperCase(), { inside: true });
    lay.pcie.forEach(p => el_(p, p.x16 && !p.x4 ? '#cbd5e1' : '#111827', p.x16 ? (p.x4 ? 'PCIe x16-Steckplatz, aber nur mit 4 Lanes angebunden' : TIPS.pcie16) : TIPS.pcie1, p.name));
    lay.m2.forEach(m => el_(m, '#0b1220', TIPS.m2, m.name));
    lay.sata.forEach((st, i) => el_(st, '#1d4ed8', TIPS.sata, i === 0 ? 'SATA 1–4' : null));
    el_(lay.front, '#111827', TIPS.front, 'Frontpanel'); el_(lay.usb, '#111827', TIPS.usb, 'USB intern'); el_(lay.audio, '#0f172a', TIPS.audio, 'Audio');
    el_(lay.fanHdr, '#f8fafc', TIPS.fan, 'CPU_FAN');
    const bq = T({ x: lay.battery.x, y: lay.battery.y, w: 0, d: 0 }); const bg = sv('g', { class: 'plan-el' }, g); sv('circle', { cx: bq.x, cy: bq.y, r: lay.battery.r, fill: '#e5e7eb', stroke: '#9ca3af' }, bg); sv('title', {}, bg).textContent = TIPS.bat; outs.push({ x: bq.x + 6, y: bq.y, label: 'CMOS-Batterie' });
    const qq = T({ x: lay.qled.x, y: lay.qled.y, w: 0, d: 0 }); const qg = sv('g', { class: 'plan-el' }, g); const qst = qstage(d, e);
    ['CPU', 'DRAM', 'VGA', 'BOOT'].forEach((s_, i) => { sv('circle', { cx: qq.x, cy: qq.y + i * 5, r: 1.6, class: 'led ' + (qst === s_ || (qst === 'PWR' && i === 0) ? 'r blink' : '') }, qg); txt(qg, qq.x - 3, qq.y + i * 5 + 1.3, s_, 2.6, '#cbd5e1', 'end'); });
    sv('title', {}, qg).textContent = TIPS.qled; outs.push({ x: qq.x + 3, y: qq.y + 7, label: 'Kontroll-LEDs' });
    lay.dimms.forEach(dm => { const r = el_(dm, used.has(dm) ? '#111827' : '#1f2937', `${TIPS.dimm} ${dm.name}${used.has(dm) ? ' – bestückt' : ' – frei'}`, null); txt(g, r.q.x + r.q.w / 2, r.q.y - 2, dm.name, 3.2, 'var(--text)'); });
  } else {
    lay.risers.forEach((r, i) => el_(r, '#111827', TIPS.riser, `Riser ${i + 1}`));
    el_(lay.ocp, '#64748b', TIPS.ocp, 'OCP-NIC');
    el_(lay.bmc, '#111827', TIPS.bmc, 'BMC', { inside: false });
    el_(lay.pch, '#475569', TIPS.pch, 'PCH', { inside: true });
    lay.m2.forEach((m, i) => el_(m, '#0f3d2e', TIPS.m2, i === 0 ? 'M.2 (Boot-SSD)' : null));
    lay.slimsas.forEach((s_, i) => el_(s_, '#111827', TIPS.sas, i === 0 ? 'SlimSAS → Backplane' : null));
    lay.pwr.forEach((p_, i) => el_(p_, '#111827', TIPS.pwr, i === 0 ? 'Strom vom Netzteil' : null));
    lay.fanHdr.forEach((f, i) => el_(f, '#f8fafc', 'Lüfteranschluss', i === 0 ? 'Lüfteranschlüsse' : null));
    lay.dimms.forEach(dm => { const r = el_(dm, used.has(dm) ? '#111827' : ((dm.cpu < cpus) ? '#1f2937' : '#374151'), `${TIPS.dimm} ${dm.name}${used.has(dm) ? ' – bestückt' : dm.cpu >= cpus ? ' – ohne CPU 2 nicht nutzbar' : ' – frei'}`, null); });
    txt(g, W / 2, -6, 'Rückseite (Netzteile, Riser, Netzwerk)', 5, 'var(--muted)');
    txt(g, W / 2, Hh + 10, 'Vorderseite (Lüfter, Laufwerke) – Luftstrom ↑', 5, 'var(--muted)');
  }
  lay.sockets.forEach((sk, i) => {
    const r = el_(sk, board.socket === 'AM4' ? '#f1f5f9' : '#b45309', `${TIPS.socket} ${board.socket}: ${board.socket === 'AM4' ? 'Löcher – die Pins sitzen an der CPU (PGA)' : 'federnde Kontakte im Sockel (LGA)'}`, i === 0 ? `CPU-Sockel ${board.socket}` : null);
    if (i < cpus) {
      const q = r.q, intel = cpu.v === 'intel';
      sv('rect', { x: q.x + 1.2, y: q.y + 1.2, width: q.w - 2.4, height: q.h - 2.4, rx: 1, fill: '#e2e8f0', stroke: '#94a3b8', 'stroke-width': .5, opacity: .95 }, g);
      sv('rect', { x: q.x + 1.2, y: q.y + q.h - 4.5, width: q.w - 2.4, height: 3.3, fill: intel ? '#0071c5' : '#d9312b' }, g);
      txt(g, q.x + q.w / 2, q.y + q.h / 2, intel ? 'INTEL' : 'AMD', pc ? 4 : 6, '#334155');
    }
  });
  ramSlots(lay, Math.min(ram.sticks, board.slots), cpus).forEach(sl => { const q = T(sl); sv('rect', { x: q.x + .5, y: q.y + 2, width: q.w - 1, height: q.h - 4, fill: ram.type.startsWith('DDR5') ? '#16a34a' : '#2563eb', opacity: .9 }, g); });
  if (pc && sto.kind === 'nvme') { const q = T(lay.m2[0]); sv('rect', { x: q.x + 1, y: q.y + 1, width: q.w - 2, height: q.h - 2, fill: '#065f46', stroke: '#ca8a04', 'stroke-width': .5 }, g); txt(g, q.x + q.w / 2, q.y + q.h / 2 + 1.4, 'NVMe-SSD', 3.8, '#d1fae5'); }
  if (pc && gpu.id !== 'none') {
    const sl = lay.pcie.find(x => x.x16 && !x.x4), len = Math.round((gpu.w > 250 ? 300 : gpu.w > 150 ? 267 : 240) * lay.s), thick = (gpu.fans || 2) >= 3 ? 32 : 26;
    const q = T({ x: sl.x - 1, y: 0, w: thick, d: len });
    sv('rect', { x: q.x, y: q.y, width: q.w, height: q.h, rx: 2, fill: 'rgba(239,68,68,.12)', stroke: '#ef4444', 'stroke-width': .8, 'stroke-dasharray': '3 2' }, g);
    txt(g, q.x + q.w / 2, q.y + q.h / 2 + 1, `Grafikkarte (${gpu.name.replace('NVIDIA GeForce ', '').replace('AMD Radeon ', '')}) – verdeckt die Steckplätze darunter`, 3.4, '#fecaca');
  }
  if (!pc) {
    if (e.sto.kind === 'raid') { const q = T(lay.risers[1]); sv('rect', { x: q.x + 2, y: q.y - 3, width: q.w - 4, height: q.h + 6, fill: 'rgba(34,197,94,.25)', stroke: '#22c55e', 'stroke-width': .6 }, g); txt(g, q.x + q.w / 2, q.y + q.h + 9, 'RAID-Controller', 4.4, '#bbf7d0'); }
    const q = T(lay.ocp); sv('rect', { x: q.x, y: q.y, width: q.w, height: q.h, fill: 'rgba(59,130,246,.35)', stroke: '#3b82f6', 'stroke-width': .6 }, g);
  }
  outs.sort((a, b) => a.y - b.y);
  let y = -8; const lx = W + 26;
  outs.forEach(o => { y = Math.max(y + fs * 2.1, o.y); sv('polyline', { points: `${o.x},${o.y} ${lx - 10},${y} ${lx - 3},${y}`, fill: 'none', stroke: 'var(--hw-line)', 'stroke-width': .5 }, g); sv('circle', { cx: o.x, cy: o.y, r: .9, fill: 'var(--hw-line)' }, g); const t_ = sv('text', { x: lx, y: y + fs * 0.35, class: 'hw-label', style: `font-size:${fs * 1.15}px;stroke-width:${fs * 0.3}px` }, g); t_.textContent = o.label; });
  const maxY = Math.max(Hh + 16, y + 8);
  H.vb = [-14, -16, lx + 110 + 14, maxY + 20];
  svg.setAttribute('viewBox', H.vb.join(' '));
  txt(g, 0, maxY + 2, pc ? `${board.ff === 'mATX' ? 'Micro-ATX 244 × 244 mm' : 'ATX 305 × 244 mm'} · maßstabsgetreu · Maus über ein Bauteil für eine Erklärung` : 'Server-Mainboard · Maus über ein Bauteil für eine Erklärung', 3.6, 'var(--muted)', 'start');
}

/* ======================= Zoom und Verschieben ======================= */
H.z = { k: 1, cx: null, cy: null };
function applyZoom() {
  const svg = $('#hw-svg'); if (!svg || !H.vb) return;
  const [x, y, w, h] = H.vb, z = H.z;
  if (z.k === 1) { svg.setAttribute('viewBox', H.vb.join(' ')); return; }
  const cx = z.cx ?? x + w / 2, cy = z.cy ?? y + h / 2, nw = w / z.k, nh = h / z.k;
  svg.setAttribute('viewBox', `${cx - nw / 2} ${cy - nh / 2} ${nw} ${nh}`);
}
function svgPoint(evt) { const svg = $('#hw-svg'), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; const sc = Math.min(r.width / vb.width, r.height / vb.height); const ox = (r.width - vb.width * sc) / 2, oy = (r.height - vb.height * sc) / 2; return { x: vb.x + (evt.clientX - r.left - ox) / sc, y: vb.y + (evt.clientY - r.top - oy) / sc, sc }; }
function bindZoom() {
  const svg = $('#hw-svg');
  svg.addEventListener('wheel', ev => {
    if (H.view === 'front') return;
    ev.preventDefault();
    const p = svgPoint(ev), [x, y, w, h] = H.vb, z = H.z;
    const cx = z.cx ?? x + w / 2, cy = z.cy ?? y + h / 2;
    const k2 = Math.max(1, Math.min(8, z.k * (ev.deltaY < 0 ? 1.2 : 1 / 1.2)));
    const f = z.k / k2;
    z.cx = p.x + (cx - p.x) * f; z.cy = p.y + (cy - p.y) * f; z.k = k2;
    if (k2 === 1) { z.cx = z.cy = null; }
    applyZoom();
  }, { passive: false });
  let drag = null, spin = null, spinRaf = null;
  const redraw = () => { spinRaf = null; const d = H.sel && NET.byId(H.sel); if (!d || H.view !== 'explode') return; drawExplode(d, recompute(d)); applyZoom(); $('#hw-rot').value = Math.round(H.rot); };
  H.redraw = () => { if (!spinRaf) spinRaf = requestAnimationFrame(redraw); };
  svg.addEventListener('pointerdown', ev => {
    if (H.view !== 'explode' || ev.button !== 0 || (H.z.k !== 1 && !ev.shiftKey)) return;
    spin = { x: ev.clientX, y: ev.clientY, rot: H.rot, el: H.elev }; svg.classList.add('rotating'); ev.preventDefault();
  });
  window.addEventListener('pointermove', ev => { if (!spin) return; let r = spin.rot + (ev.clientX - spin.x) * 0.5; r = ((r + 180) % 360 + 360) % 360 - 180; H.rot = r; H.elev = Math.max(-90, Math.min(90, spin.el + (ev.clientY - spin.y) * 0.5)); H.redraw(); });
  window.addEventListener('pointerup', () => { if (spin) { spin = null; svg.classList.remove('rotating'); } });
  svg.addEventListener('pointerdown', ev => { if (H.view === 'front' || H.z.k === 1 || ev.button !== 0 || ev.shiftKey) return; drag = { x: ev.clientX, y: ev.clientY, cx: H.z.cx ?? H.vb[0] + H.vb[2] / 2, cy: H.z.cy ?? H.vb[1] + H.vb[3] / 2, sc: svgPoint(ev).sc }; svg.classList.add('panning'); });
  window.addEventListener('pointermove', ev => { if (!drag) return; H.z.cx = drag.cx - (ev.clientX - drag.x) / drag.sc; H.z.cy = drag.cy - (ev.clientY - drag.y) / drag.sc; applyZoom(); });
  window.addEventListener('pointerup', () => { drag = null; svg.classList.remove('panning'); });
  svg.addEventListener('dblclick', () => { if (H.view === 'front') return; H.z = { k: 1, cx: null, cy: null }; if (H.view === 'explode' && (H.rot || Math.abs(H.elev - ISO_E) > .01)) animateView(0, ISO_E); else applyZoom(); });
  /* Orientierungskugel: Ziehen dreht frei, Klick auf eine Richtung springt in diese Ansicht */
  const gz = $('#hw-gizmo'); let gdrag = null;
  gz.addEventListener('pointerdown', ev => { if (ev.button !== 0) return; gdrag = { x: ev.clientX, y: ev.clientY, rot: H.rot, el: H.elev, moved: false, dir: ev.target.closest('[data-dir]')?.dataset.dir }; ev.preventDefault(); });
  window.addEventListener('pointermove', ev => { if (!gdrag) return; const dx = ev.clientX - gdrag.x, dy = ev.clientY - gdrag.y; if (Math.abs(dx) + Math.abs(dy) > 3) gdrag.moved = true; if (!gdrag.moved) return; H.rot = ((gdrag.rot + dx * 1.2 + 180) % 360 + 360) % 360 - 180; H.elev = Math.max(-90, Math.min(90, gdrag.el + dy * 1.2)); H.redraw(); });
  window.addEventListener('pointerup', () => { if (!gdrag) return; const g_ = gdrag; gdrag = null; if (!g_.moved && g_.dir) { const D = GZ_DIRS.find(x => x.n === g_.dir); animateView(D.el === 0 ? D.yaw : H.rot, D.el); } });
  $('#hw-gizmo-home').addEventListener('click', () => animateView(0, ISO_E));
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
  bindZoom();
  $$('#hw-viewtabs button').forEach(b => b.addEventListener('click', () => { H.view = b.dataset.v; H.z = { k: 1, cx: null, cy: null }; renderHW(); }));
  $('#hw-t').addEventListener('input', e => { H.t = +e.target.value; renderHW(); });
  $('#hw-rot').addEventListener('input', e => { H.rot = +e.target.value; H.redraw(); });
  $('#hw-rot0').addEventListener('click', () => animateView(0, ISO_E));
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
X.hwView = (yaw, el) => { H.rot = yaw; H.elev = el; renderHW(); };
X.hwEnsure = hwEnsure;
if (location.hash === '#hardware') setTimeout(renderHW, 0);
})();
