'use strict';
/* Klinik am Seepark – Oberfläche: Seiten, Netzwerk-Labor, Simulation, Lernpfade */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const S = () => NET.state();
const KEY = 'seepark-labor-v2', KEY_BAK = 'seepark-labor-backup-v2';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* privat */ } },
};
function sv(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  kids.flat(9).forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return e;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Symbole ---------- */
const TYPE_COLOR = { router: '#0e7490', switch: '#2563eb', server: '#475569', pc: '#059669', printer: '#9333ea', firewall: '#be123c' };
function iconInner(type) {
  const c = '#fff';
  switch (type) {
    case 'router': return `<circle r="15" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M-8 0h16M0-8v16" stroke="${c}" stroke-width="2.2"/><path d="M5-4l4 4-4 4M-5-4l-4 4 4 4M-4-5l4-4 4 4M-4 5l4 4 4-4" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    case 'switch': return `<rect x="-19" y="-11" width="38" height="22" rx="3" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M-11-3h20M5-7l4 4-4 4M11 4h-20M-5 0l-4 4 4 4" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'server': return `<rect x="-12" y="-18" width="24" height="36" rx="3" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M-7-10h14M-7-4h14M-7 2h14" stroke="${c}" stroke-width="2"/><circle cx="0" cy="11" r="2.2" fill="${c}"/>`;
    case 'pc': return `<rect x="-17" y="-15" width="34" height="23" rx="3" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M0 8v6M-8 15h16" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`;
    case 'firewall': return `<rect x="-18" y="-14" width="36" height="28" rx="2" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M-18 -4.7h36M-18 4.7h36M-6 -14v9.3M8 -14v9.3M1 -4.7v9.4M-12 -4.7v9.4M13 -4.7v9.4M-6 4.7v9.3M8 4.7v9.3" stroke="${c}" stroke-width="2"/>`;
    case 'printer': return `<rect x="-10" y="-17" width="20" height="10" fill="none" stroke="${c}" stroke-width="2.2"/><rect x="-17" y="-7" width="34" height="15" rx="3" fill="none" stroke="${c}" stroke-width="2.5"/><rect x="-10" y="4" width="20" height="12" fill="${TYPE_COLOR.printer}" stroke="${c}" stroke-width="2.2"/><path d="M-6 9h12M-6 13h8" stroke="${c}" stroke-width="1.6"/>`;
  }
  return '';
}
const iconSvg = (type, size = 34) => `<svg viewBox="-30 -30 60 60" width="${size}" height="${size}" aria-hidden="true"><rect x="-28" y="-28" width="56" height="56" rx="14" fill="${TYPE_COLOR[type]}"/>${iconInner(type)}</svg>`;
const ABBR = { Kerberos: 'KRB', Druck: 'RAW', Angriff: 'ATK', Exfil: 'EXF', Syslog: 'LOG' };
const PORTNAMES = { 53: 'DNS', 67: 'DHCP-Server', 68: 'DHCP-Client', 80: 'HTTP', 88: 'Kerberos', 389: 'LDAP', 443: 'HTTPS', 445: 'SMB', 3389: 'RDP', 9100: 'RAW-Druck' };
const chip = e => el('span', { class: 'chip', style: `background:${e.color}` }, e.proto);

/* ---------- Zustand der Oberfläche ---------- */
const ui = { tool: 'select', sel: null, selLink: null, pending: null, view: { x: 0, y: 0, k: 1 }, tab: 'config', consoles: {}, hist: {}, issues: [], fitted: false, lesson: null };
const A = { gen: 0, list: [], pos: 0, cur: -1, playing: true, busy: false, stepOnce: false, speed: 1, anim: true, showArp: true };
const G = { park: $('#park'), svg: $('#canvas'), world: $('#world'), zones: $('#zones'), links: $('#links'), devs: $('#devs'), pkts: $('#pkts') };

let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => store.set(KEY, NET.serialize()), 150); }
function changed(inspector = true) { save(); render(); if (inspector) renderInspector(); }

function toast(msg, err) {
  const t = el('div', { class: 'toast' + (err ? ' err' : '') }, msg);
  $('#toasts').append(t);
  setTimeout(() => t.remove(), err ? 5200 : 3200);
}
function hint(t) { $('#hint').textContent = t || ''; }

/* ---------- Seiten ---------- */
const PAGES = ['start', 'labor', 'lernpfade', 'fehlersuche', 'wochenaufgabe', 'hardware', 'sicherheit', 'server', 'hilfe'];
function route() {
  const p = (location.hash || '#start').slice(1);
  const page = PAGES.includes(p) ? p : 'start';
  $$('.page').forEach(s => { s.hidden = s.id !== 'page-' + page; });
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.page === page));
  if (page === 'labor') { render(); window.SEEPARK_layout?.(); requestAnimationFrame(() => { if (!ui.fitted) { fit(); ui.fitted = true; } render(); }); }
  if (page === 'start') renderStatus();
  if (page === 'server') renderServers();
  if (page === 'wochenaufgabe') renderWeek();
  if (page === 'fehlersuche') renderTickets();
  if (page === 'hardware') setTimeout(() => window.SEEPARK.renderHW?.(), 0);
  if (page === 'sicherheit') setTimeout(() => window.SEEPARK.renderSec?.(), 0);
}
window.addEventListener('hashchange', route);

/* ---------- Zeichenfläche ---------- */
function applyView() { G.world.setAttribute('transform', `translate(${ui.view.x},${ui.view.y}) scale(${ui.view.k})`); }
function render() {
  ui.issues = NET.check();
  G.zones.innerHTML = '';
  for (const z of S().zones) {
    if (!z.id) z.id = NET.uid('z');
    const sel = ui.selZone === z.id;
    const g = sv('g', { class: 'zone' + (sel ? ' sel' : ''), 'data-zid': z.id }, G.zones);
    sv('rect', { class: 'zone-box', x: z.x, y: z.y, width: z.w, height: z.h, rx: 18, fill: z.color, 'fill-opacity': 0.06, stroke: z.color, 'stroke-opacity': sel ? 1 : 0.5 }, g);
    sv('rect', { class: 'zone-hit', x: z.x, y: z.y, width: z.w, height: z.h, rx: 18 }, g);
    const t = sv('text', { class: 'zone-lbl', x: z.x + 14, y: z.y + 22, fill: z.color }, g); t.textContent = z.label || '(ohne Beschriftung)';
    if (sel) sv('rect', { class: 'zone-rs', x: z.x + z.w - 9, y: z.y + z.h - 9, width: 18, height: 18, rx: 4, fill: z.color }, g);
  }
  if (drag?.type === 'zoneNew' && drag.w) sv('rect', { class: 'zone-new', x: drag.x, y: drag.y, width: drag.w, height: drag.h, rx: 18 }, G.zones);
  G.links.innerHTML = ''; ui.linkEl = {};
  for (const l of S().links) {
    const a = NET.byId(l.a), b = NET.byId(l.b);
    if (!a || !b) continue;
    const g = sv('g', { class: 'link' + (ui.selLink === l.id ? ' sel' : ''), 'data-id': l.id }, G.links);
    ui.linkEl[l.a + '|' + l.b] = ui.linkEl[l.b + '|' + l.a] = g;
    sv('line', { class: 'wire', x1: a.x, y1: a.y, x2: b.x, y2: b.y }, g);
    sv('line', { class: 'hit', x1: a.x, y1: a.y, x2: b.x, y2: b.y }, g);
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const showPorts = ui.selLink === l.id || ui.sel === l.a || ui.sel === l.b;
    const lab = (d, idx, s) => {
      if (!showPorts || (d.type !== 'router' && d.type !== 'switch')) return;
      const off = Math.min(78, len / 2 - 8);
      sv('text', { class: 'port', x: d.x + ux * s * off - uy * 9, y: d.y + uy * s * off + ux * 9 + 3 }, g).textContent = d.ifaces[idx].name;
    };
    lab(a, l.ap, 1); lab(b, l.bp, -1);
  }
  const lvl = {};
  ui.issues.forEach(i => { if (i.dev && lvl[i.dev] !== 'err') lvl[i.dev] = i.level; });
  G.devs.innerHTML = '';
  for (const d of S().devices) {
    const g = sv('g', { class: `dev${ui.sel === d.id ? ' sel' : ''}${ui.pending === d.id ? ' pending' : ''}${NET.isUp(d) ? '' : ' off'}`, 'data-id': d.id, transform: `translate(${d.x},${d.y})` }, G.devs);
    let sub = [];
    if (NET.isHost(d)) sub.push(d.ifaces[0].ip ? `${d.ifaces[0].ip}${d.dhcp ? ' (DHCP)' : ''}` : (d.dhcp ? 'DHCP – keine Adresse' : 'keine IP'));
    if (d.type === 'router') sub = d.ifaces.filter(f => f.ip).map(f => `${f.name} ${f.ip}`);
    if (d.type === 'firewall') sub = d.ifaces.map((f, i) => f.ip ? `${NET.fwIfName(d, i)} ${f.ip}` : null).filter(Boolean);
    if (!NET.isUp(d)) sub = [`⏻ ${d.hw?.state === 'fehler' ? 'Startfehler' : d.hw?.state === 'nostrom' ? 'kein Strom' : 'aus'}`, ...sub.slice(0, 1)];
    const badge = lvl[d.id] ? `<circle class="badge" cx="25" cy="-25" r="7" fill="${lvl[d.id] === 'err' ? '#dc2626' : '#d97706'}"/><text x="25" y="-21.5" text-anchor="middle" style="font:700 10px system-ui;fill:#fff">!</text>` : '';
    const sec = d.sec || {};
    if (sec.isolated) sub = ['⛔ isoliert', ...sub.slice(0, 1)];
    if (sec.dos) sub = ['⚠ überlastet', ...sub];
    const tileCol = d.role === 'attacker' ? '#b91c1c' : d.siem ? '#a16207' : TYPE_COLOR[d.type];
    const hazard = sec.infected ? `<circle cx="25" cy="25" r="9" fill="#dc2626" class="badge"/><text x="25" y="29" text-anchor="middle" style="font:700 11px system-ui;fill:#fff">☣</text>` : '';
    const role = d.role === 'attacker' ? `<text class="sub" y="-40" style="fill:#dc2626;font-weight:700">ANGREIFER</text>` : d.siem ? `<text class="sub" y="-40" style="fill:#a16207;font-weight:700">SIEM</text>` : '';
    const user = d.loggedIn ? `<circle cx="-25" cy="-25" r="7" fill="#16a34a" class="badge"/><path d="M-28.5-21.5a3.5 3.5 0 0 1 7 0M-25-25.5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0" stroke="#fff" stroke-width="1.4" fill="none"/>` : '';
    g.innerHTML = `<rect class="ring" x="-35" y="-35" width="70" height="70" rx="18"/>${sec.isolated ? '<rect x="-38" y="-38" width="76" height="76" rx="20" fill="none" stroke="#dc2626" stroke-width="3" stroke-dasharray="6 5"/>' : ''}<rect class="tile" x="-28" y="-28" width="56" height="56" rx="14" fill="${tileCol}"/>${iconInner(d.type)}`
      + `<text class="lbl" y="46">${esc(d.name)}</text>${sub.map((s, i) => `<text class="sub" y="${60 + i * 13}">${esc(s)}</text>`).join('')}${badge}${user}${hazard}${role}`;
    g.append(sv('title')); g.lastChild.textContent = `${d.name} (${NET.TYPES[d.type].label})`;
  }
  drawPark();
  applyView();
}
function toWorld(cx, cy) { const r = G.svg.getBoundingClientRect(); return { x: (cx - r.left - ui.view.x) / ui.view.k, y: (cy - r.top - ui.view.y) / ui.view.k }; }
function fit() {
  const r = G.svg.getBoundingClientRect(), ds = S().devices;
  if (!ds.length || !r.width) { ui.view = { x: 40, y: 40, k: 1 }; applyView(); return; }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  ds.forEach(d => { x0 = Math.min(x0, d.x); y0 = Math.min(y0, d.y); x1 = Math.max(x1, d.x); y1 = Math.max(y1, d.y); });
  S().zones.forEach(z => { x0 = Math.min(x0, z.x); y0 = Math.min(y0, z.y); x1 = Math.max(x1, z.x + z.w); y1 = Math.max(y1, z.y + z.h); });
  x0 -= 70; y0 -= 60; x1 += 70; y1 += 90;
  const k = Math.max(0.3, Math.min(1.25, r.width / (x1 - x0), r.height / (y1 - y0)));
  ui.view = { k, x: r.width / 2 - ((x0 + x1) / 2) * k, y: r.height / 2 - ((y0 + y1) / 2) * k };
  applyView();
}
function zoomAt(cx, cy, f) {
  const r = G.svg.getBoundingClientRect(), v = ui.view;
  const k = Math.max(0.25, Math.min(2.5, v.k * f));
  const px = cx - r.left, py = cy - r.top;
  v.x = px - (px - v.x) * (k / v.k); v.y = py - (py - v.y) * (k / v.k); v.k = k;
  applyView();
}

/* ---------- Werkzeuge und Maus ---------- */
const TOOL_HINT = { select: '', cable: 'Kabel: erstes Gerät anklicken', packet: 'Paket senden: Absender anklicken', delete: 'Löschen: Gerät, Kabel oder Bereich anklicken', zone: 'Bereich: auf freier Fläche ein Rechteck aufziehen' };
const ZONE_COLORS = ['#0e7490', '#7c3aed', '#ea580c', '#16a34a', '#dc2626', '#2563eb', '#64748b'];
function setTool(t) {
  if (ui.tool === 'packet' && t !== 'packet' && typeof stopSim === 'function') stopSim();
  ui.tool = t; ui.pending = null; hidePktMenu();
  $$('#tools button').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
  const w = $('#canvas-wrap'); w.className = 'canvas-wrap tool-' + t;
  hint(TOOL_HINT[t]); render();
}
function addDevice(type, x, y) {
  const d = NET.makeDevice(type, x, y);
  ui.sel = d.id; ui.selLink = null; ui.tab = 'config';
  changed();
  toast(`${NET.TYPES[type].label} ${d.name} hinzugefügt`);
}
let drag = null;
const capture = e => { try { G.svg.setPointerCapture(e.pointerId); } catch { /* kein echter Zeiger */ } };
function bindCanvas() {
  let lastDown = null;
  G.svg.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    hidePktMenu();
    const devEl = e.target.closest('.dev'), linkEl = e.target.closest('.link');
    lastDown = { id: devEl ? devEl.dataset.id : null, t: Date.now() };
    const zEl = e.target.closest('.zone-hit, .zone-lbl, .zone-rs');
    const p = toWorld(e.clientX, e.clientY);
    if (devEl) { onDevice(NET.byId(devEl.dataset.id), e, p); return; }
    if (linkEl) { onLink(linkEl.dataset.id); return; }
    if (zEl && ui.tool !== 'zone') { onZone(zEl.closest('.zone').dataset.zid, e, p, zEl.classList.contains('zone-rs')); return; }
    if (ui.pending) { ui.pending = null; hint(TOOL_HINT[ui.tool]); }
    if (ui.sel || ui.selLink || ui.selZone) { ui.sel = null; ui.selLink = null; ui.selZone = null; renderInspector(); }
    if (ui.tool === 'zone') {
      const x = Math.round(p.x / 10) * 10, y = Math.round(p.y / 10) * 10;
      drag = { type: 'zoneNew', x0: x, y0: y, x, y, w: 0, h: 0 };
      capture(e); return;
    }
    render();
    drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: ui.view.x, vy: ui.view.y };
    capture(e);
  });
  G.svg.addEventListener('pointermove', e => {
    if (!drag) return;
    if (drag.type === 'pan') { ui.view.x = drag.vx + e.clientX - drag.sx; ui.view.y = drag.vy + e.clientY - drag.sy; applyView(); return; }
    const p = toWorld(e.clientX, e.clientY);
    const sn = v => Math.round(v / 10) * 10;
    if (drag.type === 'zoneNew') { const x1 = sn(p.x), y1 = sn(p.y); Object.assign(drag, { x: Math.min(drag.x0, x1), y: Math.min(drag.y0, y1), w: Math.abs(x1 - drag.x0), h: Math.abs(y1 - drag.y0) }); render(); return; }
    if (drag.type === 'zoneMove' || drag.type === 'zoneResize') {
      const z = S().zones.find(q => q.id === drag.id); if (!z) return;
      if (drag.type === 'zoneMove') { const nx = sn(p.x - drag.dx), ny = sn(p.y - drag.dy); if (nx !== z.x || ny !== z.y) { z.x = nx; z.y = ny; drag.moved = true; render(); } }
      else { const nw = Math.max(120, sn(p.x - z.x)), nh = Math.max(80, sn(p.y - z.y)); if (nw !== z.w || nh !== z.h) { z.w = nw; z.h = nh; drag.moved = true; render(); } }
      return;
    }
    const d = NET.byId(drag.id); if (!d) return;
    const nx = Math.round((p.x - drag.dx) / 10) * 10, ny = Math.round((p.y - drag.dy) / 10) * 10;
    if (nx !== d.x || ny !== d.y) { d.x = nx; d.y = ny; drag.moved = true; render(); }
  });
  const end = () => {
    if (drag?.type === 'zoneNew') {
      const dz = drag; drag = null;
      if (dz.w >= 60 && dz.h >= 40) {
        const used = S().zones.map(z => z.color);
        const z = { id: NET.uid('z'), x: dz.x, y: dz.y, w: dz.w, h: dz.h, label: 'Neuer Bereich', color: ZONE_COLORS.find(c => !used.includes(c)) || ZONE_COLORS[S().zones.length % ZONE_COLORS.length] };
        S().zones.push(z); ui.selZone = z.id; ui.sel = null; ui.selLink = null;
        changed(); setTimeout(() => { const i = $('#zone-label'); if (i) { i.focus(); i.select(); } }, 0);
        toast('Bereich angelegt – rechts beschriften');
      } else { render(); if (dz.w || dz.h) toast('Zum Anlegen ein größeres Rechteck aufziehen.', true); }
      return;
    }
    if (drag?.moved) save(); drag = null;
  };
  G.svg.addEventListener('pointerup', end);
  G.svg.addEventListener('pointercancel', end);
  G.svg.addEventListener('dblclick', e => {
    // Beim ersten Klick wird das Gerät neu gezeichnet; der Doppelklick landet dann auf dem SVG.
    // Deshalb das Gerät aus dem letzten pointerdown nehmen.
    const devEl = e.target.closest('.dev');
    const id = devEl ? devEl.dataset.id : (lastDown && Date.now() - lastDown.t < 700 ? lastDown.id : null);
    if (!id) return;
    const d = NET.byId(id);
    if (d && d.type === 'server' && window.SEEPARK.openServer) window.SEEPARK.openServer(d);
    if (d && d.type === 'firewall' && window.SEEPARK.openFirewall) window.SEEPARK.openFirewall(d);
  });
  G.svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  const wrap = $('#canvas-wrap');
  wrap.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  wrap.addEventListener('drop', e => {
    e.preventDefault();
    const t = e.dataTransfer.getData('text/plain');
    if (!t.startsWith('dev:')) return;
    const p = toWorld(e.clientX, e.clientY);
    addDevice(t.slice(4), Math.round(p.x / 10) * 10, Math.round(p.y / 10) * 10);
  });
  $('#zoom-in').onclick = () => { const r = G.svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.2); };
  $('#zoom-out').onclick = () => { const r = G.svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.2); };
}
function onDevice(d, e, p) {
  switch (ui.tool) {
    case 'select':
      ui.sel = d.id; ui.selLink = null; ui.selZone = null;
      drag = { type: 'dev', id: d.id, dx: p.x - d.x, dy: p.y - d.y, moved: false };
      capture(e);
      render(); renderInspector();
      break;
    case 'cable':
      if (!ui.pending) { ui.pending = d.id; hint(`Kabel von ${d.name}: jetzt das zweite Gerät anklicken`); render(); break; }
      {
        const a = NET.byId(ui.pending); ui.pending = null;
        const r = NET.connect(a, d);
        if (typeof r === 'string') toast(r, true);
        else { toast(`Verbunden: ${a.name} (${a.ifaces[r.ap].name}) ↔ ${d.name} (${d.ifaces[r.bp].name})`); changed(); }
        hint(TOOL_HINT.cable); render();
      }
      break;
    case 'packet':
      if (!ui.pending) {
        if (d.type === 'switch') { toast('Ein Switch arbeitet auf Schicht 2 und hat hier keine IP-Adresse. Er kann selbst keine Pakete senden.', true); break; }
        ui.pending = d.id; hint(`Absender ${d.name}: jetzt das Ziel anklicken`); render(); break;
      }
      if (ui.pending === d.id) { toast('Bitte ein anderes Gerät als Ziel wählen.', true); break; }
      { const src = NET.byId(ui.pending); ui.pending = null; hint(TOOL_HINT.packet); render(); showPktMenu(src, d); }
      break;
    case 'delete':
      NET.removeDevice(d.id);
      if (ui.sel === d.id) ui.sel = null;
      changed(); toast(`${d.name} gelöscht`);
      break;
  }
}
function onZone(id, e, p, resize) {
  const z = S().zones.find(q => q.id === id); if (!z) return;
  if (ui.tool === 'delete') { S().zones = S().zones.filter(q => q !== z); if (ui.selZone === id) ui.selZone = null; changed(); toast(`Bereich „${z.label}“ gelöscht`); return; }
  if (ui.tool !== 'select') return;
  ui.selZone = id; ui.sel = null; ui.selLink = null;
  drag = resize ? { type: 'zoneResize', id } : { type: 'zoneMove', id, dx: p.x - z.x, dy: p.y - z.y };
  capture(e);
  render(); renderInspector();
}
function zoneInspector(box, z) {
  const st = { label: z.label };
  const inp = el('input', { type: 'text', id: 'zone-label', value: z.label, spellcheck: 'false' });
  inp.addEventListener('input', () => { z.label = inp.value; render(); save(); });
  box.append(el('div', { class: 'ins-head' }, el('span', { class: 'zone-swatch big', style: `background:${z.color}` }), el('div', {}, el('b', {}, 'Bereich'), el('span', {}, 'Rahmen für Abteilung, Gebäude oder Netz'))),
    el('label', { class: 'fld' }, el('span', {}, 'Beschriftung'), inp, el('small', { class: 'muted tiny' }, 'z. B. „Haus C · Radiologie · 192.168.30.0/24“')),
    el('div', { class: 'fld' }, el('span', {}, 'Farbe'), el('div', { class: 'swatches' }, ZONE_COLORS.map(c => el('button', { class: 'zone-swatch' + (z.color === c ? ' on' : ''), style: `background:${c}`, title: c, onclick: () => { z.color = c; changed(); } })))),
    el('p', { class: 'small muted' }, `Größe ${z.w} × ${z.h}. Verschieben: Rahmen oder Beschriftung ziehen. Größe ändern: Griff unten rechts ziehen.`),
    el('div', { class: 'row' },
      el('button', { onclick: () => { const inside = S().devices.filter(d => d.x >= z.x && d.x <= z.x + z.w && d.y >= z.y && d.y <= z.y + z.h); toast(inside.length ? `${inside.length} Gerät(e) im Bereich: ${inside.map(d => d.name).join(', ')}` : 'Keine Geräte im Bereich.'); } }, 'Geräte darin anzeigen'),
      el('button', { class: 'danger', onclick: () => { S().zones = S().zones.filter(q => q !== z); ui.selZone = null; changed(); } }, 'Bereich löschen')));
}
function onLink(id) {
  if (ui.tool === 'delete') { NET.removeLink(id); if (ui.selLink === id) ui.selLink = null; changed(); toast('Kabel entfernt'); return; }
  ui.selLink = id; ui.sel = null; ui.selZone = null; render(); renderInspector();
}

/* ---------- Paket-Menü ---------- */
function hidePktMenu() { $('#pkt-menu').hidden = true; }
function showPktMenu(src, dst) {
  const m = $('#pkt-menu'); m.innerHTML = '';
  if (dst.type === 'switch') { toast('Switches haben im Labor keine IP-Adresse. Wähle ein anderes Ziel.', true); return; }
  let dIP = NET.firstIP(dst); const items = [];
  if (NET.isL3(dst)) { const sN = NET.ip2n(NET.firstIP(src) || ''); const f = dst.ifaces.find(x => NET.ip2n(x.ip) !== null && sN !== null && NET.sameNet(NET.ip2n(x.ip), sN, x.prefix)); if (f) dIP = f.ip; else if (dst.type === 'firewall' && dst.ifaces[1].ip) dIP = dst.ifaces[1].ip; }
  if (dIP) items.push(['Ping (ICMP)', `ping ${dIP}`]);
  if (dst.type === 'firewall' && NET.isHost(src) && dIP) items.push(['Weboberfläche der Firewall im Browser öffnen', `start http://${dIP}`]);
  if (!NET.isL3(src)) {
    if (dIP && dst.type !== 'router') items.push(['Ping über den Namen (DNS + ICMP)', `ping ${dst.name}`]);
    if (dst.type !== 'router') items.push([`DNS-Abfrage nach „${dst.name}“`, `nslookup ${dst.name}`]);
    if (dIP) items.push(['Weg verfolgen (tracert)', `tracert ${dIP}`]);
    const sv_ = dst.services;
    if (sv_?.web?.on) items.push(['Webseite im Browser öffnen (HTTP)', `start http://${dst.name}`]);
    if (sv_) sv_.file.shares.forEach(s => items.push([`Freigabe „${s.name}“ als S: verbinden`, `net use S: \\\\${dst.name}\\${s.name}`]));
    if (sv_?.adds?.promoted && src.domain === sv_.adds.domain) sv_.adds.dir.users.filter(u => !u.builtin).slice(0, 4).forEach(u => items.push([`An der Domäne anmelden als ${u.sam}`, `login ${u.sam}`]));
    if (sv_?.print?.on) sv_.print.printers.filter(p => p.shared).forEach(p => items.push([`Drucken auf ${p.share}`, `print \\\\${dst.name}\\${p.share}`]));
    if (dst.type === 'printer') S().devices.forEach(s => { if (s.services?.print?.on) s.services.print.printers.forEach(p => { if (p.ip === dIP && p.shared) items.push([`Drucken über ${s.name} (Druckserver)`, `print \\\\${s.name}\\${p.share}`]); }); });
  }
  if (!items.length) { toast(`${dst.name} hat keine IP-Adresse. Es kann nichts gesendet werden.`, true); return; }
  m.append(el('b', {}, `${src.name} → ${dst.name}`));
  items.forEach(([label, cmd]) => m.append(el('button', { onclick: () => { hidePktMenu(); runOnDevice(src, cmd); } }, label)));
  m.append(el('button', { class: 'cancel', onclick: () => { hidePktMenu(); hint(TOOL_HINT[ui.tool]); } }, '✕ Abbrechen'));
  const wr = $('#canvas-wrap').getBoundingClientRect();
  m.hidden = false;
  const x = dst.x * ui.view.k + ui.view.x + 40, y = dst.y * ui.view.k + ui.view.y - 20;
  m.style.left = Math.max(8, Math.min(x, wr.width - m.offsetWidth - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(y, wr.height - m.offsetHeight - 8)) + 'px';
}

/* ---------- Befehle und Konsole ---------- */
const promptOf = d => d.type === 'router' || d.type === 'switch' || d.type === 'firewall' ? `${d.name}#` : `C:\\Users\\${d.loggedIn || 'Administrator'}>`;
function conPush(id, ...entries) {
  const arr = ui.consoles[id] = ui.consoles[id] || [];
  entries.forEach(x => arr.push(typeof x === 'string' ? { text: x } : x));
  if (arr.length > 500) arr.splice(0, arr.length - 500);
  if (ui.sel === id && ui.tab === 'console') refreshConsole();
}
function refreshConsole() {
  const out = $('#con-out'); if (!out) return;
  out.innerHTML = '';
  (ui.consoles[ui.sel] || []).forEach(x => out.append(el('div', { class: x.cmd ? 'cmd' : '' }, x.text)));
  out.scrollTop = out.scrollHeight;
  
}
function runOnDevice(dev, line, onDone) {
  const sim = new NET.Sim({ showArp: A.showArp });
  conPush(dev.id, { cmd: true, text: `${promptOf(dev)} ${line}` });
  NET.runCommand(sim, dev, line);
  if (sim.clear) { ui.consoles[dev.id] = []; refreshConsole(); return sim; }
  if (sim.web && !onDone) { const w = sim.web; openBrowser(dev, w.url, true); onDone = () => browserShow(dev, w); }
  if (!sim.ev.length) { conPush(dev.id, ...sim.out); save(); render(); onDone && onDone(sim); return sim; }
  A.list.push({ kind: 'group', title: `${dev.name}> ${line}` });
  sim.ev.forEach(e => A.list.push(e));
  A.list.push({ kind: 'done', dev: dev.id, lines: sim.out, cb: onDone ? () => onDone(sim) : null });
  renderEvents(); pump();
  return sim;
}
function finish(e) {
  if (e.lines.length) conPush(e.dev, ...e.lines, '');
  if (e.cb) { try { e.cb(); } catch (err) { console.error(err); } }
  save(); render();
  if (ui.sel && ui.tab !== 'console') renderInspector();
  if (ui.lesson?.after) ui.lesson.after();
  window.SEEPARK.refreshServerWindow?.();
  window.SEEPARK.refreshFirewall?.();
  if (!$('#page-wochenaufgabe').hidden) renderWeek();
}

/* ---------- Browser auf dem Client (eigener Reiter) ---------- */
const BR = {};
const brState = dev => BR[dev.id] || (BR[dev.id] = { hist: [], pos: -1, view: { type: 'empty', url: '' } });
function brUI(d, big) {
  const st = brState(d);
  const addr = el('input', { type: 'text', class: 'br-addr', 'data-braddr': d.id, spellcheck: 'false', autocomplete: 'off', placeholder: 'http://intranet', value: st.view.url || '' });
  const go = () => { let url = addr.value.trim(); if (!url) return; if (!/^https?:\/\//i.test(url)) url = 'http://' + url; navigate(d, url, true); };
  addr.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  const nav = dir => { const p = st.pos + dir; if (p < 0 || p >= st.hist.length) return; st.pos = p; navigate(d, st.hist[p], false); };
  const box = el('div', { class: 'br-tab' + (big ? ' big' : '') },
    el('div', { class: 'br-bar' },
      el('button', { title: 'Zurück', 'data-brback': d.id, onclick: () => nav(-1) }, '←'),
      el('button', { title: 'Vor', 'data-brfwd': d.id, onclick: () => nav(1) }, '→'),
      el('button', { title: 'Neu laden', onclick: () => st.hist[st.pos] && navigate(d, st.hist[st.pos], false) }, '⟳'),
      addr, el('button', { class: 'primary', onclick: go }, 'Öffnen'),
      big ? null : el('button', { title: 'Browser in einem eigenen, großen Fenster öffnen', onclick: () => openBrowserWindow(d) }, '⧉ Fenster')),
    el('div', { class: 'br-page', 'data-brpage': d.id }));
  return { box, addr, go };
}
function brTab(b, d) {
  const ui_ = brUI(d, false);
  b.append(ui_.box, el('div', { class: 'quickcmds' }, ['http://intranet', 'http://INTRA01', 'http://DC01'].map(u => el('button', { onclick: () => { ui_.addr.value = u; ui_.go(); } }, u))));
  brPaint(d);
  if (!brState(d).view.url) setTimeout(() => ui_.addr.focus(), 0);
}
function brPaint(dev) {
  const st = brState(dev), v = st.view;
  $$(`[data-braddr="${dev.id}"]`).forEach(a => { if (v.url && document.activeElement !== a) a.value = v.url; });
  $$(`[data-brback="${dev.id}"]`).forEach(x => { x.disabled = st.pos <= 0; });
  $$(`[data-brfwd="${dev.id}"]`).forEach(x => { x.disabled = st.pos >= st.hist.length - 1; });
  $$(`[data-brpage="${dev.id}"]`).forEach(p => paintPage(p, v));
}
function paintPage(p, v) {
  p.innerHTML = '';
  if (v.type === 'empty') { p.append(el('div', { class: 'br-empty' }, el('p', {}, 'Gib eine Adresse ein, z. B. ', el('code', {}, 'http://intranet'), '.'), el('p', { class: 'muted small' }, 'Die Seite wird über das simulierte Netz geladen: DNS-Anfrage, TCP-Verbindung, HTTP. Im Plan und unten in der Simulation siehst du jedes Paket.'))); return; }
  if (v.type === 'loading') { p.append(el('div', { class: 'br-loading' }, el('span', { class: 'spin' }), el('p', {}, `Verbinde mit ${v.url.replace(/^https?:\/\//, '')} …`), el('p', { class: 'muted small' }, 'Die Pakete laufen gerade durchs Netz – schau auf den Plan.'))); return; }
  const w = v.w;
  if (w.ok && w.fwgui) {
    const st = { u: 'admin', p: '' };
    const u = el('input', { type: 'text', value: 'admin' }), pw = el('input', { type: 'password', placeholder: 'Kennwort' });
    p.append(el('div', { class: 'fw-login' }, el('div', { class: 'fw-login-box' },
      el('div', { class: 'fw-logo' }, '▦'), el('h3', {}, w.server), el('p', { class: 'small muted' }, 'Anmeldung an der Firewall-Weboberfläche'),
      el('label', {}, 'Benutzername', u), el('label', {}, 'Kennwort', pw),
      el('button', { class: 'primary', onclick: () => { const fw = NET.byId(w.fwId); if (fw) window.SEEPARK.openFirewall(fw); } }, 'Anmelden'),
      el('p', { class: 'tiny muted' }, 'Simulation: Das Kennwort wird nicht geprüft. Im echten Betrieb gilt: Das Standardkennwort sofort ändern und die Weboberfläche nur aus dem LAN erreichbar machen.'))));
    return;
  }
  if (w.ok) {
    const page = el('div', { class: 'site' }), main = el('main');
    page.append(el('header', {}, el('b', {}, w.title)));
    String(w.body || '').split(/\n\s*\n/).forEach(block => {
      const ls = block.split('\n').filter(x => x.trim()); if (!ls.length) return;
      if (ls[0].startsWith('## ')) { main.append(el('h3', {}, ls[0].slice(3))); ls.shift(); }
      if (ls.length) main.append(el('p', {}, ls.map((l, i) => [i ? el('br') : null, l])));
    });
    if (!String(w.body || '').trim()) main.append(el('p', {}, 'Diese Seite ist noch leer. Der Inhalt wird im IIS-Manager des Webservers festgelegt.'));
    page.append(main, el('footer', {}, `Ausgeliefert von ${w.server} (${w.ip}) · HTTP 200 OK`));
    p.append(page); return;
  }
  const E = {
    dns: ['Diese Website ist nicht erreichbar', `Die IP-Adresse von „${w.host}“ konnte nicht gefunden werden.`, 'DNS_PROBE_FINISHED_NXDOMAIN', ['Stimmt die Schreibweise?', 'Ist der richtige DNS-Server eingetragen? (ipconfig /all)', 'Gibt es im DNS-Manager einen Host-Eintrag für diesen Namen? (nslookup ' + w.host + ')']],
    refused: ['Diese Website ist nicht erreichbar', `${w.host} hat die Verbindung abgelehnt.`, 'ERR_CONNECTION_REFUSED', ['Der Rechner ist erreichbar, aber auf Port 80 läuft kein Webserver.', 'Ist auf dem Server die Rolle „Webserver (IIS)“ installiert?']],
    timeout: ['Diese Website ist nicht erreichbar', `${w.host} hat zu lange gebraucht, um zu antworten.`, 'ERR_CONNECTION_TIMED_OUT', ['Erreichst du den Server mit ping?', 'Stimmen Gateway und Kabel?', 'Schau in der Simulation unten, an welchem Gerät das Paket hängen bleibt.']],
    noip: ['Keine Internetverbindung', 'Dieser Computer hat keine IP-Adresse.', 'ERR_INTERNET_DISCONNECTED', ['ipconfig /renew oder feste Adresse eintragen.']],
    '404': ['404 – Seite nicht gefunden', `Der Webserver ${w.server || ''} antwortet, kennt diese Seite aber nicht.`, 'HTTP 404', ['Probiere die Startseite: http://' + w.host]],
    empty: ['Keine Adresse', 'Bitte eine Adresse eingeben.', '', []],
  }[w.reason] || ['Fehler', 'Die Seite konnte nicht geladen werden.', '', []];
  p.append(el('div', { class: 'br-error' }, el('div', { class: 'br-err-ico' }, '☹'), el('h3', {}, E[0]), el('p', {}, E[1]), E[3].length ? el('ul', {}, E[3].map(x => el('li', {}, x))) : null, E[2] ? el('code', {}, E[2]) : null));
}
/* Browser als eigenes Fenster */
function openBrowserWindow(d) {
  $('#br-overlay')?.remove(); $('#br-mini')?.remove(); ui.brWin = d.id;
  const ui_ = brUI(d, true);
  const ov = el('div', { id: 'br-overlay', class: 'srv-overlay br-overlay', onclick: e => { if (e.target === ov) minimizeBrowserWindow(d); } },
    el('div', { class: 'srv-win br-win' },
      el('header', { class: 'srv-title' }, el('span', { class: 'br-dots' }, el('i'), el('i'), el('i')), el('b', {}, `Browser – ${d.name}`), el('span', { class: 'muted small' }, NET.firstIP(d) || 'keine IP-Adresse'),
        el('span', { style: 'flex:1' }),
        el('button', { title: 'Fenster verkleinern, um die Pakete im Labor zu sehen', onclick: () => minimizeBrowserWindow(d) }, 'Minimieren'),
        el('button', { class: 'x', title: 'Schließen', onclick: closeBrowserWindow }, '✕')),
      el('div', { class: 'br-winbody' }, ui_.box,
        el('div', { class: 'quickcmds' }, ['http://intranet', 'http://INTRA01', 'http://DC01'].map(u => el('button', { onclick: () => { ui_.addr.value = u; ui_.go(); } }, u)),
          el('span', { class: 'muted tiny', style: 'margin-left:auto' }, 'Tipp: „Minimieren“ zeigt den Plan, dort laufen die Pakete.')))));
  document.body.append(ov);
  brPaint(d);
  setTimeout(() => ui_.addr.focus(), 0);
}
function minimizeBrowserWindow(d) {
  const ov = $('#br-overlay'); if (!ov) return;
  ov.hidden = true; $('#br-mini')?.remove();
  document.body.append(el('button', { id: 'br-mini', class: 'srv-mini br-mini primary', onclick: () => { ov.hidden = false; $('#br-mini').remove(); brPaint(d); } }, `🌐 Browser – ${d.name} öffnen`));
}
function closeBrowserWindow() { $('#br-overlay')?.remove(); $('#br-mini')?.remove(); }
function openBrowser(dev, url, loading) {
  const st = brState(dev);
  if (url && loading) st.view = { type: 'loading', url };
  if ($(`#br-overlay [data-brpage="${dev.id}"]`)) { const ov = $('#br-overlay'); if (ov.hidden) { ov.hidden = false; $('#br-mini')?.remove(); } brPaint(dev); return; }
  if (dev.type === 'server') { openBrowserWindow(dev); return; }
  if (ui.sel !== dev.id || ui.tab !== 'browser') { ui.sel = dev.id; ui.selLink = null; ui.tab = 'browser'; renderInspector(); render(); }
  else brPaint(dev);
}
function pushHist(st, url) { if (st.hist[st.pos] === url) return; st.hist = st.hist.slice(0, st.pos + 1); st.hist.push(url); st.pos = st.hist.length - 1; }
function navigate(dev, url, addHist) {
  const st = brState(dev);
  if (addHist) pushHist(st, url);
  st.view = { type: 'loading', url };
  openBrowser(dev);
  runOnDevice(dev, 'start ' + url, sim => browserShow(dev, sim.web || { ok: false, reason: 'timeout', url, host: url }));
}
function browserShow(dev, w) {
  const st = brState(dev);
  if (w.url) pushHist(st, w.url);
  st.view = { type: 'page', w, url: w.url || st.view.url };
  brPaint(dev);
}

/* ---------- Wo liegt das Paket gerade? ---------- */
function clearHot() { $$('#links .link.hot').forEach(l => { l.classList.remove('hot'); l.style.removeProperty('--hot'); }); }
function setPark(ids, color, label, fail) {
  if (!ids) clearHot(); ui.park = ids && ids.length ? { ids, color, label, fail } : null; drawPark(); }
function drawPark() {
  G.park.innerHTML = '';
  const P = ui.park; if (!P) return;
  P.ids.forEach((id, i) => {
    const d = NET.byId(id); if (!d) return;
    const g = sv('g', { class: 'park' + (P.fail ? ' fail' : ''), transform: `translate(${d.x},${d.y})`, style: `--pc:${P.color}` }, G.park);
    sv('rect', { class: 'park-glow', x: -40, y: -40, width: 80, height: 80, rx: 20 }, g);
    sv('rect', { class: 'park-ring', x: -36, y: -36, width: 72, height: 72, rx: 18 }, g);
    if (i === 0 || P.ids.length <= 4) {
      const b = sv('g', { transform: 'translate(0,-50)' }, g);
      const txt = P.label;
      const w = Math.max(70, txt.length * 6.2 + 18);
      sv('rect', { x: -w / 2, y: -10, width: w, height: 18, rx: 9, class: 'park-tag' }, b);
      sv('text', { y: 3, class: 'park-txt' }, b).textContent = txt;
    }
  });
}
/* ---------- Animation ---------- */
function pump() {
  while (!A.busy && A.pos < A.list.length) {
    const e = A.list[A.pos];
    if (e.kind === 'group' || e.kind === 'done') { A.pos++; if (e.kind === 'done') finish(e); continue; }
    if (!A.playing && !A.stepOnce) break;
    A.cur = A.pos; A.pos++; A.busy = true;
    showDetail(e);
    markEvents();
    playAnim(e, () => { A.busy = false; A.stepOnce = false; pump(); });
    return;
  }
  markEvents();
}
function playAnim(e, cb0) {
  let called = false, guard = null;
  const gen = A.gen, cb = () => { if (called) return; called = true; clearTimeout(guard); if (gen === A.gen) cb0(); };
  const safety = ms => { guard = setTimeout(() => { G.pkts.querySelectorAll('.pkt,.pulse').forEach(n => n.remove()); $$('.link.hot').forEach(l => l.classList.remove('hot')); cb(); }, ms); };
  setPark(null);
  if (!A.anim || document.hidden) { parkFor(e); setTimeout(cb, 0); return; }
  if (e.kind === 'frame') {
    try { window.dispatchEvent(new CustomEvent('seepark-traffic', { detail: { paths: e.paths, color: e.color } })); } catch { /* egal */ }
    const paths = e.paths.map(p => p.map(h => NET.byId(h.id)).filter(Boolean)).filter(p => p.length > 1);
    if (!paths.length) { setTimeout(cb, 0); return; }
    const maxHops = Math.max(1, ...paths.map(p => p.length - 1));
    const dur = maxHops * 560 / A.speed;
    const dots = paths.map(p => {
      const g = sv('g', { class: 'pkt' }, G.pkts);
      sv('circle', { r: 20, fill: e.color, opacity: 0.25, class: 'halo' }, g);
      sv('circle', { r: 11, fill: e.color, stroke: '#fff', 'stroke-width': 3 }, g);
      const lb = sv('g', { transform: 'translate(0,-25)' }, g);
      sv('rect', { x: -17, y: -8, width: 34, height: 15, rx: 7.5, fill: e.color }, lb);
      sv('text', { y: 3 }, lb).textContent = ABBR[e.proto] || e.proto;
      return { g, p, hot: null };
    });
    const heat = (dot, a, b) => {
      const ln = ui.linkEl && ui.linkEl[a.id + '|' + b.id];
      if (dot.hot === ln) return;
      if (dot.hot) { dot.hot.classList.remove('hot'); dot.hot.style.removeProperty('--hot'); }
      dot.hot = ln || null;
      if (ln) { ln.classList.add('hot'); ln.style.setProperty('--hot', e.color); }
    };
    const cool = () => dots.forEach(dt => { if (dt.hot) { dt.hot.classList.remove('hot'); dt.hot.style.removeProperty('--hot'); } });
    const arrive = () => {
      const targets = e.broadcast ? dots.map(dt => dt.p[dt.p.length - 1]) : [NET.byId(e.to) || dots[0].p[dots[0].p.length - 1]];
      targets.forEach(t => { if (!t) return; const c = sv('circle', { class: 'pulse arrive', cx: t.x, cy: t.y, r: 30, stroke: e.color }, G.pkts); setTimeout(() => c.remove(), 600 / A.speed); });
    };
    let t0 = null;
    safety(dur + 2500);
    const step = now => {
      if (t0 === null) t0 = now;
      try {
      const k = Math.max(0, Math.min(1, (now - t0) / dur)), hops = k * maxHops;
      dots.forEach(({ g, p }) => {
        const L = p.length - 1, h = Math.max(0, Math.min(hops, L)), i = Math.max(0, Math.min(Math.floor(h), L - 1)), f = h - i;
        const a = p[i], b = p[i + 1];
        g.setAttribute('transform', `translate(${a.x + (b.x - a.x) * f},${a.y + (b.y - a.y) * f})`);
        g.style.opacity = hops > L + 0.01 ? 0.35 : 1;
        heat(dots.find(dt => dt.g === g), a, b);
      });
      if (gen !== A.gen) { cool(); dots.forEach(d => d.g.remove()); return; }
      if (k < 1) requestAnimationFrame(step);
      else { cool(); arrive(); parkFor(e); setTimeout(() => { dots.forEach(d => d.g.remove()); cb(); }, 200 / A.speed); }
      } catch (err) { console.error('Animation', err); cool(); dots.forEach(d => d.g.remove()); cb(); }
    };
    requestAnimationFrame(step);
    return;
  }
  const d = NET.byId(e.at);
  if (!d) { setTimeout(cb, 0); return; }
  const c = sv('circle', { class: 'pulse', cx: d.x, cy: d.y, r: 32, stroke: e.color }, G.pkts);
  let x = null;
  if (e.kind === 'fail') x = sv('path', { d: `M${d.x - 10} ${d.y - 10}l20 20M${d.x + 10} ${d.y - 10}l-20 20`, stroke: '#dc2626', 'stroke-width': 6, 'stroke-linecap': 'round' }, G.pkts);
  const dur = (e.kind === 'fail' ? 1300 : 800) / A.speed;
  let t0 = null;
  safety(dur + 2500);
  const step = now => {
    if (t0 === null) t0 = now;
    const k = Math.max(0, Math.min(1, (now - t0) / dur));
    c.setAttribute('r', 32 + 22 * k); c.setAttribute('stroke-opacity', 1 - k);
    if (gen !== A.gen) { c.remove(); x?.remove(); return; }
    if (k < 1) requestAnimationFrame(step); else { c.remove(); x?.remove(); parkFor(e); cb(); }
  };
  requestAnimationFrame(step);
}
function parkFor(e) {
  const abbr = ABBR[e.proto] || e.proto;
  if (e.kind === 'frame') {
    const ids = e.broadcast ? [...new Set(e.paths.map(p => p[p.length - 1].id))] : [e.to || e.paths[0][e.paths[0].length - 1].id];
    setPark(ids, e.color, `${abbr} ${e.broadcast ? 'angekommen' : 'liegt hier'}`);
  } else if (e.at) setPark([e.at], e.color, e.kind === 'fail' ? '✕ hier gestoppt' : `${abbr}: ${e.title.length > 26 ? e.title.slice(0, 25) + '…' : e.title}`, e.kind === 'fail');
}
function stopSim(quiet) {
  const running = A.busy || A.pos < A.list.length;
  A.gen++;
  const rest = A.list.slice(A.pos);
  A.pos = A.list.length; A.busy = false; A.stepOnce = false; A.cur = -1;
  G.pkts.innerHTML = ''; setPark(null);
  rest.forEach(e => { if (e.kind === 'done') finish(e); });
  markEvents();
  if (running && !quiet) toast('Paketablauf abgebrochen. Ergebnisse stehen in der Konsole.');
}
function replay(e) { if (!A.busy && A.anim) { A.busy = true; playAnim(e, () => { A.busy = false; pump(); }); } }

/* ---------- Ereignisliste und Details ---------- */
function renderEvents() {
  const box = $('#events');
  if (!A.list.length) { box.innerHTML = '<p class="muted small pad">Noch keine Pakete. Wähle „Paket senden“, tippe einen Befehl in die Konsole eines Geräts oder starte einen Lernpfad.</p>'; return; }
  box.innerHTML = '';
  let n = 0;
  A.list.forEach((e, i) => {
    if (e.kind === 'done') return;
    if (e.kind === 'group') { box.append(el('div', { class: 'ev group' }, e.title)); return; }
    n++;
    const where = e.kind === 'frame' ? `${e.fromName} → ${e.toName}` : e.fromName;
    box.append(el('div', { class: 'ev', 'data-i': i, onclick: () => { showDetail(e); if (i < A.pos) replay(e); } },
      el('span', { class: 'n' }, n), el('span', {}, chip(e)), el('span', { class: 't', title: e.title }, e.title, ' ', el('small', {}, where))));
  });
  markEvents();
}
function markEvents() {
  let curRow = null;
  $$('#events .ev[data-i]').forEach(r => {
    const i = +r.dataset.i;
    r.classList.toggle('future', i >= A.pos && i !== A.cur);
    r.classList.toggle('cur', i === A.cur);
    if (i === A.cur) curRow = r;
  });
  if (curRow) curRow.scrollIntoView({ block: 'nearest' });
  const btn = $('#sim-play');
  btn.textContent = A.playing ? '⏸ Pause' : '▶ Abspielen';
  btn.classList.toggle('primary', A.playing);
}
function showDetail(e) {
  const d = $('#detail'); d.innerHTML = '';
  d.append(el('h4', {}, chip(e), ' ', e.title));
  d.append(el('div', { class: 'small muted' }, e.kind === 'frame' ? `${e.fromName} → ${e.toName}${e.broadcast ? ' (Broadcast)' : ''}` : `bei ${e.fromName}`));
  if (e.expl) d.append(el('p', {}, e.expl));
  const L = e.layers;
  if (L) {
    const t = el('table', { class: 'layers' });
    const sec = name => t.append(el('tr', { class: 'layer' }, el('th', { colspan: 2 }, name)));
    const row = (k, v) => t.append(el('tr', {}, el('th', {}, k), el('td', {}, String(v ?? ''))));
    if (L.l7) { sec('Schicht 7 · Anwendung'); row('Inhalt', L.l7); }
    if (L.l4) { sec(`Schicht 4 · Transport (${L.l4.proto})`); row('Quellport', `${L.l4.sport}${PORTNAMES[L.l4.sport] ? ' (' + PORTNAMES[L.l4.sport] + ')' : ''}`); row('Zielport', `${L.l4.dport}${PORTNAMES[L.l4.dport] ? ' (' + PORTNAMES[L.l4.dport] + ')' : ''}`); if (L.l4.flags) row('Flags', L.l4.flags); }
    if (L.l3) { sec('Schicht 3 · Netzwerk (IPv4)'); row('Quell-IP', L.l3.src); row('Ziel-IP', L.l3.dst); row('TTL', L.l3.ttl); row('Protokoll', L.l3.proto); }
    if (L.l2) { sec('Schicht 2 · Sicherung (Ethernet)'); row('Quell-MAC', L.l2.src); row('Ziel-MAC', L.l2.dst + (L.l2.dst === 'FF:FF:FF:FF:FF:FF' ? ' (Broadcast)' : '')); row('Typ', L.l2.type); }
    d.append(t);
  }
}
function bindSim() {
  $('#sim-play').onclick = () => { A.playing = !A.playing; pump(); };
  $('#sim-stop').onclick = () => stopSim();
  $('#sim-step').onclick = () => { A.playing = false; A.stepOnce = true; pump(); };
  $('#sim-speed').oninput = e => { A.speed = +e.target.value; };
  $('#sim-arp').onchange = e => { A.showArp = e.target.checked; };
  $('#sim-anim').onchange = e => { A.anim = e.target.checked; };
  $('#sim-clear').onclick = () => {
    stopSim(true);
    A.list = []; A.pos = 0; A.cur = -1;
    renderEvents(); $('#detail').innerHTML = '<p class="muted small">Klicke auf ein Ereignis, um den Inhalt des Pakets Schicht für Schicht zu sehen.</p>';
  };
  const lg = Object.entries(NET.COLORS).map(([k, c]) => chip({ proto: k, color: c }));
  $('#legend').append(...lg);
  $('#legend-help').append(...Object.entries(NET.COLORS).map(([k, c]) => chip({ proto: k, color: c })), chip({ proto: 'Info', color: '#0e7490' }), chip({ proto: 'Fehler', color: '#dc2626' }));
}

/* ---------- Inspektor ---------- */
function renderInspector() {
  const box = $('#inspector'); box.innerHTML = '';
  const d = ui.sel && NET.byId(ui.sel);
  if (d) return deviceInspector(box, d);
  const zn = ui.selZone && S().zones.find(x => x.id === ui.selZone);
  if (zn) return zoneInspector(box, zn);
  const l = ui.selLink && S().links.find(x => x.id === ui.selLink);
  if (l) return linkInspector(box, l);
  overview(box);
}
function issuesList(list) {
  if (!list.length) return el('p', { class: 'small' }, el('span', { class: 'dot ok', style: 'display:inline-block;margin-right:6px' }), 'Keine Probleme gefunden.');
  return el('ul', { class: 'issues' }, list.map(i => el('li', {}, el('span', { class: 'dot ' + i.level }),
    el('span', {}, i.dev ? el('a', { onclick: () => { ui.sel = i.dev; ui.tab = 'config'; render(); renderInspector(); } }, i.name) : '', ' ', i.msg))));
}
function overview(box) {
  const ds = S().devices, cnt = t => ds.filter(d => d.type === t).length;
  box.append(el('h3', {}, 'Netzwerk'),
    el('p', { class: 'small' }, `${ds.length} Geräte: ${cnt('router')} Router, ${cnt('switch')} Switches, ${cnt('server')} Server, ${cnt('pc')} PCs, ${cnt('printer')} Drucker · ${S().links.length} Kabel`),
    el('h3', {}, 'Netzwerk-Check'), issuesList(ui.issues),
    el('h3', {}, 'So geht es los'),
    el('ol', { class: 'steps small' },
      el('li', {}, 'Klicke ein Gerät an, um es zu konfigurieren.'),
      el('li', {}, 'Mit „Paket senden“ (P) erst den Absender, dann das Ziel anklicken.'),
      el('li', {}, 'Im Reiter „Konsole“ funktionieren Befehle wie ipconfig, ping oder nslookup.'),
      el('li', {}, 'Unten verfolgst du jedes Paket Schritt für Schritt.')));
}
function linkInspector(box, l) {
  const a = NET.byId(l.a), b = NET.byId(l.b);
  box.append(el('h3', {}, 'Kabel'),
    el('table', { class: 'tbl' }, el('tr', {}, el('th', {}, a.name), el('td', {}, a.ifaces[l.ap].name)), el('tr', {}, el('th', {}, b.name), el('td', {}, b.ifaces[l.bp].name))),
    el('p', { class: 'small muted' }, 'Ein Kupferkabel (Ethernet). Switches leiten Rahmen zwischen ihren Ports weiter, Router verbinden verschiedene IP-Netze.'),
    el('button', { class: 'danger', onclick: () => { NET.removeLink(l.id); ui.selLink = null; changed(); } }, 'Kabel entfernen'));
}
function fld(label, value, commit, o = {}) {
  const inp = el('input', { type: 'text', value: value ?? '', placeholder: o.placeholder || '', spellcheck: 'false', autocomplete: 'off', disabled: o.disabled || false });
  const err = el('span', { class: 'err' });
  const validate = () => {
    const v = inp.value.trim(); let msg = '';
    if (o.kind === 'ip' && v && NET.ip2n(v) === null) msg = 'Keine gültige IPv4-Adresse';
    if (o.kind === 'mask' && NET.parsePrefix(v) === null) msg = 'z. B. 255.255.255.0 oder /24';
    if (o.kind === 'name' && !/^[A-Za-z0-9][A-Za-z0-9-]{0,30}$/.test(v)) msg = 'Buchstaben, Ziffern und Bindestrich';
    if (o.kind === 'name' && !msg && S().devices.some(x => x.name.toLowerCase() === v.toLowerCase() && x.name !== value)) msg = 'Name ist schon vergeben';
    inp.classList.toggle('invalid', !!msg); err.textContent = msg; return !msg;
  };
  inp.addEventListener('input', validate);
  inp.addEventListener('change', () => { if (validate()) { commit(inp.value.trim()); changed(!!o.reinspect); } });
  return el('label', { class: 'fld' }, el('span', {}, label), inp, err, o.hint ? el('small', { class: 'muted tiny' }, o.hint) : null);
}
function area(label, value, commit, o = {}) {
  const t = el('textarea', { spellcheck: 'false', placeholder: o.placeholder || '', rows: o.rows || 3 }, value || '');
  t.addEventListener('change', () => { commit(t.value); changed(false); });
  return el('label', { class: 'fld' }, el('span', {}, label), t, o.hint ? el('small', { class: 'muted tiny' }, o.hint) : null);
}
function chk(label, value, commit) {
  const c = el('input', { type: 'checkbox', checked: !!value });
  c.addEventListener('change', () => { commit(c.checked); changed(); });
  return el('label', { class: 'chk' }, c, label);
}
function connText(d, i) { const nb = NET.neighbor(d, i); return nb ? `verbunden mit ${nb.dev.name} (${nb.dev.ifaces[nb.idx].name})` : 'nicht verbunden'; }
function deviceInspector(box, d) {
  const T = NET.TYPES[d.type];
  box.append(el('div', { class: 'ins-head', html: iconSvg(d.type, 40) }, el('div', {}, el('b', {}, d.name), el('span', {}, `${T.label}${NET.firstIP(d) ? ' · ' + NET.firstIP(d) : ''}`))));
  const tabs = [['config', 'Konfiguration']];
  if (d.type === 'server') tabs.push(['services', 'Verwaltung']);
  tabs.push(['console', 'Konsole']);
  if (d.type === 'pc') tabs.push(['browser', 'Browser']);
  tabs.push(['info', 'Info']);
  if (!tabs.some(t => t[0] === ui.tab)) ui.tab = 'config';
  box.append(el('div', { class: 'tabs' }, tabs.map(([k, l]) => el('button', { class: ui.tab === k ? 'active' : '', onclick: () => { ui.tab = k; renderInspector(); } }, l))));
  const body = el('div'); box.append(body);
  ({ config: cfgTab, services: svcTab, console: conTab, browser: brTab, info: infoTab })[ui.tab](body, d);
}
function cfgTab(b, d) {
  b.append(fld('Gerätename', d.name, v => { d.name = v; }, { kind: 'name', reinspect: true }));
  if (['pc', 'server', 'switch', 'router', 'firewall'].includes(d.type)) b.append(el('button', { style: 'width:100%;margin-bottom:10px', onclick: () => window.SEEPARK.openHardware(d.id) }, `🔧 Hardware ansehen${NET.isUp(d) ? '' : ' (Gerät ist aus!)'}`));
  if (NET.isHost(d)) {
    const f = d.ifaces[0];
    b.append(el('p', { class: 'tiny muted' }, `Netzwerkkarte: ${connText(d, 0)} · MAC ${f.mac}`));
    b.append(chk('IP-Adresse automatisch beziehen (DHCP)', d.dhcp, v => { d.dhcp = v; if (v) NET.release(d); }));
    if (d.dhcp) {
      b.append(el('table', { class: 'tbl small' },
        el('tr', {}, el('th', {}, 'IP-Adresse'), el('td', {}, f.ip ? `${f.ip}/${f.prefix}` : '–')),
        el('tr', {}, el('th', {}, 'Gateway'), el('td', {}, d.gw || '–')),
        el('tr', {}, el('th', {}, 'DNS-Server'), el('td', {}, d.dns || '–'))));
      b.append(el('div', { class: 'row', style: 'margin-top:8px' },
        el('button', { class: 'primary', onclick: () => { ui.tab = 'console'; renderInspector(); runOnDevice(d, 'ipconfig /renew'); } }, 'Adresse anfordern'),
        el('button', { onclick: () => { ui.tab = 'console'; renderInspector(); runOnDevice(d, 'ipconfig /release'); } }, 'Freigeben')));
    } else {
      b.append(fld('IP-Adresse', f.ip, v => { f.ip = v; d.arp = {}; }, { kind: 'ip', placeholder: '192.168.10.50' }),
        fld('Subnetzmaske', NET.maskStr(f.prefix), v => { f.prefix = NET.parsePrefix(v); }, { kind: 'mask' }),
        fld('Standardgateway', d.gw, v => { d.gw = v; }, { kind: 'ip', placeholder: '192.168.10.1' }));
      if (d.type !== 'printer') b.append(fld('Bevorzugter DNS-Server', d.dns, v => { d.dns = v; }, { kind: 'ip', placeholder: '192.168.10.10' }));
    }
    if (d.type !== 'printer') {
      const isDC = d.services?.adds?.promoted;
      b.append(el('div', { class: 'ifc' }, el('div', { class: 'ifc-h' }, el('b', {}, 'Computername und Domäne'), el('span', { class: 'muted' }, 'wie sysdm.cpl')),
        el('p', { class: 'small', style: 'margin:0 0 6px' }, d.domain ? `Domäne: ${d.domain}${isDC ? ' (Domänencontroller)' : ''}` : 'Arbeitsgruppe: WORKGROUP'),
        isDC ? null : el('button', { onclick: () => { ui.tab = 'console'; renderInspector(); window.SEEPARK.joinDialog(d); } }, d.domain ? 'Ändern / Domäne verlassen…' : 'Domäne beitreten…')));
    }
    if (d.loggedIn) b.append(el('p', { class: 'small' }, `Angemeldet: ${d.loggedIn}`, Object.keys(d.drives || {}).length ? ` · Laufwerke: ${Object.entries(d.drives).map(([l, p]) => `${l} ${p}`).join(', ')}` : ''));
  }
  if (d.type === 'firewall') {
    b.append(el('button', { class: 'primary', style: 'width:100%;margin-bottom:8px', onclick: () => window.SEEPARK.openFirewall(d) }, 'Firewall-Weboberfläche öffnen'),
      el('p', { class: 'tiny muted' }, `Regeln, NAT, Aliase und Protokolle richtest du in der Weboberfläche ein – per Doppelklick oder wie im echten Betrieb vom Browser eines LAN-Clients aus: http://${d.ifaces[1].ip || '<LAN-Adresse>'}. Paketfilter: ${d.fw.enabled ? 'aktiv' : 'AUS (pfctl -d)'}.`));
  }
  if (d.type === 'router' || d.type === 'firewall') {
    if (d.type === 'router') b.append(el('p', { class: 'tiny muted' }, 'Jede Schnittstelle gehört zu einem eigenen Netz. Die Helper-Adresse leitet DHCP-Anfragen aus diesem Netz an einen DHCP-Server weiter.'));
    d.ifaces.forEach((f, i) => b.append(el('div', { class: 'ifc' },
      el('div', { class: 'ifc-h' }, el('b', {}, d.type === 'firewall' ? `${NET.fwIfName(d, i)} (${f.name})` : f.name), el('span', { class: 'muted' }, connText(d, i))),
      el('div', { class: 'two' }, fld('IP-Adresse', f.ip, v => { f.ip = v; }, { kind: 'ip' }), fld('Maske', NET.maskStr(f.prefix), v => { f.prefix = NET.parsePrefix(v); }, { kind: 'mask' })),
      fld('DHCP-Relay (Helper-Adresse)', f.helper, v => { f.helper = v; }, { kind: 'ip', placeholder: 'leer = kein Relay' }))));
    if (d.type === 'firewall') b.append(fld('WAN-Gateway (Standardroute ins Internet)', d.fw.gwWan, v => { d.fw.gwWan = v; }, { kind: 'ip', placeholder: 'leer = keins' }));
    b.append(area('Statische Routen', d.routes, v => { d.routes = v; }, { placeholder: '10.0.0.0/8 via 192.168.10.254', hint: 'Eine Route pro Zeile: Netz/Präfix via Next-Hop' }));
  }
  if (d.type === 'switch') {
    b.append(el('p', { class: 'tiny muted' }, 'Ein Switch lernt, hinter welchem Port welche MAC-Adresse steckt, und leitet Rahmen gezielt weiter. Broadcasts gehen an alle Ports.'));
    b.append(el('table', { class: 'tbl small' }, d.ifaces.map((f, i) => el('tr', {}, el('th', {}, f.name), el('td', {}, connText(d, i))))));
  }
  b.append(area('Notiz', d.note, v => { d.note = v; }, { rows: 2 }));
  b.append(el('button', { class: 'danger', style: 'margin-top:6px', onclick: () => { NET.removeDevice(d.id); ui.sel = null; changed(); } }, 'Gerät löschen'));
}
function svcTab(b, d) {
  const s = d.services, dir = s.adds.promoted ? s.adds.dir : null;
  const roles = Object.keys(ROLE_NAMES).filter(k => s[k].on).map(k => ROLE_NAMES[k]).concat(s.file.fsrm ? ['FSRM'] : [], s.other);
  b.append(el('p', { class: 'small' }, 'Den Server richtest du wie einen echten Windows Server ein: mit Server-Manager, Active Directory-Benutzer und -Computer, Gruppenrichtlinienverwaltung, DNS, DHCP, Datenträgerverwaltung, Explorer und Druckverwaltung.'),
    el('button', { class: 'primary', style: 'width:100%;margin-bottom:8px', onclick: () => window.SEEPARK.openServer(d) }, 'Serververwaltung öffnen'),
    el('button', { style: 'width:100%;margin-bottom:10px', title: 'Webseiten vom Server aus testen, z. B. http://intranet', onclick: () => openBrowserWindow(d) }, '🌐 Browser öffnen'),
    el('p', { class: 'tiny muted' }, 'Tipp: Doppelklick auf den Server im Plan öffnet sie ebenfalls.'),
    el('table', { class: 'tbl small' },
      el('tr', {}, el('th', {}, 'Rollen'), el('td', {}, roles.join(', ') || 'keine')),
      el('tr', {}, el('th', {}, 'Domäne'), el('td', {}, s.adds.promoted ? `${s.adds.domain} (Domänencontroller)` : d.domain || 'Arbeitsgruppe')),
      dir ? el('tr', {}, el('th', {}, 'Verzeichnis'), el('td', {}, `${dir.users.length} Benutzer, ${dir.groups.length} Gruppen, ${dir.computers.length} Computer, ${dir.gpos.length} GPOs`)) : null,
      s.dhcp.on ? el('tr', {}, el('th', {}, 'DHCP'), el('td', {}, `${s.dhcp.authorized ? 'autorisiert' : 'nicht autorisiert'}, ${s.dhcp.scopes.length} Bereich(e), ${(d.leases || []).length} Leases`)) : null,
      el('tr', {}, el('th', {}, 'Volumes'), el('td', {}, d.disks.flatMap(k => k.vols.map(v => `${v.letter}: ${v.label || ''}`)).join(', '))),
      el('tr', {}, el('th', {}, 'Freigaben'), el('td', {}, s.file.shares.map(x => x.name).join(', ') || '–')),
      s.print.on ? el('tr', {}, el('th', {}, 'Drucker'), el('td', {}, s.print.printers.map(x => x.name).join(', ') || '–')) : null));
}
const QUICK = {
  host: ['ipconfig /all', 'ping DC01', 'nslookup intranet', 'ipconfig /renew', 'login m.becker', 'logout', 'gpupdate /force', 'gpresult /r', 'whoami /groups', 'net use', 'dir S:\\', 'start http://intranet', 'help'],
  router: ['show ip interface brief', 'show ip route', 'show arp', 'help'],
  firewall: ['show interfaces', 'pfctl -s rules', 'pfctl -s state', 'pfctl -s nat', 'show ip route', 'help'],
  switch: ['show mac address-table', 'show interfaces status', 'help'],
};
function conTab(b, d) {
  const out = el('div', { class: 'console', id: 'con-out' });
  const inp = el('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'Befehl eingeben, „help“ zeigt alle' });
  const hist = ui.hist[d.id] = ui.hist[d.id] || []; let hi = hist.length;
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter' && inp.value.trim()) { const v = inp.value.trim(); hist.push(v); hi = hist.length; inp.value = ''; runOnDevice(d, v); }
    else if (e.key === 'ArrowUp' && hi > 0) { hi--; inp.value = hist[hi]; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; e.preventDefault(); }
  });
  const kind = d.type === 'firewall' ? 'firewall' : d.type === 'router' ? 'router' : d.type === 'switch' ? 'switch' : 'host';
  b.append(out, el('div', { class: 'con-in' }, el('span', { id: 'con-prompt' }, '>'), inp),
    el('div', { class: 'quickcmds' }, QUICK[kind].map(c => el('button', { onclick: () => runOnDevice(d, c) }, c))));
  if (!(ui.consoles[d.id] || []).length) conPush(d.id, d.type === 'router' || d.type === 'switch' ? `${d.name} – Konsole. „help“ zeigt alle Befehle.` : `Microsoft Windows [Version 10.0] – Lernkonsole von ${d.name}`, 'Tippe „help“ für alle Befehle.', '');
  refreshConsole();
  setTimeout(() => inp.focus(), 0);
}
function infoTab(b, d) {
  const q = cmd => { const s = new NET.Sim(); NET.runCommand(s, d, cmd); return s.out.join('\n'); };
  const blocks = [];
  if (NET.isHost(d)) blocks.push(['ipconfig /all', q('ipconfig /all')], ['ARP-Cache', q('arp -a')]);
  if (d.type === 'firewall') blocks.push(['Schnittstellen', q('show interfaces')], ['Regeln', q('pfctl -s rules')], ['NAT', q('pfctl -s nat')], ['Zustände (Auszug)', q('pfctl -s state')]);
  if (d.type === 'router') blocks.push(['Schnittstellen', q('show ip interface brief')], ['Routingtabelle', q('show ip route')], ['ARP-Cache', q('show arp')]);
  if (d.type === 'switch') blocks.push(['MAC-Adresstabelle', q('show mac address-table')]);
  blocks.forEach(([t, txt]) => b.append(el('h3', {}, t), el('pre', { class: 'info' }, txt.replace(/^\n+/, ''))));
  const mine = ui.issues.filter(i => i.dev === d.id);
  b.append(el('h3', {}, 'Netzwerk-Check'), issuesList(mine));
  b.append(el('button', { style: 'margin-top:10px', onclick: () => { d.arp = {}; if (d.type === 'switch') d.mact = {}; changed(); toast('Cache geleert'); } }, d.type === 'switch' ? 'MAC-Tabelle leeren' : 'ARP-Cache leeren'));
}

/* ---------- Palette, Leiste links, Tastatur ---------- */
function bindLab() {
  const pal = $('#palette');
  Object.entries(NET.TYPES).forEach(([type, T]) => {
    const b = el('button', { class: 'pal', draggable: 'true', title: `${T.label} hinzufügen`, html: iconSvg(type) }, T.label);
    b.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', 'dev:' + type); e.dataTransfer.effectAllowed = 'copy'; });
    b.addEventListener('click', () => {
      const r = G.svg.getBoundingClientRect();
      const p = toWorld(r.left + r.width / 2 + (Math.random() * 120 - 60), r.top + r.height / 2 + (Math.random() * 80 - 40));
      addDevice(type, Math.round(p.x / 10) * 10, Math.round(p.y / 10) * 10);
    });
    pal.append(b);
  });
  $$('#tools button').forEach(b => { b.onclick = () => setTool(b.dataset.tool); });
  $('#btn-preset').onclick = () => {
    store.set(KEY_BAK, NET.serialize());
    NET.PRESETS[$('#preset').value]();
    resetSim(); ui.sel = null; ui.selLink = null; ui.consoles = {};
    changed(); fit();
    toast('Vorlage geladen. Dein vorheriges Netz ist als Sicherung gespeichert.');
  };
  $('#btn-fit').onclick = fit;
  $('#btn-check').onclick = () => { ui.sel = null; ui.selLink = null; render(); renderInspector(); const e = ui.issues.filter(i => i.level === 'err').length; toast(ui.issues.length ? `${ui.issues.length} Hinweis(e), davon ${e} Fehler – siehe rechts.` : 'Keine Probleme gefunden.'); };
  $('#btn-export').onclick = () => {
    const blob = new Blob([JSON.stringify(JSON.parse(NET.serialize()), null, 1)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'klinik-netz.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#file-import').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try { store.set(KEY_BAK, NET.serialize()); NET.load(JSON.parse(r.result)); resetSim(); ui.sel = null; ui.consoles = {}; changed(); fit(); toast(`${f.name} importiert`); }
      catch (err) { toast('Import fehlgeschlagen: ' + err.message, true); }
      e.target.value = '';
    };
    r.readAsText(f);
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#br-overlay') && !$('#br-overlay').hidden) { minimizeBrowserWindow(NET.byId(ui.brWin) || { name: '' }); return; }
    if ($('#page-labor').hidden || e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'v') setTool('select'); else if (k === 'b') setTool('zone'); else if (k === 'k') setTool('cable'); else if (k === 'p') setTool('packet');
    else if (k === 'escape') { if ($('#pkt-menu').hidden && !ui.pending) stopSim(); ui.pending = null; hidePktMenu(); hint(TOOL_HINT[ui.tool]); render(); }
    else if (k === 'delete' || k === 'backspace') {
      if (ui.selZone) { S().zones = S().zones.filter(z => z.id !== ui.selZone); ui.selZone = null; changed(); toast('Bereich gelöscht'); }
      else if (ui.sel) { const d = NET.byId(ui.sel); NET.removeDevice(ui.sel); ui.sel = null; changed(); toast(`${d.name} gelöscht`); }
      else if (ui.selLink) { NET.removeLink(ui.selLink); ui.selLink = null; changed(); }
      else setTool('delete');
      e.preventDefault();
    } else if (k === ' ') { A.playing = !A.playing; pump(); e.preventDefault(); }
  });
}
function resetSim() { setPark(null); A.gen++; A.list = []; A.pos = 0; A.cur = -1; A.busy = false; G.pkts.innerHTML = ''; renderEvents(); $('#detail').innerHTML = '<p class="muted small">Klicke auf ein Ereignis, um den Inhalt des Pakets Schicht für Schicht zu sehen.</p>'; }

/* ---------- Lernpfade ---------- */
const host = n => NET.byName(n);
function setStatic(name, ip, gw, dns) { const d = host(name); NET.release(d); d.dhcp = false; d.ifaces[0].ip = ip; d.ifaces[0].prefix = 24; d.gw = gw; d.dns = dns; }
const LESSONS = [
  { title: 'Ping im eigenen Netz', level: 'Einstieg', src: 'CL-IT-01', cmds: ['ping 192.168.10.10'],
    intro: 'Der IT-PC prüft, ob DC01 erreichbar ist. Beide liegen im selben Netz 192.168.10.0/24, dazwischen steckt nur der Switch.',
    learn: ['ARP: Wie aus einer IP-Adresse eine MAC-Adresse wird', 'Warum der Switch die erste Anfrage an alle verteilt', 'ICMP Echo Request und Echo Reply'] },
  { title: 'Über den Router in ein anderes Netz', level: 'Einstieg', src: 'CL-ST2-01', cmds: ['ping 192.168.10.10'],
    intro: 'Station 2 liegt in Haus B im Netz 192.168.20.0/24. Um DC01 zu erreichen, muss das Paket über den Router RT-01.',
    learn: ['Wozu das Standardgateway da ist', 'Am Router ändern sich die MAC-Adressen, die IP-Adressen bleiben', 'Die TTL sinkt bei jedem Router um 1'] },
  { title: 'DHCP: Wie ein PC seine Adresse bekommt', level: 'Grundlagen', src: 'CL-ST1-01', cmds: ['ipconfig /release', 'ipconfig /renew'],
    intro: 'Der Stations-PC gibt seine Adresse ab und holt sich eine neue vom DHCP-Server auf DC01.',
    learn: ['Die vier Schritte Discover, Offer, Request, Ack (DORA)', 'Warum der PC zuerst per Broadcast ruft', 'Was in den Bereichsoptionen steht: Gateway, DNS, Domäne'] },
  { title: 'DHCP über den Router (Relay)', level: 'Grundlagen', src: 'CL-ST2-01', cmds: ['ipconfig /release', 'ipconfig /renew'],
    intro: 'In Haus B gibt es keinen DHCP-Server. Trotzdem bekommt der PC eine Adresse, weil der Router die Anfrage weiterleitet.',
    learn: ['Router stoppen Broadcasts', 'DHCP-Relay bzw. „IP-Helper“ am Router', 'Wie der Server am Relay-Agenten den richtigen Bereich erkennt'] },
  { title: 'DNS: Vom Namen zur Adresse', level: 'Grundlagen', src: 'CL-ST1-01', cmds: ['nslookup intranet'],
    intro: 'Niemand merkt sich IP-Adressen. Der PC fragt den DNS-Server auf DC01, welche Adresse hinter „intranet“ steckt.',
    learn: ['Das DNS-Suffix seepark.local wird automatisch angehängt', 'A-Einträge in der Zone', 'DNS nutzt UDP Port 53'] },
  { title: 'Das Intranet aufrufen', level: 'Aufbau', src: 'CL-ST2-01', cmds: ['start http://intranet'],
    intro: 'Eine Pflegekraft in Haus B öffnet das Intranet im Browser. Dafür arbeiten DNS, Routing, TCP und HTTP zusammen.',
    learn: ['Erst DNS, dann die Verbindung', 'Der TCP-3-Wege-Handshake (SYN, SYN-ACK, ACK)', 'HTTP-Anfrage und Antwort'] },
  { title: 'Anmeldung an der Domäne', level: 'Aufbau', src: 'CL-ST1-01', cmds: ['login m.becker'],
    intro: 'Max Becker meldet sich am Stations-PC an. Was passiert dabei im Netz zwischen Client und Domänencontroller?',
    learn: ['Der Client findet den DC über einen SRV-Eintrag im DNS', 'Kerberos: Ticket-Granting-Ticket und Dienstticket', 'GPOs kommen per LDAP und aus SYSVOL'] },
  { title: 'Abteilungslaufwerk S: verbinden', level: 'Aufbau', src: 'CL-ST1-01', cmds: ['net use S: \\\\DC01\\Abteilungen'], setup: () => { host('CL-ST1-01').loggedIn = 'm.becker'; },
    intro: 'Max ist angemeldet. Die GPO „Laufwerke Abteilungen“ verbindet S: mit der Freigabe auf DC01. Hier siehst du, was dabei passiert.',
    learn: ['SMB läuft über TCP Port 445', 'Anmeldung am Dateiserver mit dem Kerberos-Ticket', 'Freigabe- und NTFS-Rechte entscheiden über den Zugriff'] },
  { title: 'Drucken über den Druckserver', level: 'Aufbau', src: 'CL-ST1-01', cmds: ['print \\\\DC01\\Stationsdrucker-1'], setup: () => { host('CL-ST1-01').loggedIn = 'm.becker'; },
    intro: 'Der PC druckt nicht direkt auf den Drucker, sondern schickt den Auftrag an die Warteschlange auf DC01.',
    learn: ['Warum ein Druckserver die Verwaltung vereinfacht', 'Client → Server per SMB', 'Server → Drucker per RAW (Port 9100)'] },
  { title: 'Fehlersuche: Station 2 erreicht den Server nicht', level: 'Fehlersuche', src: 'CL-ST2-01', cmds: ['ping 192.168.10.10'],
    setup: () => setStatic('CL-ST2-01', '192.168.20.150', '192.168.20.254', '192.168.10.10'),
    intro: 'Jemand hat CL-ST2-01 von Hand konfiguriert. Seitdem geht nichts mehr.',
    learn: ['Fehler mit ping, ipconfig /all und „Netzwerk prüfen“ eingrenzen'],
    task: 'Finde den Fehler und behebe ihn im Reiter „Konfiguration“. Teste danach in der Konsole wieder mit ping 192.168.10.10.',
    solution: 'Das Standardgateway ist falsch. Richtig ist 192.168.20.1 (RT-01, Gi0/1). Alternativ DHCP wieder einschalten.' },
  { title: 'Fehlersuche: Der Name wird nicht gefunden', level: 'Fehlersuche', src: 'CL-ST1-01', cmds: ['ping intranet'],
    setup: () => setStatic('CL-ST1-01', '192.168.10.150', '192.168.10.1', '192.168.10.1'),
    intro: 'Ping auf die IP-Adresse klappt, aber „ping intranet“ nicht.',
    learn: ['Unterschied zwischen Erreichbarkeit und Namensauflösung'],
    task: 'Finde heraus, warum der Name nicht aufgelöst wird, und korrigiere die Konfiguration.',
    solution: 'Als DNS-Server ist der Router eingetragen. In einer Domäne muss der DNS-Server der Domänencontroller sein: 192.168.10.10.' },
  { title: 'Fehlersuche: Die Stationsleitung bekommt keine Adresse', level: 'Fehlersuche', src: 'CL-SL-01', cmds: ['ipconfig /renew'],
    setup: () => { host('RT-01').ifaces[1].helper = ''; NET.release(host('CL-SL-01')); },
    intro: 'Nach einem Router-Tausch bekommt der PC der Stationsleitung in Haus B nur noch eine 169.254er-Adresse.',
    learn: ['APIPA-Adressen erkennen', 'Wann ein DHCP-Relay nötig ist'],
    task: 'Sorge dafür, dass CL-SL-01 wieder eine Adresse aus 192.168.20.0/24 bekommt. Teste mit ipconfig /renew.',
    solution: 'Am Router RT-01 fehlt an Gi0/1 die Helper-Adresse 192.168.10.10 (DHCP-Relay).' },
  { title: 'Projekt: Haus C für die Radiologie', level: 'Projekt', src: null, cmds: [], okMsg: 'Super, Haus C ist am Netz!',
    intro: 'Die Radiologie zieht in Haus C und bekommt ein eigenes Netz 192.168.30.0/24.',
    learn: ['Ein Netz selbst planen, aufbauen und testen'],
    task: '1. Switch SW-HAUS-C und zwei PCs anlegen und verkabeln. 2. Den Switch an Port Gi0/2 von RT-01 anschließen, dort 192.168.30.1/24 und die Helper-Adresse 192.168.10.10 eintragen. 3. Auf DC01 einen DHCP-Bereich für 192.168.30.100–200 anlegen (Gateway 192.168.30.1, DNS 192.168.10.10, seepark.local). 4. Auf den PCs ipconfig /renew und ping DC01. Dann „Prüfen“ klicken.',
    verify: () => {
      const rt = S().devices.find(d => d.type === 'router' && d.ifaces.some(f => f.ip.startsWith('192.168.30.')));
      const ifc = rt && rt.ifaces.find(f => f.ip.startsWith('192.168.30.'));
      const dc = host('DC01');
      const scope = dc && NET.scopesOf(dc, true).find(s => s.start.startsWith('192.168.30.') && s.active);
      const pcs = S().devices.filter(d => d.type === 'pc' && d.ifaces[0].ip.startsWith('192.168.30.'));
      let pingOk = false;
      if (pcs.length) { const s = new NET.Sim({ showArp: false }); NET.runCommand(s, pcs[0], 'ping 192.168.10.10'); pingOk = !s.failed; }
      return [[!!ifc, 'Router hat eine Schnittstelle in 192.168.30.0/24'], [!!(ifc && ifc.helper), 'DHCP-Relay an dieser Schnittstelle'], [!!scope, 'DHCP-Bereich für 192.168.30.x auf DC01'], [pcs.length >= 2, 'Mindestens zwei PCs mit Adresse aus 192.168.30.x'], [pingOk, 'Ein PC aus Haus C erreicht DC01']];
    } },
  /* ---------- Firewall (Vorlage „Klinik mit Firewall und DMZ“) ---------- */
  { group: 'Firewall', preset: 'firewall', title: 'Was macht eine Firewall?', level: 'Einstieg', src: 'CL-ST2-01', cmds: ['ping 192.168.10.10'],
    intro: 'Statt des Routers verbindet jetzt die Firewall FW-01 die Netze: LAN (Haus A), HAUSB, DMZ und WAN (Internet). Ein PC aus Haus B pingt den Domänencontroller.',
    learn: ['Eine Firewall routet wie ein Router – und prüft dabei jedes Paket', 'Regeln gelten auf der Schnittstelle, an der das Paket hereinkommt (hier HAUSB)', 'Nach der Prüfung erscheint „Firewall erlaubt“ mit der passenden Regel'] },
  { group: 'Firewall', preset: 'firewall', title: 'Die Zustandstabelle', level: 'Einstieg', src: 'CL-ST1-01', cmds: ['start http://www'],
    intro: 'Ein Stations-PC öffnet die Webseite auf WEB01 in der DMZ. Auf der DMZ-Schnittstelle gibt es keine Regel „DMZ darf ins LAN antworten“ – trotzdem kommt die Seite an.',
    learn: ['Die Firewall merkt sich jede erlaubte Verbindung (stateful)', 'Antworten passen zum gespeicherten Zustand und dürfen ohne eigene Regel zurück', 'Ansehen: Firewall → Zustände oder Konsole „pfctl -s state“'] },
  { group: 'Firewall', preset: 'firewall', title: 'Sperren und Protokollieren', level: 'Grundlagen', src: 'WEB01', cmds: ['ping 192.168.10.10'],
    intro: 'Der öffentliche Webserver WEB01 versucht, den Domänencontroller zu erreichen. Genau das soll eine DMZ verhindern: Wird WEB01 gehackt, darf der Angreifer nicht ins LAN.',
    learn: ['Wozu eine DMZ dient', 'Sperren (block) verwirft still, Ablehnen (reject) schickt eine Absage', 'Gesperrte Pakete stehen im Systemprotokoll der Firewall'] },
  { group: 'Firewall', preset: 'firewall', title: 'Regeln von oben nach unten', level: 'Grundlagen', src: 'WEB01', cmds: ['nslookup portal.seepark.local', 'ping 192.168.10.10'],
    intro: 'WEB01 darf DC01 als DNS-Server fragen, sonst aber nichts im LAN. Beide Anfragen gehen an dieselbe Adresse – die Reihenfolge der Regeln entscheidet.',
    learn: ['Die erste passende Regel gewinnt, alle weiteren werden ignoriert', 'Ausnahmen (DNS erlauben) stehen deshalb über der allgemeinen Sperre', 'Was keine Regel erlaubt, sperrt die Standard-Sperrregel'] },
  { group: 'Firewall', preset: 'firewall', title: 'Ausgehendes NAT', level: 'Aufbau', src: 'CL-ST1-01', cmds: ['start http://portal'],
    intro: 'Der Stations-PC hat die private Adresse 192.168.10.101. Damit kommt er im Internet nicht weit. Trotzdem lädt er das externe Gesundheitsportal.',
    learn: ['Private Adressen werden im Internet nicht geroutet', 'Die Firewall ersetzt die Absenderadresse durch ihre WAN-Adresse 203.0.113.2', 'Die NAT-Zuordnung sorgt dafür, dass die Antwort beim richtigen PC ankommt'] },
  { group: 'Firewall', preset: 'firewall', title: 'Port-Weiterleitung in die DMZ', level: 'Aufbau', src: 'HOMEOFFICE', cmds: ['start http://203.0.113.2'],
    intro: 'Jemand im Homeoffice ruft die öffentliche Adresse der Klinik auf. Die Firewall leitet die Anfrage an WEB01 in der DMZ weiter.',
    learn: ['Von außen ist nur die WAN-Adresse sichtbar', 'NAT → Port-Weiterleitung: WAN Port 80 → 192.168.50.10 Port 80', 'Zusätzlich braucht es eine Regel auf WAN, die das erlaubt'] },
  { group: 'Firewall', preset: 'firewall', title: 'Von außen ins LAN? Nein!', level: 'Aufbau', src: 'HOMEOFFICE', cmds: ['ping 203.0.113.2', 'ping 192.168.10.10'],
    intro: 'Das Homeoffice versucht, die Firewall und danach direkt den Domänencontroller anzupingen.',
    learn: ['Auf WAN ist ohne Regel alles gesperrt (Standard-Sperrregel)', 'Interne private Adressen sind aus dem Internet gar nicht erreichbar', 'Zugang von außen nur gezielt: Port-Weiterleitung oder VPN'] },
  { group: 'Firewall', preset: 'firewall', title: 'Weboberfläche und Anti-Lockout', level: 'Aufbau', src: 'CL-IT-01', cmds: ['start http://192.168.10.1'],
    intro: 'Die IT verwaltet die Firewall über ihre Weboberfläche – aufgerufen im Browser eines PCs im LAN.',
    learn: ['Verwaltung über die LAN-Adresse der Firewall', 'Die Anti-Lockout-Regel verhindert, dass man sich selbst aussperrt', 'Standardkennwort ändern und die Oberfläche nie aus dem Internet erreichbar machen'] },
  { group: 'Firewall', preset: 'firewall', title: 'Übung: Ping auf die WAN-Adresse erlauben', level: 'Übung', src: null, cmds: [],
    intro: 'Der Internet-Anbieter möchte die Leitung der Klinik per Ping überwachen. Die WAN-Adresse soll deshalb auf Ping antworten – sonst nichts.',
    learn: ['Eine eigene Regel auf WAN anlegen', 'Änderungen anwenden'],
    task: 'Öffne die Firewall (Doppelklick auf FW-01) → Regeln → WAN. Lege eine Regel an: Erlauben, Protokoll ICMP, Quelle beliebig, Ziel „WAN-Adresse“. Danach „Änderungen anwenden“. Teste vom HOMEOFFICE mit ping 203.0.113.2. Dann „Prüfen“.',
    verify: () => {
      const F = host('FW-01').fw;
      const ping = probe(() => qcmd('HOMEOFFICE', 'ping 203.0.113.2').out.some(l => l.startsWith('Antwort von')));
      const web = probe(() => qcmd('HOMEOFFICE', 'start http://203.0.113.2').out.some(l => l.includes('200 OK')));
      const narrow = !F.rules.some(r => r.iface === 0 && !r.disabled && r.action === 'pass' && r.proto === 'any' && (!r.dst || r.dst.type === 'any'));
      return [[!F.draft, 'Alle Änderungen sind angewendet'], [ping, 'HOMEOFFICE bekommt eine Antwort auf ping 203.0.113.2'], [web, 'Die Webseite ist von außen weiter erreichbar'], [narrow, 'Keine Regel „WAN: alles erlauben“ (nur Ping freigeben!)']];
    } },
  { group: 'Firewall', preset: 'firewall', title: 'Projekt: Haus B einschränken mit Alias', level: 'Projekt', src: null, cmds: [],
    intro: 'Haus B darf bisher überallhin. Künftig sollen die PCs dort nur noch die Server im LAN (DC01, INTRA01) und das Internet erreichen – aber keine anderen PCs im LAN.',
    learn: ['Aliase verwenden', 'Mehrere Regeln in der richtigen Reihenfolge', 'Ergebnis testen'],
    task: '1. Der Alias SERVER_LAN (DC01, INTRA01) existiert schon (Firewall → Aliase). 2. Regeln → HAUSB: zuerst „Erlauben: HAUSB-Netz → Host/Alias SERVER_LAN“, dann „Sperren: HAUSB-Netz → LAN-Netz“, danach „Erlauben: HAUSB-Netz → beliebig“. Die alte Regel „Haus B darf überallhin“ entfernen oder deaktivieren. 3. Änderungen anwenden. 4. „Prüfen“.',
    verify: () => {
      const F = host('FW-01').fw;
      const login = probe(T.login('CL-ST2-01', 's.yilmaz')[1]);
      const intra = probe(T.http('CL-ST2-01', 'http://intranet')[1]);
      const portal = probe(T.http('CL-ST2-01', 'http://portal')[1]);
      const noPc = probe(T.noping('CL-ST2-01', '192.168.10.100')[1]);
      const alias = F.rules.some(r => r.iface === 2 && !r.disabled && r.action === 'pass' && r.dst && r.dst.value === 'SERVER_LAN');
      return [[!F.draft, 'Alle Änderungen sind angewendet'], [login, 's.yilmaz kann sich an CL-ST2-01 anmelden (DC01 erreichbar)'], [intra, 'Haus B erreicht das Intranet (INTRA01)'], [portal, 'Haus B erreicht das Internet (Portal)'], [noPc, 'Haus B erreicht den IT-PC 192.168.10.100 NICHT'], [alias, 'Eine Regel auf HAUSB nutzt den Alias SERVER_LAN']];
    } },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Portscan: Was sieht ein Angreifer von außen?', level: 'Einstieg', src: 'ANGREIFER', cmds: ['nmap 203.0.113.2'],
    intro: 'Der Angreifer im Internet klopft an alle typischen Ports der Klinik-Firewall. Rote Pakete sind Angriffe.',
    learn: ['Offen, geschlossen, gefiltert: was ein Portscan verrät', 'Nur die Port-Weiterleitung (Webseite) ist von außen offen', 'Jeder Versuch landet im Firewall-Protokoll'] },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Ping-Sweep an der offenen Netzwerkdose', level: 'Einstieg', src: 'GAST-LAPTOP', cmds: ['nmap -sn 192.168.20.0/24'],
    intro: 'Ein fremder Laptop steckt in einer Dose in Haus B und bekommt per DHCP eine Adresse. Von innen sieht er sofort alle Geräte.',
    learn: ['Warum ungenutzte Dosen ein Risiko sind', 'Gäste gehören in ein eigenes Netz', 'Port Security und 802.1X am Switch'] },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Password Spraying gegen die Domäne', level: 'Grundlagen', src: 'GAST-LAPTOP', cmds: ['spray DC01 Sommer2026!'],
    intro: 'Der Laptop probiert ein einziges häufiges Kennwort bei allen Domänenkonten – und landet einen Treffer.',
    learn: ['Kerberos-Fehlversuche (Ereignis 4771) und warum Spraying die Sperrschwelle umgeht', 'Schwache Kennwörter und Wortlisten', 'MFA macht ein erratenes Kennwort wertlos'] },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Phishing: Rechnung.docm', level: 'Grundlagen', src: 'ANGREIFER', cmds: ['phish m.becker', 'phish m.becker --neu'],
    intro: 'Zweimal dieselbe Mail: Die bekannte Schadsoftware fängt der Virenschutz ab, die neue Variante nicht. Danach meldet sich der Trojaner beim Angreifer (C2).',
    learn: ['Signaturbasierter Virenschutz und seine Grenzen', 'Command and Control: Verbindung von innen nach außen', 'Gegenmittel: Makro-GPO, EDR, Egress-Filter, Schulung'] },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'ARP-Spoofing: Mann in der Mitte', level: 'Aufbau', src: 'GAST-LAPTOP', cmds: ['arpspoof CL-ST2-01 192.168.20.1'],
    intro: 'Der Laptop behauptet per ARP, das Gateway zu sein. CL-ST2-01 glaubt das und schickt allen Verkehr über ihn.',
    learn: ['ARP hat keine Echtheitsprüfung', 'Erkennen mit arp -a', 'Schutz: Dynamic ARP Inspection am Switch, Verschlüsselung'] },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'SQL-Injection auf der Webseite', level: 'Aufbau', src: 'ANGREIFER', cmds: ['sqlmap http://203.0.113.2/login.php'],
    intro: 'Über ein Eingabefeld der öffentlichen Webseite liest der Angreifer die ganze Datenbank aus – durch die Firewall hindurch, denn Port 80 ist ja erlaubt.',
    learn: ['Eine Firewall schützt nicht vor Fehlern in erlaubten Diensten', 'Warum die Webseite in der DMZ steht', 'IPS als Sofortmaßnahme, Update als Lösung, DSGVO-Meldepflicht'] },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Übung: IDS einschalten und den Scan erkennen', level: 'Übung', src: null, cmds: [],
    intro: 'Bisher sieht niemand die Angriffe. Schalte das IDS auf der Firewall ein, binde die Firewall an das SIEM an und erkenne den Portscan.',
    learn: ['IDS/IPS auf der Firewall', 'Syslog an das SIEM', 'Alarm-Triage'],
    task: 'Seite IT-Sicherheit → IDS/IPS: einschalten, Schnittstelle WAN, „Syslog an SIEM“. Dann im Labor bei ANGREIFER „nmap 203.0.113.2“ ausführen (oder im Reiter Red Team). Im SIEM den Alarm „ET SCAN Nmap SYN-Portscan“ auf „bestätigt“ setzen. Dann „Prüfen“.',
    okMsg: 'Stark – der Scan ist erkannt und eingestuft!',
    verify: () => { const fw = host('FW-01'), I = fw.fw.ids || {}; const a = (window.SEC?.st().alerts || []).find(x => x.key === '2000001' && x.status === 'bestätigt'); return [[!!I.on && !!I.ifaces?.[0], 'IDS ist an und überwacht WAN'], [!!fw.fw.syslog, 'Syslog an das SIEM ist an'], [!!a, 'Portscan-Alarm ist als „bestätigt“ eingestuft']]; } },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Übung: Konten absichern', level: 'Übung', src: null, cmds: [],
    intro: 'Das Password Spraying war erfolgreich. Sorge dafür, dass es nicht wieder klappt.',
    learn: ['Kennwort zurücksetzen', 'Kontosperrung per GPO', 'Erfolg testen'],
    task: 'Seite IT-Sicherheit → Endpunkte & Konten: Kennwörter von k.wagner und p.neumann zurücksetzen. Kontosperrung (höchstens 10) per GPO auf Domänenebene – in der GPMC oder mit dem Schnell-Knopf unter Netz & Domäne. Dann „Prüfen“.',
    okMsg: 'Die Konten sind sicher!',
    verify: () => { const dir = dirDC(); const weak = dir.users.filter(u => u.weakPw).map(u => u.sam); const thr = window.SEC?.lockoutThreshold() || 0; const words = window.SEC?.WORDLIST || []; const fail = probe(() => words.every(w => !qcmd('GAST-LAPTOP', 'spray DC01 ' + w).out.some(l => l.includes('GÜLTIG')))); return [[!weak.length, `Keine Konten mit schwachem Kennwort${weak.length ? ' (noch: ' + weak.join(', ') + ')' : ''}`], [thr > 0 && thr <= 10, 'Kontosperrung nach höchstens 10 Fehlversuchen'], [fail, 'Spraying mit der ganzen Wortliste findet nichts mehr']]; } },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Übung: IPS gegen SQL-Injection', level: 'Übung', src: null, cmds: [],
    intro: 'Bis das Update der Webanwendung kommt, soll das IPS die SQL-Injection abfangen – die Webseite muss aber erreichbar bleiben.',
    learn: ['IDS- und IPS-Modus', 'Aktion „drop“', 'Kein Kollateralschaden'],
    task: 'IT-Sicherheit → IDS/IPS: einschalten, Modus IPS, Signatur sid 2000004 auf „drop“. Testen: ANGREIFER „sqlmap http://203.0.113.2/login.php“, HOMEOFFICE „start http://203.0.113.2“. Dann „Prüfen“.',
    okMsg: 'Das IPS hält die Angriffe ab, die Webseite läuft!',
    verify: () => { const I = host('FW-01').fw.ids || {}; const blocked = probe(() => { qcmd('ANGREIFER', 'sqlmap http://203.0.113.2/login.php'); return window.SEC?.st().outcome?.kind === 'blocked'; }); const web = probe(() => qcmd('HOMEOFFICE', 'start http://203.0.113.2').out.some(l => l.includes('200 OK'))); return [[!!I.on && I.mode === 'ips', 'IPS-Modus ist aktiv'], [blocked, 'SQL-Injection wird verworfen'], [web, 'Die Webseite ist von außen erreichbar']]; } },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Projekt: Egress-Filter gegen Trojaner', level: 'Projekt', src: null, cmds: [],
    intro: 'Ein Trojaner muss seinen Steuerserver erreichen. Schränke den ausgehenden Verkehr von LAN und Haus B so ein, dass nur noch Web (HTTP) und Ping hinausdürfen und DNS nur vom DC – ohne dass die Klinik etwas merkt.',
    learn: ['Ausgehende Regeln (Egress)', 'Reihenfolge der Regeln', 'Testen, ob alles noch geht'],
    task: 'Firewall FW-01 → Regeln → LAN und HAUSB: erlauben interne Netze, DNS nur von 192.168.10.10, TCP 80, ICMP, danach alles sperren; die alten „überallhin“-Regeln deaktivieren. Änderungen anwenden. (Abkürzung: IT-Sicherheit → Netz & Domäne → Egress-Filter.) Dann „Prüfen“.',
    okMsg: 'Trojaner erreichen ihren Steuerserver nicht mehr!',
    verify: () => { const F = host('FW-01').fw; const c2 = probe(() => { qcmd('ANGREIFER', 'phish s.yilmaz --neu'); return !(window.SEC?.st().loot.sessions || []).includes('CL-SL-01'); }); const c2b = probe(() => { qcmd('ANGREIFER', 'phish m.becker --neu'); return !(window.SEC?.st().loot.sessions || []).includes('CL-ST1-01'); }); const portal = probe(() => T.http('CL-ST2-01', 'http://portal')[1]()); const intra = probe(() => T.http('CL-ST1-01', 'http://intranet')[1]()); const login = probe(() => T.login('CL-ST2-01', 's.yilmaz')[1]()); return [[!F.draft, 'Alle Änderungen sind angewendet'], [c2b, 'Trojaner im LAN erreicht den Angreifer nicht'], [c2, 'Trojaner in Haus B erreicht den Angreifer nicht'], [portal, 'Haus B erreicht das Portal im Internet'], [intra, 'Das LAN erreicht das Intranet'], [login, 'Anmeldung in Haus B funktioniert']]; } },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Übung: Schutzbedarf nach BSI IT-Grundschutz', level: 'Übung', src: null, cmds: [],
    intro: 'Bevor man schützt, muss man wissen, was wie wichtig ist. Stufe die Anwendungen der Klinik nach Vertraulichkeit, Integrität und Verfügbarkeit ein.',
    learn: ['Schutzbedarfskategorien normal, hoch, sehr hoch', 'Schutzziele V, I, A', 'Maximumprinzip'],
    task: 'IT-Sicherheit → ISMS & Grundschutz → „1 · Schutzbedarf“: Alle sechs Anwendungen in allen drei Schutzzielen einstufen. Überlege: Was passiert, wenn die Daten bekannt werden, falsch sind oder fehlen? Schau dir danach an, welchen Schutzbedarf die IT-Systeme erben. Dann „Prüfen“.',
    okMsg: 'Schutzbedarf sauber festgestellt – jetzt weißt du, wo die Kronjuwelen liegen!',
    verify: () => { const I = window.ISMS; if (!I) return [[false, 'ISMS-Modul fehlt']]; const r = I.schutzCheck(), set = r.filter(x => x.set).length, ok = r.filter(x => x.ok).length; const kis = r.filter(x => x.app.id === 'A1' && x.z !== 'v'); return [[set === r.length, `Alle Felder eingestuft (${set}/${r.length})`], [ok >= r.length - 3, `Mindestens ${r.length - 3} passen zur Musterlösung (${ok})`], [kis.every(x => x.ok), 'KIS: Integrität und Verfügbarkeit „sehr hoch“ (Gefahr für Leib und Leben)']]; } },
  { group: 'IT-Sicherheit', preset: 'sicherheit', title: 'Projekt: Basis-Absicherung nach IT-Grundschutz', level: 'Projekt', src: null, cmds: [],
    intro: 'Die Klinik soll die Basis-Absicherung des BSI erreichen. Der Grundschutz-Check zeigt, was fehlt – technische Anforderungen prüft der Simulator selbst.',
    learn: ['IT-Grundschutz-Check (Soll-Ist-Vergleich)', 'Basis-Anforderungen umsetzen', 'Organisatorische Maßnahmen begründen'],
    task: 'IT-Sicherheit → ISMS & Grundschutz → „2 · Grundschutz-Check“, Ansicht „nur Basis“: Alle automatisch geprüften Basis-Anforderungen auf „ja“ bringen (Links „→ beheben“ helfen). Die organisatorischen Basis-Anforderungen bewerten und begründen. Dann „Prüfen“.',
    okMsg: 'Basis-Absicherung erreicht – ein guter erster Schritt Richtung ISO 27001!',
    verify: () => { const I = window.ISMS; if (!I) return [[false, 'ISMS-Modul fehlt']]; const B = I.ALLREQ.filter(r => r.lv === 'B'); const auto = B.filter(r => r.auto && I.reqStatus(r).st !== 'ja'); const man = B.filter(r => !r.auto && !(I.reqStatus(r).st && I.reqStatus(r).info.trim().length >= 5)); const q = I.quote(['B']); return [[!auto.length, `Technische Basis-Anforderungen erfüllt${auto.length ? ' (offen: ' + auto.map(r => r.b.id).join(', ') + ')' : ''}`], [!man.length, `Organisatorische Basis-Anforderungen bewertet und begründet${man.length ? ' (offen: ' + man.map(r => r.b.id).join(', ') + ')' : ''}`], [q.pct >= 90, `Basis-Absicherung mindestens 90 % (jetzt ${q.pct} %)`]]; } },
];
function renderLessons() {
  const box = $('#lessons');
  let grp = null;
  LESSONS.forEach((L, i) => {
    const g = L.group || 'Netzwerk und Windows Server';
    if (g !== grp) { grp = g; box.append(el('h2', { class: 'lesson-group' }, g === 'Firewall' ? '▦ Firewall' : g === 'IT-Sicherheit' ? '🛡 IT-Sicherheit' : g, el('span', { class: 'muted small' }, g === 'Firewall' ? ' · Vorlage „Klinik mit Firewall und DMZ“' : g === 'IT-Sicherheit' ? ' · Vorlage „Sicherheits-Szenario“ · weiter geht es auf der Seite IT-Sicherheit' : ' · Vorlage „Klinik gesamt“'))); }
    box.append(el('article', { class: 'card lesson' + (L.group === 'Firewall' ? ' fwlesson' : L.group === 'IT-Sicherheit' ? ' seclesson' : '') },
    el('div', { class: 'num' }, i + 1), el('h3', {}, L.title), el('p', { class: 'small', style: 'margin:0' }, L.intro),
    el('ul', {}, L.learn.map(x => el('li', {}, x))),
    el('div', { class: 'meta' }, el('span', { class: 'tag' }, L.level), el('button', { class: 'primary', onclick: () => startLesson(L) }, 'Starten'))));
  });
}
function startLesson(L) {
  store.set(KEY_BAK, NET.serialize());
  NET.PRESETS[L.preset || 'klinik']();
  if (L.setup) L.setup();
  S().devices.forEach(d => { d.arp = {}; d.mact = {}; });
  resetSim(); ui.consoles = {}; ui.selLink = null; ui.sel = L.src ? host(L.src).id : null; ui.tab = L.src ? 'console' : 'config';
  A.playing = true; A.speed = 0.75; $('#sim-speed').value = 0.75;
  ui.lesson = { L };
  save(); setTool('select');
  if (location.hash !== '#labor') { history.replaceState(null, '', '#labor'); route(); }
  ui.fitted = false;
  render(); renderInspector();
  requestAnimationFrame(() => { fit(); ui.fitted = true; render(); });
  showLessonBox(L, false);
}
function showLessonBox(L, ran) {
  ui.ticket = null;
  const b = $('#lesson-box'); b.innerHTML = ''; b.hidden = false; b.classList.remove('mini');
  b.append(el('h4', {}, L.title), el('p', { style: 'margin:0' }, L.intro));
  if (!ran) b.append(el('ul', {}, L.learn.map(x => el('li', {}, x))));
  if (L.task && (ran || !L.cmds.length)) b.append(el('p', {}, el('b', {}, 'Deine Aufgabe: '), L.task));
  const acts = el('div', { class: 'acts' });
  if (L.cmds.length && !ran) acts.append(el('button', { class: 'primary', onclick: () => {
    showLessonBox(L, true);
    const d = host(L.src);
    L.cmds.forEach(c => runOnDevice(d, c));
  } }, '▶ Los geht’s'));
  if (L.cmds.length && ran) acts.append(el('button', { onclick: () => { const d = host(L.src); L.cmds.forEach(c => runOnDevice(d, c)); } }, 'Nochmal senden'));
  if (L.verify) acts.append(el('button', { class: 'primary', onclick: () => {
    const res = L.verify(); const ok = res.every(r => r[0]);
    const ul = el('ul', { class: 'issues', style: 'margin-top:8px' }, res.map(([o, t]) => el('li', {}, el('span', { class: 'dot ' + (o ? 'ok' : 'err') }), t)));
    $('.lesson-res', b)?.remove(); b.append(el('div', { class: 'lesson-res' }, ul, ok ? el('p', {}, el('b', {}, L.okMsg || 'Geschafft – alle Prüfungen bestanden!')) : null));
  } }, 'Prüfen'));
  if (L.solution && ran) acts.append(el('button', { onclick: e => { e.target.replaceWith(el('p', { class: 'small', style: 'margin:4px 0 0' }, el('b', {}, 'Lösung: '), L.solution)); } }, 'Lösung zeigen'));
  acts.append(el('button', { onclick: () => { b.hidden = true; ui.lesson = null; } }, 'Schließen'));
  if (store.get(KEY_BAK)) acts.append(el('button', { title: 'Das Netz von vor dem Lernpfad zurückholen', onclick: () => {
    try { NET.load(JSON.parse(store.get(KEY_BAK))); resetSim(); ui.sel = null; ui.consoles = {}; b.hidden = true; ui.lesson = null; changed(); fit(); toast('Vorheriges Netz wiederhergestellt'); } catch { toast('Sicherung nicht lesbar', true); }
  } }, 'Mein Netz zurück'));
  b.append(acts);
}

/* ---------- Startseite und Serverseite ---------- */
const ROLE_NAMES = { adds: 'AD DS', dns: 'DNS', dhcp: 'DHCP', file: 'Dateiserver', print: 'Druckserver', web: 'Webserver' };
function reachable(d) { return !!NET.firstIP(d) && d.ifaces.some((_, i) => NET.linkAt(d.id, i)); }
function renderStatus() {
  const ul = $('#status-list'); ul.innerHTML = '';
  const servers = S().devices.filter(d => d.type === 'server');
  if (!servers.length) ul.append(el('li', {}, el('span', { class: 'dot' }), 'Im Labor ist noch kein Server eingerichtet.'));
  servers.forEach(d => {
    const on = Object.entries(d.services).filter(([, v]) => v.on).map(([k]) => ROLE_NAMES[k]);
    ul.append(el('li', {}, el('span', { class: 'dot ' + (reachable(d) ? 'ok' : 'err') }), el('span', {}, el('b', {}, d.name), ` · ${on.join(', ') || 'keine Rollen'}${reachable(d) ? '' : ' · nicht erreichbar'}`)));
  });
  const iss = NET.check(), err = iss.filter(i => i.level === 'err').length;
  ul.append(el('li', {}, el('span', { class: 'dot ' + (err ? 'err' : iss.length ? 'warn' : 'ok') }), `${S().devices.length} Geräte im Netz · ${err ? err + ' Fehler' : iss.length ? iss.length + ' Hinweise' : 'alles in Ordnung'}`));
}
function renderServers() {
  const box = $('#srv-dynamic'); box.innerHTML = '';
  const servers = S().devices.filter(d => d.type === 'server');
  if (!servers.length) box.append(el('p', { class: 'muted' }, 'Im Labor gibt es noch keinen Server.'));
  servers.forEach(d => {
    const s = d.services, f = d.ifaces[0];
    const rows = [['IP-Adresse', f.ip ? `${f.ip}/${f.prefix} (${d.dhcp ? 'DHCP' : 'statisch'})` : '–'], ['Gateway', d.gw || '–'], ['DNS-Server', d.dns || '–'], ['Domäne', d.domain || 'Arbeitsgruppe']];
    if (s.adds.on) rows.push(['AD DS', s.adds.promoted ? `${s.adds.domain} (${s.adds.netbios}), ${s.adds.dir.users.length} Benutzer, ${s.adds.dir.groups.length} Gruppen, ${s.adds.dir.gpos.length} GPOs` : 'installiert, noch nicht heraufgestuft']);
    if (s.dns.on) rows.push(['DNS-Zonen', s.dns.zones.map(z => `${z.name}: ${z.records.map(r => `${r.name} → ${r.ip}`).join(', ') || 'nur dynamische Einträge'}`).join('\n') || '–']);
    if (s.dhcp.on) rows.push(['DHCP-Bereiche', NET.scopesOf(d, true).map(x => `${x.name}: ${x.start} – ${x.end}${x.active ? '' : ' (inaktiv)'}`).join('\n') || '–'], ['DHCP-Status', `${s.dhcp.authorized ? 'autorisiert' : 'nicht autorisiert'}, ${(d.leases || []).length} Leases`]);
    if (s.file.shares.length) rows.push(['Freigaben', s.file.shares.map(x => `\\\\${d.name}\\${x.name} → ${x.path}`).join('\n')]);
    if (s.print.on) rows.push(['Drucker', s.print.printers.map(x => `${x.name} (${x.ip})${x.shared ? ', freigegeben' : ''}`).join('\n') || '–']);
    if (s.web.on) rows.push(['Webseite', s.web.title]);
    box.append(el('article', { class: 'card' },
      el('div', { class: 'ins-head', html: iconSvg('server', 40) }, el('div', {}, el('b', {}, d.name), el('span', {}, reachable(d) ? 'erreichbar' : 'nicht erreichbar'))),
      el('div', { class: 'roles' }, Object.keys(ROLE_NAMES).map(k => el('span', { class: 'role' + (s[k].on ? '' : ' off') }, ROLE_NAMES[k]))),
      el('table', { class: 'tbl' }, rows.map(([k, v]) => el('tr', {}, el('th', {}, k), el('td', { style: 'white-space:pre-line' }, v)))),
      el('p', { style: 'margin:10px 0 0' }, el('a', { href: '#labor', onclick: () => { ui.sel = d.id; ui.tab = 'services'; setTimeout(() => { renderInspector(); window.SEEPARK.openServer(d); }, 0); } }, 'Serververwaltung öffnen →'))));
  });
  const plan = S().devices.filter(d => d.type !== 'switch');
  box.append(el('article', { class: 'card', style: 'grid-column:1/-1' }, el('h3', { style: 'margin-top:0' }, 'IP-Adressplan (aus dem Labor)'),
    el('div', { style: 'overflow-x:auto' }, el('table', { class: 'tbl' }, el('tr', {}, ['Gerät', 'Typ', 'IP-Adresse(n)', 'Gateway', 'DNS', 'Bezug'].map(h => el('th', {}, h))),
      plan.map(d => el('tr', {}, el('td', {}, d.name), el('td', {}, NET.TYPES[d.type].label), el('td', {}, d.ifaces.filter(f => f.ip).map(f => `${f.ip}/${f.prefix}`).join(', ') || '–'),
        el('td', {}, d.gw || '–'), el('td', {}, d.dns || '–'), el('td', {}, d.type === 'router' ? 'statisch' : d.dhcp ? 'DHCP' : 'statisch')))))));
}

/* ---------- Fehlersuche: Störungstickets ---------- */
const KEY_SOLVED = 'seepark-tickets-geloest';
const solved = () => { try { return JSON.parse(store.get(KEY_SOLVED) || '[]'); } catch { return []; } };
const dirDC = () => NET.dirOf('seepark.local');
const silentRenew = (...names) => names.forEach(n => { const d = host(n); if (d) NET.dhcp(new NET.Sim({ showArp: false }), d); });
function probe(fn) { const snap = NET.serialize(); try { return !!fn(); } catch { return false; } finally { NET.load(JSON.parse(snap)); } }
const qcmd = (dev, line) => { const s = new NET.Sim({ showArp: false }); const d = host(dev); if (!d) throw new Error('Gerät fehlt'); NET.runCommand(s, d, line); return s; };
const boot = dev => { const d = host(dev); if (d && d.dhcp) qcmd(dev, 'ipconfig /renew'); };
const asUser = (dev, user) => { boot(dev); qcmd(dev, 'logout'); qcmd(dev, 'login ' + user); if (host(dev).loggedIn !== user) throw new Error('Anmeldung fehlgeschlagen'); };
const T = {
  ping: (dev, target) => [`${dev} erreicht ${target} (ping)`, () => boot(dev) || qcmd(dev, 'ping ' + target).out.some(l => l.startsWith('Antwort von'))],
  renew: (dev, prefix) => [`${dev} bekommt per DHCP eine Adresse aus ${prefix}x`, () => { qcmd(dev, 'ipconfig /renew'); return host(dev).ifaces[0].ip.startsWith(prefix); }],
  login: (dev, user) => [`${user} kann sich an ${dev} anmelden`, () => { asUser(dev, user); return true; }],
  drive: (dev, user, l) => [`${user} bekommt Laufwerk ${l}: per GPO`, () => { asUser(dev, user); return !!(host(dev).drives || {})[l]; }],
  write: (dev, user, path) => [`${user} kann in ${path} speichern`, () => { asUser(dev, user); return qcmd(dev, `echo test > ${path}\\pruefung.txt`).out.some(l => l.includes('gespeichert')); }],
  deny: (dev, user, path) => [`${user} kommt nicht in ${path}`, () => { asUser(dev, user); return qcmd(dev, 'dir ' + path).out.some(l => /verweigert/.test(l)); }],
  httpFail: (dev, url) => [`${dev} kommt NICHT auf ${url} (soll gesperrt sein)`, () => { boot(dev); return !qcmd(dev, 'start ' + url).out.some(l => l.includes('200 OK')); }],
  noping: (dev, target) => [`${dev} erreicht ${target} NICHT (soll gesperrt sein)`, () => { boot(dev); return !qcmd(dev, 'ping ' + target).out.some(l => l.startsWith('Antwort von')); }],
  print: (dev, user, unc) => [`${user} kann auf ${unc.replace(/\\\\/g, '\\')} drucken`, () => { asUser(dev, user); return qcmd(dev, 'print ' + unc).out.some(l => l.includes('gesendet')); }],
  http: (dev, url) => [`${dev} öffnet ${url}`, () => boot(dev) || qcmd(dev, 'start ' + url).out.some(l => l.includes('200 OK'))],
};
const TICKETS = [
  { id: 't01', level: 1, title: 'Kein Netzwerk an Station 1', focus: 'CL-ST1-01', from: 'Max Becker, Pflege Station 1',
    text: 'Seit dem Umstellen der Möbel im Stationszimmer hat mein PC gar kein Netzwerk mehr. Unten rechts ist ein rotes Kreuz.',
    setup: () => { const d = host('CL-ST1-01'); NET.removeLink(NET.linkAt(d.id, 0).id); },
    tests: [T.ping('CL-ST1-01', '192.168.10.10'), T.login('CL-ST1-01', 'm.becker')],
    hints: ['Schau dir den Plan genau an: Ist CL-ST1-01 mit allem verbunden?', 'Mit dem Werkzeug „Kabel“ verbindest du zwei Geräte.'],
    solution: 'Das Netzwerkkabel von CL-ST1-01 war ab. Mit dem Werkzeug „Kabel“ CL-ST1-01 wieder mit SW-HAUS-A verbinden.' },
  { id: 't02', level: 1, title: 'Station 2 erreicht den Server nicht', focus: 'CL-ST2-01', from: 'Sara Yilmaz, Stationsleitung',
    text: 'Ein Techniker hat meinem PC eine feste Adresse gegeben. Seitdem komme ich an keinen Server mehr. Die anderen PCs in Haus B gehen.',
    setup: () => setStatic('CL-ST2-01', '192.168.20.150', '192.168.20.254', '192.168.10.10'),
    tests: [T.ping('CL-ST2-01', '192.168.10.10'), T.login('CL-ST2-01', 's.yilmaz')],
    hints: ['Vergleiche mit ipconfig /all die Einstellungen von CL-ST2-01 und CL-SL-01.', 'Über welches Gerät verlassen Pakete das Netz 192.168.20.0/24?'],
    solution: 'Das Standardgateway war 192.168.20.254. Richtig ist 192.168.20.1 (RT-01, Gi0/1) – oder DHCP wieder einschalten.' },
  { id: 't03', level: 1, title: 'Intranet geht nicht, Ping auf die IP schon', focus: 'CL-IT-01', from: 'Lena Schulz, IT',
    text: 'Ich habe meinen Rechner zum Testen umkonfiguriert. Jetzt öffnet sich das Intranet nicht mehr, „ping 192.168.10.20“ klappt aber.',
    setup: () => setStatic('CL-IT-01', '192.168.10.150', '192.168.10.1', '8.8.8.8'),
    tests: [T.http('CL-IT-01', 'http://intranet'), T.login('CL-IT-01', 'l.schulz')],
    hints: ['Wenn die IP-Adresse geht, der Name aber nicht – welcher Dienst ist dann zuständig?', 'Probiere nslookup intranet und schau, welchen DNS-Server der PC fragt.'],
    solution: 'Als DNS-Server war 8.8.8.8 eingetragen. Domänen-PCs brauchen den DNS-Server der Domäne: 192.168.10.10.' },
  { id: 't04', level: 2, title: 'Neuer PC bekommt nur 169.254…', focus: 'CL-ST1-01', from: 'Max Becker, Pflege Station 1',
    text: 'Nach dem Neustart steht bei mir eine Adresse mit 169.254 und ich komme nirgendwo hin. In Haus B klappt alles.',
    setup: () => { NET.byName('DC01').services.dhcp.scopes[0].active = false; silentRenew('CL-ST1-01'); },
    tests: [T.renew('CL-ST1-01', '192.168.10.'), T.login('CL-ST1-01', 'm.becker')],
    hints: ['169.254.x.x bedeutet: Kein DHCP-Server hat geantwortet.', 'Schau in der DHCP-Konsole auf DC01 nach dem Bereich für Haus A.'],
    solution: 'Der DHCP-Bereich „Klinik Haus A“ war deaktiviert. In der DHCP-Konsole aktivieren, danach auf dem Client ipconfig /renew.' },
  { id: 't05', level: 2, title: 'Max kann sich nicht anmelden', focus: 'CL-ST1-01', from: 'Max Becker, Pflege Station 1',
    text: 'Seit heute früh kommt bei der Anmeldung: „Ihr Konto wurde deaktiviert“. Ich war nur eine Woche im Urlaub!',
    setup: () => { NET.findUser(dirDC(), 'm.becker').enabled = false; },
    tests: [T.login('CL-ST1-01', 'm.becker'), T.drive('CL-ST1-01', 'm.becker', 'S')],
    hints: ['Wo werden Benutzerkonten verwaltet?', 'Achte auf das Symbol mit dem roten Kreuz in „AD-Benutzer und -Computer“.'],
    solution: 'Das Konto m.becker war deaktiviert. In „AD-Benutzer und -Computer“ → Klinik/Benutzer → Max Becker → „Konto aktivieren“.' },
  { id: 't06', level: 2, title: 'Der Stationsdrucker druckt nicht', focus: 'CL-ST1-01', from: 'Max Becker, Pflege Station 1',
    text: 'Der Drucker wurde gestern vom Hersteller gewartet. Seitdem kommt nichts mehr raus, die Aufträge hängen.',
    setup: () => { host('Stationsdrucker-1').ifaces[0].ip = '192.168.10.55'; },
    tests: [T.print('CL-ST1-01', 'm.becker', '\\\\DC01\\Stationsdrucker-1')],
    hints: ['Unter welcher Adresse erwartet der Druckserver den Drucker? Und welche hat das Gerät wirklich?', 'Druckverwaltung → Drucker → Anschluss vergleichen mit der IP des Druckers im Plan.'],
    solution: 'Der Drucker hatte nach der Wartung die IP 192.168.10.55. Entweder am Drucker wieder 192.168.10.50 eintragen oder in der Druckverwaltung den Drucker auf die neue Adresse umstellen (neu anlegen).' },
  { id: 't07', level: 3, title: 'Neuer PC der Stationsleitung ohne Netz', focus: 'CL-SL-01', from: 'Sara Yilmaz, Stationsleitung',
    text: 'Nach dem Tausch des Routers bekommt der PC im Büro der Stationsleitung keine Adresse mehr. Die anderen PCs in Haus B laufen noch – aber nur, bis sie neu starten.',
    setup: () => { host('RT-01').ifaces[1].helper = ''; silentRenew('CL-SL-01'); },
    tests: [T.renew('CL-SL-01', '192.168.20.'), T.renew('CL-ST2-01', '192.168.20.'), T.login('CL-SL-01', 's.yilmaz')],
    hints: ['In Haus B steht kein DHCP-Server. Wie kommt die Anfrage normalerweise zu DC01?', 'Router geben Broadcasts nicht weiter – außer man trägt etwas an der Schnittstelle ein.'],
    solution: 'Am neuen Router fehlte an Gi0/1 die Helper-Adresse (DHCP-Relay) 192.168.10.10.' },
  { id: 't08', level: 3, title: 'Laufwerk S: ist weg', focus: 'CL-ST1-01', from: 'Max Becker, Pflege Station 1',
    text: 'Seit gestern fehlt bei mir das Laufwerk S:, auch der Stationsdrucker ist weg. Bei meinen Kolleginnen ist alles da. Die IT hat „ein bisschen aufgeräumt“.',
    setup: () => { NET.findUser(dirDC(), 'm.becker').ou = 'cn-users'; },
    tests: [T.drive('CL-ST1-01', 'm.becker', 'S'), T.print('CL-ST1-01', 'm.becker', '\\\\DC01\\Stationsdrucker-1')],
    hints: ['Vergleiche mit gpresult /r: Welche GPOs bekommt Max, welche Sara?', 'GPOs wirken auf die OU, in der das Benutzerkonto liegt.'],
    solution: 'Das Konto m.becker lag im Container „Users“. Dort gelten die GPOs aus Klinik/Benutzer nicht (und Container können keine GPOs haben). Zurück nach Klinik/Benutzer verschieben, dann ab- und anmelden.' },
  { id: 't09', level: 3, title: 'Intranet nicht erreichbar', focus: 'CL-ST2-01', from: 'Pflegedienstleitung',
    text: 'Niemand kommt mehr ins Intranet. Der Webserver INTRA01 läuft aber, sagt die IT.',
    setup: () => { const z = NET.byName('DC01').services.dns.zones[0]; z.records = z.records.filter(r => r.name !== 'intranet'); },
    tests: [T.http('CL-ST2-01', 'http://intranet'), T.http('CL-ST1-01', 'http://intranet')],
    hints: ['Funktioniert start http://INTRA01? Und http://intranet?', '„intranet“ ist nicht der Computername. Woher kennt der Client diesen Namen?'],
    solution: 'Der DNS-Eintrag „intranet → 192.168.10.20“ war gelöscht. Im DNS-Manager in der Zone seepark.local einen neuen Host (A) anlegen.' },
  { id: 't10', level: 4, title: 'Station 2 kommt nicht an ihre Dateien', focus: 'CL-ST2-01', from: 'Sara Yilmaz, Stationsleitung',
    text: 'Ich kann im Ordner von Station 2 nichts mehr speichern. Gleichzeitig hat mir Max erzählt, dass er plötzlich unsere Übergabeprotokolle lesen kann! Das darf nicht sein (Datenschutz).',
    setup: () => { const f = NET.folderByPath(host('DC01'), 'E:\\Abteilungen\\Stationen\\Station 2'); f.acl = [{ who: 'Station 1', right: 'modify', scope: 'all' }]; },
    tests: [T.write('CL-ST2-01', 's.yilmaz', 'S:\\Stationen\\Station 2'), T.deny('CL-ST1-01', 'm.becker', 'S:\\Stationen\\Station 2'), T.write('CL-ST1-01', 'm.becker', 'S:\\Stationen\\Station 1')],
    hints: ['Explorer auf DC01 → Eigenschaften → Sicherheit. Der Reiter „Effektiver Zugriff“ hilft.', 'Vergleiche die Rechte von Station 1 und Station 2. Und: Wer gehört zur Stationsleitung?'],
    solution: 'Beim Kopieren der Rechte wurde für „Station 2“ die Gruppe „Station 1“ eingetragen und die Stationsleitung vergessen. Richtig: Station 2 – Ändern und Stationsleitung – Ändern, „Station 1“ entfernen.' },
  { id: 't11', level: 4, title: 'Nur die IT hat noch S:', focus: 'CL-ST1-01', from: 'Pflegedienstleitung',
    text: 'Seit der Änderung „mehr Sicherheit bei Laufwerken“ hat auf den Stationen niemand mehr S:. In der IT funktioniert alles.',
    setup: () => { dirDC().gpos.find(g => g.id === 'gpo-lw').filter = ['IT']; },
    tests: [T.drive('CL-ST1-01', 'm.becker', 'S'), T.drive('CL-ST2-01', 's.yilmaz', 'S'), T.drive('CL-IT-01', 'l.schulz', 'S')],
    hints: ['gpresult /r zeigt bei Max einen Hinweis auf eine GPO, die nicht angewendet wurde.', 'Gruppenrichtlinienverwaltung → GPO → Reiter Bereich → Sicherheitsfilterung.'],
    solution: 'Die Sicherheitsfilterung der GPO „Laufwerke Abteilungen“ stand nur auf „IT“. Wieder „Authentifizierte Benutzer“ eintragen (und IT entfernen).' },
  { id: 't12', level: 4, title: '„Vertrauensstellung fehlgeschlagen“', focus: 'CL-ST2-01', from: 'Sara Yilmaz, Stationsleitung',
    text: 'Beim Anmelden kommt: „Die Vertrauensstellung zwischen dieser Arbeitsstation und der primären Domäne konnte nicht hergestellt werden.“ Was heißt das?',
    setup: () => { const dir = dirDC(); dir.computers = dir.computers.filter(c => c.name !== 'CL-ST2-01'); },
    tests: [T.login('CL-ST2-01', 's.yilmaz'), T.drive('CL-ST2-01', 's.yilmaz', 'S')],
    hints: ['Jeder Domänen-PC hat ein eigenes Konto im Active Directory. Ist es noch da?', 'Ein gelöschtes Computerkonto lässt sich nicht einfach neu anlegen: Der PC muss die Domäne verlassen und neu beitreten.'],
    solution: 'Das Computerkonto CL-ST2-01 war gelöscht. Auf dem PC: Domäne verlassen (Arbeitsgruppe), dann wieder seepark.local beitreten (Konto aus Domänen-Admins). Danach am besten das Konto nach Klinik/Computer verschieben.' },
  { id: 't13', level: 5, title: 'Montagmorgen-Chaos', focus: 'CL-ST1-01', from: 'Pflegedienstleitung (dringend!)',
    text: 'Nach den Wartungsarbeiten am Wochenende: PCs, die neu gestartet wurden, kommen nicht mehr ins Netz oder können sich nicht anmelden. Ältere PCs laufen noch. Bitte schnell!',
    setup: () => { const s = NET.byName('DC01').services.dhcp; s.authorized = false; s.scopes[0].dns = '192.168.10.1'; silentRenew('CL-ST1-01'); },
    tests: [T.renew('CL-ST1-01', '192.168.10.'), T.login('CL-ST1-01', 'm.becker'), T.http('CL-ST1-01', 'http://intranet')],
    hints: ['Es ist mehr als ein Fehler. Arbeite dich Schicht für Schicht hoch: Adresse → Namensauflösung → Anmeldung.'],
    solution: 'Zwei Fehler: 1. Der DHCP-Server war nicht mehr autorisiert (DHCP-Konsole → Autorisieren). 2. In den Bereichsoptionen stand als DNS-Server der Router 192.168.10.1 statt 192.168.10.10. Danach ipconfig /renew.' },
  { id: 't14', level: 5, title: 'Der neue Admin hat aufgeräumt', focus: 'CL-IT-01', from: 'Lena Schulz, IT',
    text: 'Unser Praktikant hat „die Rechte vereinfacht“. Jetzt kann niemand mehr auf S: speichern – nicht einmal ich im IT-Ordner. Und Sara beschwert sich, dass sie bei Station 1 nicht mehr reinkommt.',
    setup: () => { const dc = host('DC01'); NET.shareOf(dc, 'Abteilungen').perms = [{ who: 'Jeder', right: 'read' }]; NET.folderByPath(dc, 'E:\\Abteilungen\\IT').acl = []; const g = NET.findGroup(dirDC(), 'Stationsleitung'); g.members = g.members.filter(m => m !== 's.yilmaz'); },
    tests: [T.write('CL-IT-01', 'l.schulz', 'S:\\IT'), T.write('CL-ST1-01', 'm.becker', 'S:\\Stationen\\Station 1'), T.write('CL-ST2-01', 's.yilmaz', 'S:\\Stationen\\Station 1'), T.deny('CL-ST1-01', 'm.becker', 'S:\\IT')],
    hints: ['Drei Fehler an drei verschiedenen Stellen: Freigabe, NTFS und Gruppen.'],
    solution: '1. Freigabe „Abteilungen“: wieder Authentifizierte Benutzer – Ändern. 2. Ordner IT: Gruppe IT – Ändern hinzufügen. 3. s.yilmaz wieder in die Gruppe Stationsleitung aufnehmen.' },
  { id: 't15', level: 5, title: 'Haus B ist offline', focus: 'CL-ST2-01', from: 'Haustechnik',
    text: 'Wir haben den Router in Haus B neu konfiguriert, weil der alte kaputt war. Die Konfiguration haben wir „vom Zettel abgetippt“. Seitdem geht in Haus B gar nichts mehr.',
    setup: () => { const rt = host('RT-01'); rt.ifaces[1].ip = '192.168.21.1'; rt.ifaces[1].helper = '192.168.10.11'; silentRenew('CL-ST2-01', 'CL-SL-01'); },
    tests: [T.renew('CL-ST2-01', '192.168.20.'), T.ping('CL-ST2-01', '192.168.10.10'), T.login('CL-ST2-01', 's.yilmaz'), T.renew('CL-SL-01', '192.168.20.')],
    hints: ['Vergleiche die Router-Konfiguration mit dem IP-Plan auf der Seite „Server & Dienste“ und mit den DHCP-Bereichsoptionen.'],
    solution: 'Zwei Tippfehler am Router RT-01, Schnittstelle Gi0/1: IP 192.168.21.1 statt 192.168.20.1 und Helper-Adresse 192.168.10.11 statt 192.168.10.10.' },
  /* ---------- Firewall-Tickets (Vorlage „Klinik mit Firewall und DMZ“) ---------- */
  { id: 'f01', fw: true, preset: 'firewall', level: 2, title: 'Homeoffice: Klinik-Webseite nicht erreichbar', focus: 'HOMEOFFICE', from: 'Pressestelle (arbeitet heute im Homeoffice)',
    text: 'Von zu Hause aus komme ich nicht mehr auf unsere öffentliche Webseite (http://203.0.113.2). Im Haus geht sie. Die IT hat gestern „die Firewall aufgeräumt“.',
    setup: () => { const F = host('FW-01').fw; F.rules = F.rules.filter(r => !(r.descr || '').startsWith('NAT:')); },
    tests: [T.http('HOMEOFFICE', 'http://203.0.113.2'), T.http('CL-ST1-01', 'http://www')],
    hints: ['Schau in der Firewall unter NAT nach: Gibt es die Port-Weiterleitung noch?', 'Eine Port-Weiterleitung übersetzt nur die Adresse. Damit das Paket durchgelassen wird, braucht es zusätzlich eine Regel auf WAN.'],
    solution: 'Die Regel auf WAN fehlte, die den Zugriff auf 192.168.50.10 Port 80 erlaubt. Firewall → Regeln → WAN: Erlauben, TCP, Quelle beliebig, Ziel 192.168.50.10, Port 80 – dann „Änderungen anwenden“.' },
  { id: 'f02', fw: true, preset: 'firewall', level: 2, title: 'Haus B ist abgeschnitten', focus: 'CL-ST2-01', from: 'Sara Yilmaz, Stationsleitung',
    text: 'In Haus B geht seit heute Morgen nichts mehr: keine Anmeldung, kein Laufwerk, kein Internet. Die Netzwerkkabel sind aber alle drin.',
    setup: () => { host('FW-01').fw.rules.find(r => r.descr === 'Haus B darf überallhin').disabled = true; },
    tests: [T.ping('CL-ST2-01', '192.168.10.10'), T.login('CL-ST2-01', 's.yilmaz'), T.http('CL-ST2-01', 'http://portal')],
    hints: ['Schau ins Systemprotokoll der Firewall: Von welcher Schnittstelle kommen die gesperrten Pakete?', 'Prüfe die Regeln auf der Schnittstelle HAUSB. Ist dort etwas ausgeschaltet?'],
    solution: 'Die Regel „Haus B darf überallhin“ auf der Schnittstelle HAUSB war deaktiviert. Haken setzen und „Änderungen anwenden“.' },
  { id: 'f03', fw: true, preset: 'firewall', level: 3, title: 'Datenschutz: Die DMZ kommt ins LAN', focus: 'WEB01', from: 'Datenschutzbeauftragte',
    text: 'Bei einem Test hat der öffentliche Webserver WEB01 unseren Domänencontroller angepingt – und eine Antwort bekommen! Die DMZ darf auf keinen Fall ins LAN. DNS-Anfragen an DC01 und Internet-Zugriff sollen aber weiter gehen.',
    setup: () => { const F = host('FW-01').fw; const a = F.rules.findIndex(r => r.descr === 'DMZ darf nicht ins LAN'), b = F.rules.findIndex(r => r.descr === 'DMZ darf ins Internet'); [F.rules[a], F.rules[b]] = [F.rules[b], F.rules[a]]; },
    tests: [T.noping('WEB01', '192.168.10.10'), T.http('WEB01', 'http://203.0.113.80'), [`WEB01 kann weiter DNS fragen`, () => qcmd('WEB01', 'nslookup portal.seepark.local').out.some(l => l.startsWith('Address:  203'))]],
    hints: ['Regeln werden von oben nach unten geprüft – die erste passende entscheidet.', 'Vergleiche auf der Schnittstelle DMZ, in welcher Reihenfolge „DMZ darf nicht ins LAN“ und „DMZ darf ins Internet“ stehen.'],
    solution: 'Die Regel „DMZ darf ins Internet“ (Ziel beliebig) stand über der Sperrregel und hat deshalb auch das LAN erlaubt. Die Sperrregel „DMZ darf nicht ins LAN“ nach oben schieben (unter die DNS-Regel) und „Änderungen anwenden“.' },
  { id: 'f04', fw: true, preset: 'firewall', level: 3, title: '„Ich habe die Regel doch angelegt!“', focus: 'CL-SL-01', from: 'Lena Schulz, IT',
    text: 'Ich habe für Haus B extra eine neue Regel angelegt, aber es geht immer noch nichts. In der Regelliste steht sie doch!',
    setup: () => { const F = host('FW-01').fw; F.draft = { rules: JSON.parse(JSON.stringify(F.rules)), nat: JSON.parse(JSON.stringify(F.nat)), aliases: JSON.parse(JSON.stringify(F.aliases)) }; F.rules = F.rules.filter(r => r.descr !== 'Haus B darf überallhin'); },
    tests: [T.ping('CL-SL-01', '192.168.10.10'), T.login('CL-SL-01', 's.yilmaz')],
    hints: ['Achte auf Hinweise ganz oben in der Firewall-Weboberfläche.'],
    solution: 'Die Regel war nur gespeichert, aber nicht aktiv: Änderungen an Regeln wirken erst nach „Änderungen anwenden“ (gelbe Leiste oben).' },
  { id: 'f05', fw: true, preset: 'firewall', level: 4, title: 'Kein Internet aus der Klinik', focus: 'CL-ST1-01', from: 'Pflegedienstleitung',
    text: 'Seit dem Firmware-Update der Firewall kommt niemand mehr auf das Gesundheitsportal (http://portal). Intern funktioniert alles, und die Firewall-Regeln sind unverändert.',
    setup: () => { host('FW-01').fw.nat.outbound = 'off'; },
    tests: [T.http('CL-ST1-01', 'http://portal'), T.http('CL-ST2-01', 'http://portal'), T.http('HOMEOFFICE', 'http://203.0.113.2')],
    hints: ['Verfolge ein Paket zum Portal Schritt für Schritt: Mit welcher Absenderadresse kommt es dort an?', 'Private Adressen werden im Internet nicht geroutet. Wer übersetzt sie normalerweise?'],
    solution: 'Das ausgehende NAT war deaktiviert. Firewall → NAT → Ausgehend: „Automatisch“ wählen und „Änderungen anwenden“. Dann wird die interne Absenderadresse durch die WAN-Adresse 203.0.113.2 ersetzt.' },
  { id: 'f06', fw: true, preset: 'firewall', level: 4, title: 'Webseite nach Serverumzug weg', focus: 'HOMEOFFICE', from: 'Pressestelle',
    text: 'Der Webserver WEB01 hat beim Umzug in den neuen Schrank eine neue Adresse bekommen (192.168.50.20). Seitdem ist die Webseite weder von außen noch unter http://www erreichbar. Der Server selbst läuft.',
    setup: () => { host('WEB01').ifaces[0].ip = '192.168.50.20'; },
    tests: [T.http('HOMEOFFICE', 'http://203.0.113.2'), T.http('CL-ST1-01', 'http://www'), T.http('CL-ST2-01', 'http://www')],
    hints: ['Wo überall ist die alte Adresse 192.168.50.10 noch eingetragen? Denk an Firewall (NAT und Regeln) und an DNS.', 'Tipp für die Zukunft: Mit einem Alias muss man eine Adresse nur an einer Stelle ändern.'],
    solution: 'Die alte Adresse steckt an drei Stellen: Port-Weiterleitung (Ziel), WAN-Regel (Ziel) und DNS-Eintrag „www“ auf DC01. Alle drei auf 192.168.50.20 ändern und in der Firewall „Änderungen anwenden“ – oder WEB01 wieder auf 192.168.50.10 setzen.' },
  { id: 'f07', fw: true, preset: 'firewall', level: 5, title: 'Eine Sperre zu viel', focus: 'CL-IT-01', from: 'Lena Schulz, IT',
    text: 'Ich sollte nur verhindern, dass der Stations-PC CL-ST1-01 auf das externe Portal (203.0.113.80) zugreift. Jetzt geht im ganzen LAN nichts mehr nach draußen, und die IT erreicht nicht einmal den Drucker in Haus B.',
    setup: () => { const F = host('FW-01').fw; F.rules.splice(1, 0, NET.fwRule({ iface: 1, action: 'block', src: { type: 'ifnet', iface: 1 }, descr: 'Portal für Station 1 sperren', log: true })); },
    tests: [T.httpFail('CL-ST1-01', 'http://portal'), T.http('CL-IT-01', 'http://portal'), T.ping('CL-IT-01', '192.168.20.50'), T.http('CL-ST1-01', 'http://www')],
    hints: ['Schau dir die neue Regel auf LAN genau an: Was steht bei Quelle und Ziel?', 'Die Sperre soll nur eine Quelle (CL-ST1-01, siehe ipconfig) und nur ein Ziel betreffen. Ein Alias kann helfen.'],
    solution: 'Die Sperrregel galt für das ganze LAN-Netz und jedes Ziel. Richtig: Quelle „Einzelner Host“ 192.168.10.101 (CL-ST1-01), Ziel „Einzelner Host“ 203.0.113.80 – dann „Änderungen anwenden“.' },
  { id: 'f08', fw: true, preset: 'firewall', level: 5, title: 'Haus B nach dem Firewall-Tausch', focus: 'CL-SL-01', from: 'Haustechnik',
    text: 'Die neue Firewall ist da, die Konfiguration wurde übernommen. In Haus B bekommen neu gestartete PCs aber keine Adresse, und wer eine hat, kann sich nicht anmelden. „Ping auf den Server geht doch“, sagt der Techniker.',
    setup: () => { const fw = host('FW-01'); fw.ifaces[2].helper = '192.168.10.100'; fw.fw.rules.find(r => r.descr === 'Haus B darf überallhin').proto = 'ICMP'; silentRenew('CL-SL-01'); },
    tests: [T.renew('CL-SL-01', '192.168.20.'), T.login('CL-ST2-01', 's.yilmaz'), T.http('CL-ST2-01', 'http://intranet')],
    hints: ['Zwei Fehler: einer bei den Schnittstellen der Firewall, einer bei den Regeln.', 'Welche Protokolle braucht eine Anmeldung? (DNS, Kerberos, LDAP, SMB …)'],
    solution: '1. Firewall → Schnittstellen → HAUSB: DHCP-Relay muss auf 192.168.10.10 (DC01) zeigen, nicht auf .100. 2. Die Regel „Haus B darf überallhin“ erlaubte nur ICMP – Protokoll auf „alle“ stellen und „Änderungen anwenden“.' },
];
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const LEVEL_TXT = { 1: 'leicht', 2: 'eher leicht', 3: 'mittel', 4: 'schwer', 5: 'sehr schwer' };
let ticketFilter = 0;
function renderTickets() {
  const box = $('#tickets'); if (!box) return;
  const done = solved();
  const bar = $('#ticket-filter'); bar.innerHTML = '';
  [[0, 'Alle'], [1, '★ leicht'], [2, '★★'], [3, '★★★ mittel'], [4, '★★★★'], [5, '★★★★★ sehr schwer'], ['fw', '▦ Firewall']].forEach(([k, l]) => bar.append(el('button', { class: ticketFilter === k ? 'primary' : '', onclick: () => { ticketFilter = k; renderTickets(); } }, l)));
  bar.append(el('span', { class: 'muted small', style: 'margin-left:auto' }, `${done.length} von ${TICKETS.length} gelöst`));
  box.innerHTML = '';
  TICKETS.filter(t => ticketFilter === 'fw' ? t.fw : (!ticketFilter || t.level === ticketFilter)).forEach((t, i) => box.append(el('article', { class: 'card lesson ticket' + (done.includes(t.id) ? ' solved' : '') },
    el('div', { class: 'tk-head' }, el('span', { class: 'stars', title: LEVEL_TXT[t.level] }, stars(t.level)), done.includes(t.id) ? el('span', { class: 'tag ok' }, '✓ gelöst') : el('span', { class: 'tag' }, `Ticket #24${String(TICKETS.indexOf(t) + 1).padStart(2, '0')}`)),
    el('h3', {}, t.title, t.fw ? el('span', { class: 'tag fwtag' }, 'Firewall') : null), el('p', { class: 'small muted', style: 'margin:0' }, t.from), el('p', { class: 'small' }, `„${t.text}“`),
    el('div', { class: 'meta' }, el('span', { class: 'tag' }, `${t.tests.length} Prüfung${t.tests.length > 1 ? "en" : ""} · ${LEVEL_TXT[t.level]}`), el('button', { class: 'primary', onclick: () => startTicket(t) }, 'Ticket annehmen')))));
}
function startTicket(t) {
  store.set(KEY_BAK, NET.serialize());
  NET.PRESETS[t.preset || 'klinik']();
  t.setup();
  S().devices.forEach(d => { d.arp = {}; d.mact = {}; d.dnsCache = {}; });
  resetSim(); ui.consoles = {}; ui.selLink = null; ui.sel = host(t.focus)?.id || null; ui.tab = 'console';
  A.playing = true; A.speed = 1; $('#sim-speed').value = 1;
  ui.lesson = null; ui.ticket = { t, hint: 0, start: Date.now() };
  save(); setTool('select');
  if (location.hash !== '#labor') { history.replaceState(null, '', '#labor'); route(); }
  ui.fitted = false; render(); renderInspector();
  requestAnimationFrame(() => { fit(); ui.fitted = true; render(); });
  showTicketBox();
}
function showTicketBox(results) {
  const tk = ui.ticket; if (!tk) return;
  const t = tk.t, b = $('#lesson-box'); b.innerHTML = ''; b.hidden = false; b.classList.toggle('mini', !!tk.mini);
  const num = `#24${String(TICKETS.indexOf(t) + 1).padStart(2, '0')}`;
  b.append(el('div', { class: 'tk-head' }, el('b', {}, `Ticket ${num} · `, el('span', { class: 'stars' }, stars(t.level))), el('button', { class: 'x', title: tk.mini ? 'Ausklappen' : 'Einklappen', onclick: () => { tk.mini = !tk.mini; showTicketBox(results); } }, tk.mini ? '▾' : '▴')));
  if (tk.mini) return;
  b.append(el('h4', {}, t.title), el('p', { class: 'small muted', style: 'margin:0' }, `Von: ${t.from}`), el('p', {}, `„${t.text}“`));
  for (let i = 0; i < tk.hint; i++) b.append(el('p', { class: 'small hintline' }, `Tipp ${i + 1}: ${t.hints[i]}`));
  if (results) {
    const ok = results.every(r => r.ok);
    b.append(el('ul', { class: 'issues', style: 'margin:8px 0' }, results.map(r => el('li', {}, el('span', { class: 'dot ' + (r.ok ? 'ok' : 'err') }), r.name))));
    if (ok) {
      const min = Math.max(1, Math.round((Date.now() - tk.start) / 60000));
      b.append(el('p', { class: 'okbox' }, el('b', {}, 'Ticket gelöst! '), `Bearbeitungszeit etwa ${min} Minute${min > 1 ? 'n' : ''}${tk.hint ? `, ${tk.hint} Tipp${tk.hint > 1 ? 's' : ''} genutzt` : ', ohne Tipps'}${tk.showed ? ', Lösung angesehen' : ''}.`));
      const s = solved(); if (!s.includes(t.id)) { s.push(t.id); store.set(KEY_SOLVED, JSON.stringify(s)); }
    }
  }
  if (tk.showed) b.append(el('p', { class: 'small warnbox' }, el('b', {}, 'Lösung: '), t.solution));
  b.append(el('div', { class: 'acts' },
    el('button', { class: 'primary', onclick: () => showTicketBox(t.tests.map(([name, fn]) => ({ name, ok: probe(fn) }))) }, 'Prüfen'),
    tk.hint < t.hints.length ? el('button', { onclick: () => { tk.hint++; showTicketBox(results); } }, `Tipp (${tk.hint + 1}/${t.hints.length})`) : null,
    !tk.showed ? el('button', { onclick: () => { if (confirm('Lösung wirklich anzeigen?')) { tk.showed = true; showTicketBox(results); } } }, 'Lösung') : null,
    el('button', { onclick: () => { b.hidden = true; ui.ticket = null; } }, 'Schließen'),
    el('button', { title: 'Das Netz von vor dem Ticket zurückholen', onclick: () => { try { NET.load(JSON.parse(store.get(KEY_BAK))); resetSim(); ui.sel = null; ui.consoles = {}; b.hidden = true; ui.ticket = null; changed(); fit(); toast('Vorheriges Netz wiederhergestellt'); } catch { toast('Sicherung nicht lesbar', true); } } }, 'Mein Netz zurück')));
}

/* ---------- Wochenaufgabe ---------- */
function renderWeek() {
  const box = $('#week'); if (!box) return;
  box.innerHTML = '';
  const days = NET.weekProgress();
  const all = days.flatMap(d => d.items), done = all.filter(i => i.ok).length;
  box.append(el('div', { class: 'card week-sum' }, el('div', {}, el('b', {}, `${done} von ${all.length} Erfolgskontrollen erfüllt`), el('div', { class: 'pbar big' }, el('div', { style: `width:${Math.round(done / all.length * 100)}%` }))),
    el('div', { class: 'row' }, el('button', { class: 'primary', onclick: () => { if (!confirm('Das aktuelle Labor-Netz wird durch einen frisch installierten Server ersetzt (es wird vorher gesichert). Fortfahren?')) return; store.set(KEY_BAK, NET.serialize()); NET.PRESETS.woche(); resetSim(); ui.sel = NET.state().devices.find(d => d.type === 'server').id; ui.tab = 'services'; ui.consoles = {}; changed(); ui.fitted = false; location.hash = '#labor'; } }, 'Mit frischem Server starten'),
      el('button', { onclick: () => { location.hash = '#labor'; } }, 'Zum Labor'))));
  days.forEach(d => {
    const n = d.items.filter(i => i.ok).length;
    box.append(el('article', { class: 'card' }, el('h3', { style: 'margin-top:0' }, `Tag ${d.day} – ${d.title} `, el('span', { class: 'tag' }, `${n}/${d.items.length}`)),
      el('ul', { class: 'checks' }, d.items.map(i => el('li', { class: i.ok ? 'ok' : '' }, el('span', { class: 'cb' }, i.ok ? '✓' : ''), el('div', {}, i.text, !i.ok && i.hint ? el('small', { class: 'muted' }, i.hint) : null))))));
  });
}

/* ---------- Seitenleiste und Simulationsleiste mit der Maus anpassen ---------- */
const KEY_LAYOUT = 'seepark-layout';
const LAYOUT_DEF = { insp: null, sim: 250, ev: 52 };
function bindResizers() {
  const lab = $('#page-labor'), center = $('.lab-center'), body = $('.sim-body');
  let L = { ...LAYOUT_DEF };
  try { Object.assign(L, JSON.parse(store.get(KEY_LAYOUT) || '{}')); } catch { /* Standard */ }
  const apply = () => {
    if (L.insp) lab.style.setProperty('--insp-w', L.insp + 'px'); else lab.style.removeProperty('--insp-w');
    center.style.setProperty('--sim-h', L.sim + 'px');
    body.style.setProperty('--ev-w', L.ev + '%');
    const insp = $('#inspector'), rz = $('#rz-insp');
    rz.style.left = (lab.getBoundingClientRect().width - insp.getBoundingClientRect().width) + 'px';
    $('#rz-sim').style.top = (center.getBoundingClientRect().height - L.sim) + 'px';
    $('#rz-ev').style.left = L.ev + '%';
    applyView();
  };
  const keep = () => store.set(KEY_LAYOUT, JSON.stringify(L));
  const drag = (el, axis, move) => {
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* ohne Capture */ } el.classList.add('active');
      document.body.classList.add('resizing', 'resizing-' + axis);
      const mv = ev => { move(ev); apply(); };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('active'); document.body.classList.remove('resizing', 'resizing-x', 'resizing-y'); keep(); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  };
  drag($('#rz-insp'), 'x', e => { const r = lab.getBoundingClientRect(); L.insp = Math.round(Math.max(240, Math.min(r.right - e.clientX, r.width - 520, 900))); });
  drag($('#rz-sim'), 'y', e => { const r = center.getBoundingClientRect(); L.sim = Math.round(Math.max(110, Math.min(r.bottom - e.clientY, r.height - 160))); });
  drag($('#rz-ev'), 'x', e => { const r = body.getBoundingClientRect(); L.ev = Math.round(Math.max(20, Math.min(80, (e.clientX - r.left) / r.width * 100))); });
  $('#rz-insp').addEventListener('dblclick', () => { L.insp = null; apply(); keep(); });
  $('#rz-sim').addEventListener('dblclick', () => { L.sim = LAYOUT_DEF.sim; apply(); keep(); });
  $('#rz-ev').addEventListener('dblclick', () => { L.ev = LAYOUT_DEF.ev; apply(); keep(); });
  window.addEventListener('resize', () => { if (!lab.hidden) apply(); });
  window.addEventListener('hashchange', () => setTimeout(() => { if (!lab.hidden) apply(); }, 0));
  apply();
  window.SEEPARK_layout = apply;
}

/* ---------- Start ---------- */
function init() {
  try { const s = store.get(KEY); if (s) NET.load(JSON.parse(s)); else NET.PRESETS.klinik(); }
  catch { NET.PRESETS.klinik(); }
  bindCanvas(); bindLab(); bindSim(); bindResizers(); renderLessons();
  renderInspector(); render(); route();
  window.addEventListener('resize', () => { if (!$('#page-labor').hidden) applyView(); });
}
window.SEEPARK = { ui, A, runOnDevice, startLesson, LESSONS, TICKETS, startTicket, probe, el, toast, changed, render, renderInspector };
init();

})();
