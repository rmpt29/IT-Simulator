'use strict';
/* Klinik am Seepark – Netzwerk-Modell, Windows-Server-Modell und Paket-Simulation (Lernumgebung) */
const NET = (() => {

const TYPES = {
  router:  { label: 'Router',  ports: 4, base: 'RT',  portName: i => 'Gi0/' + i },
  switch:  { label: 'Switch',  ports: 8, base: 'SW',  portName: i => 'Fa0/' + (i + 1) },
  server:  { label: 'Server',  ports: 1, base: 'SRV', portName: () => 'Ethernet' },
  pc:      { label: 'PC',      ports: 1, base: 'CL',  portName: () => 'Ethernet' },
  printer: { label: 'Drucker', ports: 1, base: 'PRN', portName: () => 'Ethernet' },
  firewall: { label: 'Firewall', ports: 4, base: 'FW', portName: i => ['WAN', 'LAN', 'OPT1', 'OPT2'][i] },
};
const COLORS = {
  ARP: '#94a3b8', ICMP: '#8b5cf6', DNS: '#0d9488', DHCP: '#f59e0b', TCP: '#3b82f6',
  HTTP: '#2563eb', SMB: '#16a34a', Kerberos: '#db2777', LDAP: '#0891b2', Druck: '#b45309',
  Angriff: '#dc2626', Scan: '#f43f5e', C2: '#991b1b', Exfil: '#be123c', Syslog: '#ca8a04',
};
const BC = 'FF:FF:FF:FF:FF:FF';
const RIGHTS = { full: 'Vollzugriff', modify: 'Ändern', read: 'Lesen' };
const RANK = { none: 0, read: 2, modify: 3, full: 4 };
const SPECIALS = ['Jeder', 'Authentifizierte Benutzer', 'Benutzer', 'Administratoren', 'SYSTEM', 'ERSTELLER-BESITZER'];

/* Einstellungen, die der Gruppenrichtlinien-Editor kennt */
const GP_SETTINGS = [
  { id: 'pwMin', side: 'c', folder: 'Kennwortrichtlinie', path: 'Computerkonfiguration › Richtlinien › Windows-Einstellungen › Sicherheitseinstellungen › Kontorichtlinien › Kennwortrichtlinie', name: 'Minimale Kennwortlänge', kind: 'number', unit: 'Zeichen', domainOnly: true, help: 'Legt fest, wie viele Zeichen ein Kennwort mindestens haben muss. Kennwortrichtlinien wirken nur, wenn das GPO mit der Domäne verknüpft ist (normalerweise in der Default Domain Policy).' },
  { id: 'pwComplex', side: 'c', folder: 'Kennwortrichtlinie', path: 'Computerkonfiguration › Richtlinien › Windows-Einstellungen › Sicherheitseinstellungen › Kontorichtlinien › Kennwortrichtlinie', name: 'Kennwort muss Komplexitätsvoraussetzungen entsprechen', kind: 'state', domainOnly: true, help: 'Kennwörter müssen Zeichen aus drei von vier Gruppen enthalten (Großbuchstaben, Kleinbuchstaben, Ziffern, Sonderzeichen).' },
  { id: 'pwMaxAge', side: 'c', folder: 'Kennwortrichtlinie', path: 'Computerkonfiguration › Richtlinien › Windows-Einstellungen › Sicherheitseinstellungen › Kontorichtlinien › Kennwortrichtlinie', name: 'Maximales Kennwortalter', kind: 'number', unit: 'Tage', domainOnly: true, help: 'Nach dieser Zeit muss das Kennwort geändert werden. 0 bedeutet: läuft nie ab.' },
  { id: 'lockout', side: 'c', folder: 'Kontosperrungsrichtlinie', path: 'Computerkonfiguration › Richtlinien › Windows-Einstellungen › Sicherheitseinstellungen › Kontorichtlinien › Kontosperrungsrichtlinie', name: 'Kontensperrungsschwelle', kind: 'number', unit: 'ungültige Anmeldeversuche', domainOnly: true, help: 'Nach so vielen Fehlversuchen wird das Konto gesperrt. 0 bedeutet: nie sperren.' },
  { id: 'usbDeny', side: 'c', folder: 'Wechselmedienzugriff', path: 'Computerkonfiguration › Richtlinien › Administrative Vorlagen › System › Wechselmedienzugriff', name: 'Alle Wechselmedienklassen: Jeglichen Zugriff verweigern', kind: 'state', help: 'Sperrt USB-Sticks und andere Wechseldatenträger auf den Computern im Gültigkeitsbereich.' },
  { id: 'saverTimeout', side: 'u', folder: 'Anpassung', path: 'Benutzerkonfiguration › Richtlinien › Administrative Vorlagen › Systemsteuerung › Anpassung', name: 'Zeitlimit für Bildschirmschoner', kind: 'number', unit: 'Sekunden', help: 'Nach so vielen Sekunden ohne Eingabe startet der Bildschirmschoner (z. B. 600 = 10 Minuten).' },
  { id: 'saverSecure', side: 'u', folder: 'Anpassung', path: 'Benutzerkonfiguration › Richtlinien › Administrative Vorlagen › Systemsteuerung › Anpassung', name: 'Kennwortschutz für den Bildschirmschoner', kind: 'state', help: 'Zum Beenden des Bildschirmschoners muss das Kennwort eingegeben werden. Zusammen mit dem Zeitlimit ergibt das die Bildschirmsperre.' },
  { id: 'macroBlock', side: 'u', folder: 'Office-Sicherheit', path: 'Benutzerkonfiguration › Richtlinien › Administrative Vorlagen › Microsoft Office › Sicherheit', name: 'Ausführung von Makros in Office-Dateien aus dem Internet blockieren', kind: 'state', help: 'Makros in Dokumenten aus E-Mails oder dem Internet werden nicht ausgeführt. Das stoppt einen der häufigsten Angriffswege (Phishing mit „Rechnung.docm“).' },
  { id: 'wallpaper', side: 'u', folder: 'Desktop', path: 'Benutzerkonfiguration › Richtlinien › Administrative Vorlagen › Desktop › Desktop', name: 'Desktophintergrund', kind: 'text', placeholder: '\\\\DC01\\Abteilungen\\hintergrund.jpg', help: 'Legt ein einheitliches Hintergrundbild fest. Der Pfad muss für alle Benutzer lesbar sein.' },
];

let S = { devices: [], links: [], zones: [], seq: 1 };
/* Erweiterungspunkte (z. B. für das Modul IT-Sicherheit) */
const HOOKS = {};
const byId = id => S.devices.find(d => d.id === id);
const byName = n => S.devices.find(d => d.name.toLowerCase() === String(n).toLowerCase());
const uid = p => p + (S.seq++);

/* ---------- Adressen ---------- */
function ip2n(s) {
  if (typeof s !== 'string') return null;
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some(x => x > 255)) return null;
  return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
}
const n2ip = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const maskN = p => (p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0);
function parsePrefix(s) {
  s = String(s ?? '').trim();
  if (!s) return null;
  if (/^\/?\d{1,2}$/.test(s)) { const p = +s.replace('/', ''); return p <= 32 ? p : null; }
  const n = ip2n(s); if (n === null) return null;
  let p = 0; while (p < 32 && (n & (0x80000000 >>> p))) p++;
  return maskN(p) === n ? p : null;
}
const maskStr = p => n2ip(maskN(p));
const netOf = (ipn, p) => (ipn & maskN(p)) >>> 0;
const sameNet = (a, b, p) => netOf(a, p) === netOf(b, p);
function mkMac() {
  const b = [0x00, 0x15, 0x5D];
  for (let i = 0; i < 3; i++) b.push(Math.floor(Math.random() * 256));
  return b.map(x => x.toString(16).padStart(2, '0').toUpperCase()).join(':');
}
const eph = () => 49152 + Math.floor(Math.random() * 16000);
const firstIP = d => (d.ifaces.find(f => ip2n(f.ip) !== null) || {}).ip || null;
const hasIP = (d, n) => d.ifaces.some(f => ip2n(f.ip) === n);
const isHost = d => d.type === 'pc' || d.type === 'server' || d.type === 'printer';
const isUp = d => !d || !d.hw || d.hw.up !== false;
const lines = t => String(t || '').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
function parseRoutes(t) {
  return lines(t).map(l => {
    const m = l.match(/^(\d+\.\d+\.\d+\.\d+)\s*\/\s*(\d+)\s+(?:via\s+|über\s+)?(\d+\.\d+\.\d+\.\d+)$/i);
    if (!m) return null;
    const net = ip2n(m[1]), p = +m[2], via = ip2n(m[3]);
    if (net === null || via === null || p > 32) return null;
    return { net: netOf(net, p), p, via };
  }).filter(Boolean);
}

/* ---------- Server-Grundausstattung ---------- */
function defaultServices() {
  return {
    adds:  { on: false, promoted: false, domain: '', netbios: '', level: 'Windows Server 2025', dir: null },
    dns:   { on: false, zones: [] },
    dhcp:  { on: false, authorized: false, scopes: [] },
    file:  { on: false, fsrm: false, shares: [] },
    print: { on: false, printers: [] },
    web:   { on: false, title: 'Willkommen' },
    other: [],
  };
}
const ROOT_ACL = () => [
  { who: 'Administratoren', right: 'full', scope: 'all' }, { who: 'SYSTEM', right: 'full', scope: 'all' },
  { who: 'ERSTELLER-BESITZER', right: 'full', scope: 'all' }, { who: 'Benutzer', right: 'read', scope: 'all' },
];
function serverDefaults(d) {
  d.services = defaultServices();
  d.features = [];
  d.disks = [{ id: uid('disk'), num: 0, size: 60, online: true, init: 'GPT', vols: [{ letter: 'C', label: '', fs: 'NTFS', size: 60 }] }];
  d.folders = [{ id: uid('f'), path: 'C:\\', name: 'C:', parent: null, inherit: false, acl: ROOT_ACL(), files: [] }];
  d.tz = '(UTC+01:00) Amsterdam, Berlin, Bern, Rom, Stockholm, Wien';
  d.rdp = false;
}

/* ---------- Geräte und Kabel ---------- */
function uniqueName(base) {
  let i = 1;
  const name = () => `${base}-${String(i).padStart(2, '0')}`;
  while (S.devices.some(d => d.name.toUpperCase() === name())) i++;
  return name();
}
function makeDevice(type, x, y, o = {}) {
  const T = TYPES[type];
  const d = {
    id: uid('d'), type, x: Math.round(x), y: Math.round(y), name: o.name || uniqueName(T.base),
    ifaces: [], gw: '', dns: '', dhcp: type === 'pc', domain: '', routes: '', arp: {}, mact: {}, leases: [], note: '', dnsCache: {},
  };
  for (let i = 0; i < T.ports; i++) d.ifaces.push({ name: T.portName(i), ip: '', prefix: 24, mac: mkMac(), helper: '' });
  if (type === 'server') serverDefaults(d);
  if (type === 'firewall') fwDefaults(d);
  S.devices.push(d);
  return d;
}
const linkAt = (id, i) => S.links.find(l => (l.a === id && l.ap === i) || (l.b === id && l.bp === i));
const freePort = d => d.ifaces.findIndex((_, i) => !linkAt(d.id, i));
function resetL2() { S.devices.forEach(d => { d.mact = {}; }); }
function connect(a, b, ap, bp) {
  if (a === b) return 'Ein Gerät kann nicht mit sich selbst verbunden werden.';
  if (S.links.some(l => (l.a === a.id && l.b === b.id) || (l.a === b.id && l.b === a.id))) return `${a.name} und ${b.name} sind schon verbunden.`;
  ap = ap ?? freePort(a); bp = bp ?? freePort(b);
  if (ap < 0) return `${a.name} hat keinen freien Port mehr.`;
  if (bp < 0) return `${b.name} hat keinen freien Port mehr.`;
  const l = { id: uid('l'), a: a.id, ap, b: b.id, bp };
  S.links.push(l); resetL2();
  return l;
}
function removeLink(id) { S.links = S.links.filter(l => l.id !== id); resetL2(); }
function removeDevice(id) {
  S.links = S.links.filter(l => l.a !== id && l.b !== id);
  S.devices = S.devices.filter(d => d.id !== id);
  resetL2();
}
function neighbor(dev, idx) {
  const l = linkAt(dev.id, idx); if (!l) return null;
  return l.a === dev.id && l.ap === idx ? { dev: byId(l.b), idx: l.bp } : { dev: byId(l.a), idx: l.ap };
}
function l2Endpoints(dev, idx) {
  const res = [], start = neighbor(dev, idx);
  if (!start) return res;
  const seen = new Set();
  const q = [{ n: start, path: [{ id: dev.id, out: idx }] }];
  while (q.length) {
    const { n, path } = q.shift();
    if (!isUp(n.dev)) continue;
    if (n.dev.type !== 'switch') {
      if (n.dev.id !== dev.id) res.push({ dev: n.dev, idx: n.idx, path: path.concat([{ id: n.dev.id, in: n.idx }]) });
      continue;
    }
    if (seen.has(n.dev.id)) continue;
    seen.add(n.dev.id);
    n.dev.ifaces.forEach((_, i) => {
      if (i === n.idx) return;
      const nb = neighbor(n.dev, i);
      if (nb) q.push({ n: nb, path: path.concat([{ id: n.dev.id, in: n.idx, out: i }]) });
    });
  }
  return res;
}
const reversePath = p => p.slice().reverse().map(h => ({ id: h.id, in: h.out, out: h.in }));
function learnMac(path, mac) {
  path.forEach(h => { const d = byId(h.id); if (d && d.type === 'switch' && h.in != null) d.mact[mac] = d.ifaces[h.in].name; });
}
const switchesIn = path => path.map(h => byId(h.id)).filter(d => d && d.type === 'switch').map(d => d.name);

/* ---------- Active Directory ---------- */
const domainDC = dom => dom ? S.devices.find(x => x.services?.adds?.on && x.services.adds.promoted && x.services.adds.domain.toLowerCase() === String(dom).toLowerCase()) : null;
const dirOf = dom => domainDC(dom)?.services.adds.dir || null;
const netbiosOf = dom => domainDC(dom)?.services.adds.netbios || String(dom || '').split('.')[0].toUpperCase();
function newDir(dcName) {
  return {
    ous: [
      { id: 'cn-users', name: 'Users', parent: null, container: true, builtin: true },
      { id: 'cn-computers', name: 'Computers', parent: null, container: true, builtin: true },
      { id: 'ou-dcs', name: 'Domain Controllers', parent: null, builtin: true, protect: true },
    ],
    users: [{ sam: 'Administrator', first: '', last: '', display: 'Administrator', ou: 'cn-users', enabled: true, builtin: true, desc: 'Vordefiniertes Konto für die Verwaltung der Domäne' }],
    groups: [
      { name: 'Domänen-Admins', ou: 'cn-users', scope: 'Global', type: 'Sicherheit', members: ['Administrator'], builtin: true, desc: 'Administratoren der Domäne' },
      { name: 'Domänen-Benutzer', ou: 'cn-users', scope: 'Global', type: 'Sicherheit', members: [], builtin: true, implicit: true, desc: 'Alle Domänenbenutzer (automatisch)' },
      { name: 'Domänencomputer', ou: 'cn-users', scope: 'Global', type: 'Sicherheit', members: [], builtin: true, implicit: true, desc: 'Alle Arbeitsstationen und Server der Domäne (automatisch)' },
    ],
    computers: [{ name: dcName, ou: 'ou-dcs', dc: true }],
    gpos: [
      { id: 'gpo-ddp', name: 'Default Domain Policy', builtin: true, enabled: true, filter: ['Authentifizierte Benutzer'], set: { pwMin: { on: true, value: 7 }, pwComplex: { on: true }, pwMaxAge: { on: true, value: 42 }, lockout: { on: true, value: 0 } }, drives: [], printers: [] },
      { id: 'gpo-ddcp', name: 'Default Domain Controllers Policy', builtin: true, enabled: true, filter: ['Authentifizierte Benutzer'], set: {}, drives: [], printers: [] },
    ],
    links: { domain: ['gpo-ddp'], 'ou-dcs': ['gpo-ddcp'] },
  };
}
function ouPath(dir, id) { const out = []; let o = dir.ous.find(x => x.id === id); while (o) { out.unshift(o); o = dir.ous.find(x => x.id === o.parent); } return out; }
const ouLabel = (dir, id) => ouPath(dir, id).map(o => o.name).join('/') || '(Domäne)';
function ouByPath(dir, path) { // "Klinik/Benutzer"
  let parent = null, o = null;
  for (const part of path.split('/')) { o = dir.ous.find(x => x.parent === parent && x.name.toLowerCase() === part.toLowerCase()); if (!o) return null; parent = o.id; }
  return o;
}
function addOU(dir, name, parent, protect = true) { const o = { id: uid('ou'), name, parent, protect }; dir.ous.push(o); return o; }
function principalsOfDir(dir, sam) {
  const set = new Set(['jeder']);
  if (!dir || !sam) return set;
  const u = dir.users.find(x => x.sam.toLowerCase() === String(sam).toLowerCase());
  if (!u) return set;
  ['authentifizierte benutzer', 'benutzer', 'domänen-benutzer', u.sam.toLowerCase()].forEach(x => set.add(x));
  let more = true;
  while (more) {
    more = false;
    for (const g of dir.groups) {
      const gn = g.name.toLowerCase();
      if (set.has(gn)) continue;
      if (g.members.some(m => set.has(m.toLowerCase()))) { set.add(gn); more = true; }
    }
  }
  if (set.has('domänen-admins')) set.add('administratoren');
  return set;
}
const findUser = (dir, sam) => dir?.users.find(x => x.sam.toLowerCase() === String(sam || '').toLowerCase());
const findGroup = (dir, n) => dir?.groups.find(x => x.name.toLowerCase() === String(n || '').toLowerCase());
const findComputer = (dir, n) => dir?.computers.find(x => x.name.toLowerCase() === String(n || '').toLowerCase());
function groupMembersOf(dir, sam) { const P = principalsOfDir(dir, sam); return dir.groups.filter(g => P.has(g.name.toLowerCase())).map(g => g.name); }

/* Gruppenrichtlinien auswerten */
function gpoProcess(dir, ouId, side, P, compName) {
  const applied = [], denied = [];
  const chain = ['domain', ...ouPath(dir, ouId).map(o => o.id)];
  for (const cid of chain) {
    for (const id of (dir.links[cid] || []).slice().reverse()) {
      const g = dir.gpos.find(x => x.id === id); if (!g) continue;
      if (!g.enabled) { denied.push({ g, why: 'Deaktiviert' }); continue; }
      const ok = side === 'u' ? g.filter.some(f => P.has(f.toLowerCase()))
        : g.filter.some(f => ['authentifizierte benutzer', 'domänencomputer', String(compName).toLowerCase()].includes(f.toLowerCase()));
      if (!ok) { denied.push({ g, why: 'Verweigert (Sicherheit)' }); continue; }
      applied.push({ g, from: cid });
    }
  }
  return { applied, denied };
}
function gpResult(dir, sam, compName) {
  const u = findUser(dir, sam), c = findComputer(dir, compName);
  const P = principalsOfDir(dir, sam);
  const res = { user: null, comp: null };
  if (c) {
    const r = gpoProcess(dir, c.ou, 'c', P, compName), eff = {};
    r.applied.forEach(({ g, from }) => GP_SETTINGS.filter(s => s.side === 'c').forEach(s => {
      if (g.set[s.id] && (!s.domainOnly || from === 'domain')) eff[s.id] = { ...g.set[s.id], gpo: g.name };
    }));
    res.comp = { ou: ouLabel(dir, c.ou), applied: r.applied.map(a => a.g.name), denied: r.denied.map(d => `${d.g.name} (${d.why})`), eff };
  }
  if (u) {
    const r = gpoProcess(dir, u.ou, 'u', P, compName), eff = {}, drives = {}, printers = {}, skipped = [];
    r.applied.forEach(({ g }) => {
      GP_SETTINGS.filter(s => s.side === 'u').forEach(s => { if (g.set[s.id]) eff[s.id] = { ...g.set[s.id], gpo: g.name }; });
      (g.drives || []).forEach(it => {
        if (it.target && !P.has(it.target.toLowerCase())) { skipped.push(`${it.letter}: ${it.path} (Zielgruppe ${it.target} nicht erfüllt)`); return; }
        if (it.action === 'Löschen') delete drives[it.letter]; else drives[it.letter] = { ...it, gpo: g.name };
      });
      (g.printers || []).forEach(it => {
        if (it.target && !P.has(it.target.toLowerCase())) { skipped.push(`${it.path} (Zielgruppe ${it.target} nicht erfüllt)`); return; }
        if (it.action === 'Löschen') delete printers[it.path.toLowerCase()]; else printers[it.path.toLowerCase()] = { ...it, gpo: g.name };
      });
    });
    res.user = { ou: ouLabel(dir, u.ou), applied: r.applied.map(a => a.g.name), denied: r.denied.map(d => `${d.g.name} (${d.why})`), eff, drives, printers: Object.values(printers), skipped, groups: groupMembersOf(dir, sam) };
  }
  return res;
}

/* ---------- Dateisystem, Freigaben, Rechte ---------- */
const normPath = p => { p = String(p || '').replace(/\//g, '\\').trim(); if (/^[a-z]:$/i.test(p)) p += '\\'; if (p.length > 3) p = p.replace(/\\+$/, ''); return p.replace(/^([a-z]):/, (m, l) => l.toUpperCase() + ':'); };
const folderByPath = (d, p) => (d.folders || []).find(f => f.path.toLowerCase() === normPath(p).toLowerCase());
const folderById = (d, id) => (d.folders || []).find(f => f.id === id);
const childFolders = (d, id) => (d.folders || []).filter(f => f.parent === id).sort((a, b) => a.name.localeCompare(b.name));
function addFolder(d, parent, name) {
  name = String(name || '').trim();
  if (!name || /[\\/:*?"<>|]/.test(name)) return 'Ungültiger Ordnername.';
  const path = parent.path.endsWith('\\') ? parent.path + name : parent.path + '\\' + name;
  if (folderByPath(d, path)) return 'Diesen Ordner gibt es schon.';
  const f = { id: uid('f'), path, name, parent: parent.id, inherit: true, acl: [], files: [] };
  d.folders.push(f); return f;
}
function removeFolder(d, f) {
  const ids = new Set([f.id]); let more = true;
  while (more) { more = false; d.folders.forEach(x => { if (x.parent && ids.has(x.parent) && !ids.has(x.id)) { ids.add(x.id); more = true; } }); }
  d.folders = d.folders.filter(x => !ids.has(x.id));
  if (d.services?.file) d.services.file.shares = d.services.file.shares.filter(s => folderByPath(d, s.path));
}
function acesFor(d, f) {
  const own = f.acl.map(a => ({ ...a, inherited: '' }));
  if (!f.inherit || !f.parent) return own;
  const p = folderById(d, f.parent);
  return own.concat(acesFor(d, p).filter(a => a.scope === 'all').map(a => ({ ...a, inherited: a.inherited || p.path })));
}
function disableInherit(d, f, convert) {
  if (convert) {
    const all = acesFor(d, f), seen = new Set();
    f.acl = all.filter(a => { const k = a.who + a.right + a.scope; if (seen.has(k)) return false; seen.add(k); return true; }).map(({ who, right, scope }) => ({ who, right, scope }));
  }
  f.inherit = false;
}
const maxRight = (aces, P) => aces.reduce((m, a) => (P.has(a.who.toLowerCase()) && RANK[a.right] > RANK[m] ? a.right : m), 'none');
const shareOf = (srv, name) => (srv.services?.file?.shares || []).find(s => s.name.toLowerCase() === String(name).toLowerCase());
/* Effektiver Zugriff eines Benutzers auf \\srv\share\sub */
function access(srv, sam, shareName, sub = '') {
  const dom = srv.domain || (srv.services?.adds?.promoted && srv.services.adds.domain);
  const P = principalsOfDir(dirOf(dom), sam);
  const sh = shareOf(srv, shareName);
  if (!sh) return { err: 'share' };
  const sr = maxRight(sh.perms, P);
  const f = folderByPath(srv, sub ? `${sh.path}\\${sub}` : sh.path);
  if (!f) return { err: 'path', share: sr };
  const nr = maxRight(acesFor(srv, f), P);
  const eff = RANK[sr] < RANK[nr] ? sr : nr;
  return { share: sr, ntfs: nr, eff, folder: f, sh, P };
}
function localAccess(srv, sam, f) { const dom = srv.domain || srv.services?.adds?.domain; return maxRight(acesFor(srv, f), principalsOfDir(dirOf(dom), sam)); }
function addDisk(d, size) { const num = d.disks.length; const k = { id: uid('disk'), num, size: Math.max(1, Math.round(size)), online: false, init: '', vols: [] }; d.disks.push(k); return k; }
const usedLetters = d => new Set(d.disks.flatMap(k => k.vols.map(v => v.letter)).concat(['A', 'B', 'D']));
function addVolume(d, disk, { letter, label, fs, size }) {
  letter = letter.toUpperCase();
  disk.vols.push({ letter, label, fs, size });
  d.folders.push({ id: uid('f'), path: `${letter}:\\`, name: `${letter}:`, parent: null, inherit: false, acl: ROOT_ACL(), files: [] });
}

/* ---------- Routing ---------- */
function connectedIdx(dev, ipn) {
  let best = -1, bp = -1;
  dev.ifaces.forEach((f, i) => { const n = ip2n(f.ip); if (n !== null && sameNet(n, ipn, f.prefix) && f.prefix > bp) { best = i; bp = f.prefix; } });
  return best;
}
function route(dev, dstN) {
  if (isL3(dev)) {
    const c = connectedIdx(dev, dstN);
    if (c >= 0) return { idx: c, nh: dstN, how: `direkt verbunden an ${dev.ifaces[c].name}` };
    const rts = parseRoutes(dev.routes);
    if (dev.type === 'firewall' && ip2n(dev.fw.gwWan) !== null) rts.push({ net: 0, p: 0, via: ip2n(dev.fw.gwWan) });
    for (const r of rts.sort((a, b) => b.p - a.p)) {
      if (sameNet(r.net, dstN, r.p)) {
        const i = connectedIdx(dev, r.via);
        if (i >= 0) return { idx: i, nh: r.via, how: `statische Route ${n2ip(r.net)}/${r.p} über ${n2ip(r.via)}` };
      }
    }
    return { err: `${dev.name} kennt keine Route zu ${n2ip(dstN)}`, expl: `In der Routingtabelle von ${dev.name} gibt es kein passendes Netz. Ein Router verwirft solche Pakete. Lösung: Schnittstelle in diesem Netz konfigurieren oder eine statische Route eintragen.` };
  }
  const f = dev.ifaces[0], ip = ip2n(f.ip);
  if (ip === null) return { err: `${dev.name} hat keine IP-Adresse`, expl: `Ohne IP-Adresse kann ${dev.name} keine IP-Pakete senden. Trage eine Adresse ein oder hole eine per DHCP (ipconfig /renew).` };
  if (sameNet(ip, dstN, f.prefix)) return { idx: 0, nh: dstN, how: 'Ziel im eigenen Netz' };
  if (!isPrivate(f.ip) && isPrivate(n2ip(dstN))) return { err: `${n2ip(dstN)} ist im Internet nicht erreichbar`, expl: `${dev.name} steht „im Internet“. Private Adressen (10.x, 172.16–31.x, 192.168.x) werden dort nicht geroutet. Interne Rechner sind von außen nur über die öffentliche WAN-Adresse der Firewall erreichbar – mit NAT bzw. Port-Weiterleitung.` };
  const gw = ip2n(dev.gw);
  if (gw === null) return { err: `${dev.name} hat kein Standardgateway`, expl: `${n2ip(dstN)} liegt nicht im eigenen Netz ${n2ip(netOf(ip, f.prefix))}/${f.prefix}. Pakete in fremde Netze gehen immer an das Standardgateway (den Router). Das ist hier nicht eingetragen.` };
  if (!sameNet(ip, gw, f.prefix)) return { err: `Gateway ${dev.gw} liegt nicht im eigenen Netz`, expl: `Das Standardgateway muss im selben Netz wie ${dev.name} (${f.ip}/${f.prefix}) liegen, sonst ist es nicht direkt erreichbar.` };
  return { idx: 0, nh: gw, how: `über das Standardgateway ${dev.gw}` };
}

/* ---------- Firewall (angelehnt an pfSense) ---------- */
const isL3 = d => d.type === 'router' || d.type === 'firewall';
const FW_IF = ['WAN', 'LAN', 'OPT1', 'OPT2'];
function fwRule(o) { return Object.assign({ id: uid('r'), iface: 1, action: 'pass', proto: 'any', src: { type: 'any' }, sport: 'any', dst: { type: 'any' }, dport: 'any', descr: '', log: false, disabled: false }, o); }
function fwDefaults(d) {
  d.fw = {
    enabled: true, ifdesc: [...FW_IF], blockPriv: true, blockBogon: false, gwWan: '', webPort: 80,
    rules: [
      fwRule({ iface: 1, proto: 'TCP', dst: { type: 'ifaddr', iface: 1 }, dport: '80,443', descr: 'Anti-Lockout-Regel', system: true }),
      fwRule({ iface: 1, src: { type: 'ifnet', iface: 1 }, descr: 'Standard: LAN-Netz darf überallhin' }),
    ],
    nat: { outbound: 'auto', forwards: [] }, aliases: [], log: [], states: [], natStates: [], seq: 1, draft: null,
  };
}
const fwIfName = (fw, i) => (fw.fw.ifdesc[i] || FW_IF[i]);
const isPrivate = ip => { const n = ip2n(ip); return n !== null && (sameNet(n, ip2n('10.0.0.0'), 8) || sameNet(n, ip2n('172.16.0.0'), 12) || sameNet(n, ip2n('192.168.0.0'), 16)); };
function fwAliasValues(fw, v) { const a = fw.fw.aliases.find(x => x.name.toLowerCase() === String(v || '').toLowerCase()); return a ? a.values : null; }
function ipInList(list, ip) {
  const n = ip2n(ip); if (n === null) return false;
  return list.some(x => { x = String(x).trim(); if (x.includes('/')) { const [a, p] = x.split('/'); const an = ip2n(a); return an !== null && sameNet(an, n, +p); } return x === ip; });
}
function fwAddrMatch(fw, spec, ip) {
  let m = false; const f = spec || { type: 'any' };
  switch (f.type) {
    case 'any': m = true; break;
    case 'host': case 'net': m = ipInList(fwAliasValues(fw, f.value) || [f.value], ip); break;
    case 'ifnet': { const i = fw.ifaces[f.iface], n = ip2n(i?.ip); m = n !== null && ip2n(ip) !== null && sameNet(n, ip2n(ip), i.prefix); break; }
    case 'ifaddr': m = fw.ifaces[f.iface]?.ip === ip; break;
    case 'self': m = fw.ifaces.some(i => i.ip && i.ip === ip); break;
  }
  return f.not ? !m : m;
}
function fwPortMatch(fw, spec, port) {
  spec = String(spec ?? 'any').trim();
  if (!spec || spec === 'any') return true;
  if (port == null) return false;
  const list = fwAliasValues(fw, spec) || spec.split(',');
  return list.some(x => { x = String(x).trim(); if (x.includes('-')) { const [a, b] = x.split('-').map(Number); return port >= a && port <= b; } return +x === +port; });
}
const fwProtoMatch = (rp, p) => rp === 'any' || rp === p || (rp === 'TCP/UDP' && (p === 'TCP' || p === 'UDP'));
function fwRuleMatch(fw, r, p) {
  if (!fwProtoMatch(r.proto, p.proto)) return false;
  if (!fwAddrMatch(fw, r.src, p.srcIP) || !fwAddrMatch(fw, r.dst, p.dstIP)) return false;
  if (r.proto !== 'any' && r.proto !== 'ICMP') { if (!fwPortMatch(fw, r.sport, p.sport) || !fwPortMatch(fw, r.dport, p.dport)) return false; }
  return true;
}
function fwSpecText(fw, s) {
  if (!s || s.type === 'any') return (s?.not ? '!' : '') + 'beliebig';
  const t = s.type === 'ifnet' ? `${fwIfName(fw, s.iface)}-Netz` : s.type === 'ifaddr' ? `${fwIfName(fw, s.iface)}-Adresse` : s.type === 'self' ? 'Diese Firewall' : s.value;
  return (s.not ? '!' : '') + t;
}
function fwRuleText(fw, r) { return `${r.action === 'pass' ? 'Erlauben' : r.action === 'reject' ? 'Ablehnen' : 'Sperren'} ${r.proto} ${fwSpecText(fw, r.src)} → ${fwSpecText(fw, r.dst)}${r.dport && r.dport !== 'any' ? ':' + r.dport : ''}`; }
function fwLog(fw, e) { const F = fw.fw; F.log.push({ n: F.seq++, ...e }); if (F.log.length > 300) F.log.splice(0, F.log.length - 300); }
const portTxt = (ip, port) => port != null ? `${ip}:${port}` : ip;
/* Paket kommt an Schnittstelle inIdx der Firewall an: NAT, Zustände, Regeln */
function fwInbound(sim, fw, inIdx, p) {
  const F = fw.fw, ifn = fwIfName(fw, inIdx);
  if (!F.enabled) return { ok: true };
  let dst = p.dstIP, dport = p.dport;
  if (inIdx === 0 && dst === fw.ifaces[0].ip) {
    const st = F.natStates.find(x => x.proto === p.proto && x.remote === p.srcIP && x.port === p.dport);
    if (st) dst = st.internal;
    else {
      const pf = F.nat.forwards.find(f => !f.disabled && fwProtoMatch(f.proto, p.proto) && fwPortMatch(fw, f.extPort, p.dport));
      if (pf) { dst = pf.target; dport = pf.targetPort ? +pf.targetPort : p.dport; sim.info(fw, 'Port-Weiterleitung (NAT)', `${fw.name} leitet ${portTxt(fw.ifaces[0].ip, p.dport)} an den internen Rechner ${portTxt(dst, dport)} weiter. Das ist eine Port-Weiterleitung: Von außen ist nur die WAN-Adresse sichtbar.`); }
    }
  }
  const q = { ...p, dstIP: dst, dport };
  const block = (rule, why, action = 'block') => {
    fwLog(fw, { act: action, ifn, src: portTxt(q.srcIP, q.sport), dst: portTxt(q.dstIP, q.dport), proto: q.proto, rule });
    sim.fail(fw, `${fw.name} ${action === 'reject' ? 'lehnt' : 'sperrt'} das Paket (${ifn})`, `${why} Das Paket von ${portTxt(q.srcIP, q.sport)} an ${portTxt(q.dstIP, q.dport)} (${q.proto}) kam auf der Schnittstelle ${ifn} an. Firewall-Regeln werden auf der Schnittstelle geprüft, an der das Paket hereinkommt – von oben nach unten, die erste passende Regel gilt.${action === 'reject' ? ' Bei „Ablehnen“ bekommt der Absender sofort eine Absage, bei „Sperren“ wartet er vergeblich.' : ''} Den Eintrag findest du unter Status → Systemprotokoll.`);
    return { ok: false };
  };
  if (inIdx === 0 && F.blockPriv && isPrivate(q.srcIP) && !F.natStates.some(x => x.internal === dst)) return block('Private Netze blockieren', `Auf der WAN-Schnittstelle ist „Private Netze blockieren“ aktiv. Absender aus 10.x, 172.16–31.x und 192.168.x werden verworfen.`);
  const rev = F.states.find(x => x.proto === q.proto && ((x.a === q.srcIP && x.b === q.dstIP && x.ap === q.sport && x.bp === q.dport) || (x.a === q.dstIP && x.b === q.srcIP && x.ap === q.dport && x.bp === q.sport)));
  if (rev) return { ok: true, dstIP: dst, dport };
  const rule = F.rules.find(r => !r.disabled && r.iface === inIdx && fwRuleMatch(fw, r, q));
  if (!rule) return block('Standard-Sperrregel', `Keine Regel auf ${ifn} passt. Ohne passende Regel gilt die Standard-Sperrregel: alles, was nicht ausdrücklich erlaubt ist, wird gesperrt.`);
  if (rule.action !== 'pass') return block(rule.descr || fwRuleText(fw, rule), `Die Regel „${rule.descr || fwRuleText(fw, rule)}“ auf ${ifn} passt und ${rule.action === 'reject' ? 'lehnt das Paket ab' : 'sperrt das Paket'}.`, rule.action);
  F.states.push({ proto: q.proto, a: q.srcIP, ap: q.sport, b: q.dstIP, bp: q.dport, iface: ifn, rule: rule.descr });
  if (F.states.length > 300) F.states.splice(0, F.states.length - 300);
  if (rule.log) fwLog(fw, { act: 'pass', ifn, src: portTxt(q.srcIP, q.sport), dst: portTxt(q.dstIP, q.dport), proto: q.proto, rule: rule.descr || fwRuleText(fw, rule) });
  sim.info(fw, `Firewall erlaubt (${ifn})`, `Die Regel „${rule.descr || fwRuleText(fw, rule)}“ auf ${ifn} erlaubt ${q.proto} von ${portTxt(q.srcIP, q.sport)} an ${portTxt(q.dstIP, q.dport)}. ${fw.name} merkt sich die Verbindung in der Zustandstabelle – die Antwort darf deshalb automatisch zurück, ohne eigene Regel.`);
  return { ok: true, dstIP: dst, dport };
}
function fwOutboundNat(fw, outIdx, p) {
  const F = fw.fw;
  if (!F.enabled || outIdx !== 0 || F.nat.outbound !== 'auto' || !fw.ifaces[0].ip) return null;
  const sN = ip2n(p.srcIP);
  const internal = fw.ifaces.some((f, i) => i > 0 && ip2n(f.ip) !== null && sN !== null && sameNet(ip2n(f.ip), sN, f.prefix));
  if (!internal) return null;
  if (!F.natStates.some(x => x.proto === p.proto && x.remote === p.dstIP && x.port === p.sport && x.internal === p.srcIP)) F.natStates.push({ proto: p.proto, remote: p.dstIP, port: p.sport, internal: p.srcIP });
  if (F.natStates.length > 300) F.natStates.splice(0, F.natStates.length - 300);
  return fw.ifaces[0].ip;
}

/* ---------- Simulation ---------- */
class Sim {
  constructor(o = {}) { this.ev = []; this.out = []; this.showArp = o.showArp !== false; this.failed = false; }
  frame(e) {
    e.kind = 'frame'; e.color = COLORS[e.proto] || '#64748b';
    e.fromName = e.from?.name || ''; e.toName = e.to?.name || (e.broadcast ? 'alle' : '');
    e.from = e.from?.id; e.to = e.to?.id;
    this.ev.push(e); return e;
  }
  info(dev, title, expl) { this.ev.push({ kind: 'info', at: dev?.id, fromName: dev?.name || '', title, expl, proto: 'Info', color: '#0e7490' }); }
  fail(dev, title, expl) { this.ev.push({ kind: 'fail', at: dev?.id, fromName: dev?.name || '', title, expl, proto: 'Fehler', color: '#dc2626' }); this.failed = true; this.lastError = title; }
  print(...l) { this.out.push(...l); }
}

function arp(sim, dev, idx, nhN, dstN) {
  const nh = n2ip(nhN), f = dev.ifaces[idx], nb = neighbor(dev, idx);
  if (!nb) { sim.fail(dev, `${dev.name}: Port ${f.name} ist nicht verbunden`, `An diesem Anschluss steckt kein Kabel. Verbinde ${dev.name} mit dem Werkzeug „Kabel“ mit einem Switch oder Router.`); return null; }
  const eps = l2Endpoints(dev, idx);
  const tgt = eps.find(e => e.dev.ifaces[e.idx].ip === nh);
  if (tgt && dev.arp[nh] === tgt.dev.ifaces[tgt.idx].mac) return tgt;
  const viaGw = nhN !== dstN ? ` Das eigentliche Ziel ${n2ip(dstN)} liegt in einem anderen Netz, deshalb wird die MAC-Adresse des nächsten Routers (${nh}) gesucht.` : '';
  const paths = eps.length ? eps.map(e => e.path) : [[{ id: dev.id, out: idx }, { id: nb.dev.id, in: nb.idx }]];
  if (sim.showArp) sim.frame({
    paths, proto: 'ARP', from: dev, broadcast: true,
    title: `ARP-Anfrage: Wer hat ${nh}?`,
    expl: `${dev.name} kennt die MAC-Adresse zu ${nh} noch nicht.${viaGw} Es fragt deshalb per Broadcast (Ziel-MAC ${BC}) im eigenen Netzsegment. Switches verteilen Broadcasts an alle Ports, Router geben sie nicht weiter.`,
    layers: { l2: { src: f.mac, dst: BC, type: '0x0806 (ARP)' }, l7: `ARP Request: Wer hat ${nh}? Bitte an ${f.ip || '0.0.0.0'} (${f.mac}) antworten.` },
  });
  paths.forEach(p => learnMac(p, f.mac));
  if (!tgt) {
    sim.fail(dev, `Keine ARP-Antwort für ${nh}`, `Kein Gerät im selben Netzsegment hat die Adresse ${nh}. Mögliche Ursachen: falsche IP-Adresse oder falsches Gateway eingetragen, Gerät nicht verkabelt oder in einem anderen Netz.`);
    return null;
  }
  const tf = tgt.dev.ifaces[tgt.idx], back = reversePath(tgt.path);
  if (sim.showArp) sim.frame({
    paths: [back], proto: 'ARP', from: tgt.dev, to: dev,
    title: `ARP-Antwort: ${nh} hat ${tf.mac}`,
    expl: `${tgt.dev.name} erkennt seine eigene Adresse und antwortet direkt (Unicast) mit seiner MAC-Adresse. ${dev.name} speichert die Zuordnung ${nh} → ${tf.mac} im ARP-Cache und muss beim nächsten Mal nicht mehr fragen.`,
    layers: { l2: { src: tf.mac, dst: f.mac, type: '0x0806 (ARP)' }, l7: `ARP Reply: ${nh} ist ${tf.mac}` },
  });
  learnMac(back, tf.mac);
  dev.arp[nh] = tf.mac;
  if (f.ip) tgt.dev.arp[f.ip] = f.mac;
  return tgt;
}

function ipSend(sim, src, dstIP, pkt) {
  let dstN = ip2n(dstIP);
  if (dstN === null) { sim.fail(src, `Ungültige Zieladresse „${dstIP}“`, 'Eine IPv4-Adresse besteht aus vier Zahlen von 0 bis 255, getrennt durch Punkte.'); return { ok: false }; }
  if (!isUp(src)) { sim.fail(src, `${src.name} ist ausgeschaltet`, `${src.name} hat keinen Strom, ist ausgeschaltet oder startet nicht (Hardware-Werkstatt). Ein ausgeschaltetes Gerät sendet nichts.`); return { ok: false }; }
  if (src.sec?.isolated && !pkt.allowIsolated) { sim.fail(src, `${src.name} ist isoliert`, `${src.name} wurde vom Blue Team vom Netz isoliert (EDR). Nur die Verbindung zur Sicherheitskonsole bleibt bestehen. Erst nach der Bereinigung wieder freigeben.`); return { ok: false }; }
  let cur = src, ttl = isL3(src) ? 255 : 128, srcIP = pkt.srcIP, first = true;
  const trail = [];
  for (let n = 0; n < 24; n++) {
    if (hasIP(cur, dstN)) {
      if (cur !== src && cur.sec?.isolated) { sim.fail(cur, `${cur.name} ist isoliert`, `${cur.name} wurde vom Netz isoliert und nimmt keine Pakete an.`); return { ok: false }; }
      return { ok: true, dev: cur, ttl, trail, srcSeen: srcIP || firstIP(src) };
    }
    if (!first) {
      if (!isL3(cur)) { sim.fail(cur, `${cur.name} leitet keine Pakete weiter`, `Das Paket für ${dstIP} ist bei ${cur.name} gelandet, weil es als Gateway eingetragen ist. ${cur.name} ist aber kein Router und verwirft es. Prüfe das Standardgateway des Absenders.`); return { ok: false }; }
      ttl--;
      if (ttl <= 0) { sim.fail(cur, 'TTL abgelaufen', 'Das Paket ist zu oft weitergeleitet worden (Routing-Schleife?) und wird verworfen.'); return { ok: false }; }
    }
    const r = route(cur, dstN);
    if (r.err) { sim.fail(cur, r.err, r.expl); return { ok: false, err: r.err }; }
    if (first && !srcIP) srcIP = cur.ifaces[r.idx].ip;
    let natTxt = '';
    if (cur.type === 'firewall' && !first) {
      const nsrc = fwOutboundNat(cur, r.idx, { proto: pkt.proto, srcIP, dstIP, sport: pkt.sport });
      if (nsrc) { natTxt = ` NAT (ausgehend): ${cur.name} ersetzt die Absenderadresse ${srcIP} durch seine WAN-Adresse ${nsrc}. So sieht das Ziel nur die Firewall, und die Antwort findet zurück.`; srcIP = nsrc; }
    }
    const tgt = arp(sim, cur, r.idx, r.nh, dstN);
    if (!tgt) return { ok: false };
    const f = cur.ifaces[r.idx], tf = tgt.dev.ifaces[tgt.idx];
    learnMac(tgt.path, f.mac);
    const sws = switchesIn(tgt.path);
    const swTxt = sws.length ? ` ${sws.join(' und ')} ${sws.length > 1 ? 'schauen' : 'schaut'} in die MAC-Tabelle und ${sws.length > 1 ? 'leiten' : 'leitet'} den Rahmen nur an den passenden Port weiter.` : '';
    const expl = first
      ? (pkt.expl || '') + (r.nh !== dstN ? ` Das Ziel liegt in einem anderen Netz, deshalb geht der Rahmen zuerst an das Gateway (${n2ip(r.nh)}).` : '') + swTxt
      : `${cur.name} empfängt das Paket, sieht die Ziel-IP ${dstIP} und findet in seiner Routingtabelle: ${r.how}. Er verringert die TTL um 1 (jetzt ${ttl}) und baut einen neuen Ethernet-Rahmen: Quell-MAC ${f.mac} (eigener Port ${f.name}), Ziel-MAC ${tf.mac}. ${natTxt ? '' : ' Die IP-Adressen bleiben unverändert.'}${natTxt}${swTxt}`;
    sim.frame({
      paths: [tgt.path], proto: pkt.app || pkt.proto, from: cur, to: tgt.dev,
      title: first ? pkt.title : `${cur.name} leitet weiter: ${pkt.title}`, expl,
      layers: {
        l2: { src: f.mac, dst: tf.mac, type: '0x0800 (IPv4)' },
        l3: { src: srcIP, dst: dstIP, ttl, proto: pkt.proto },
        l4: pkt.proto === 'ICMP' ? null : { proto: pkt.proto, sport: pkt.sport, dport: pkt.dport, flags: pkt.flags || '' },
        l7: pkt.info || '',
      },
    });
    trail.push({ dev: tgt.dev, ip: tf.ip });
    cur = tgt.dev; first = false;
    if (cur.type === 'firewall') {
      /* IDS/IPS (z. B. Suricata) sitzt auf der Schnittstelle vor dem Paketfilter und sieht auch Pakete, die die Firewall später sperrt */
      if (HOOKS.inspect && HOOKS.inspect(sim, cur, tgt.idx, pkt, srcIP, dstIP) === 'drop') return { ok: false, blocked: true, ips: true };
      const res = fwInbound(sim, cur, tgt.idx, { srcIP, dstIP, proto: pkt.proto, sport: pkt.sport, dport: pkt.dport });
      if (!res.ok) return { ok: false, blocked: true };
      if (res.dstIP && res.dstIP !== dstIP) { dstIP = res.dstIP; dstN = ip2n(dstIP); }
      if (res.dport != null && res.dport !== pkt.dport) pkt = { ...pkt, dport: res.dport };
    }
  }
  sim.fail(cur, 'Zu viele Weiterleitungen', 'Das Paket kreist im Netz. Prüfe die statischen Routen.');
  return { ok: false };
}

function portOpen(dev, port) {
  const s = dev.services || {};
  if (dev.sec?.dos && (port === 80 || port === 443)) return false;
  if (dev.role === 'attacker' && [80, 443, 53, 4444].includes(port)) return true;
  if (port === 3389) return !!dev.rdp;
  switch (port) {
    case 53: return !!s.dns?.on;
    case 80: return !!s.web?.on || dev.type === 'firewall';
    case 88: case 389: return !!(s.adds?.on && s.adds.promoted);
    case 445: return dev.type === 'server';
    case 9100: return dev.type === 'printer';
    case 443: return dev.type === 'firewall';
    case 67: return !!s.dhcp?.on;
  }
  return false;
}
const SERVICE_OF = { 53: 'DNS-Server', 80: 'Webserver', 88: 'Kerberos (Domänencontroller)', 389: 'LDAP (Domänencontroller)', 445: 'Datei- oder Druckserver (SMB)', 9100: 'Druckdienst' };

function tcpConnect(sim, src, dstIP, dport, label) {
  const sport = eph();
  let r = ipSend(sim, src, dstIP, { proto: 'TCP', sport, dport, flags: 'SYN', app: 'TCP', title: `TCP SYN an Port ${dport} (${label})`,
    expl: `Verbindungsaufbau, Schritt 1 von 3 (3-Wege-Handshake): ${src.name} fragt bei ${dstIP} an, ob auf Port ${dport} ein Dienst lauscht.`, info: 'SYN' });
  if (!r.ok) return null;
  const srv = r.dev, srcIP = r.srcSeen || firstIP(src);
  if (!portOpen(srv, dport)) {
    ipSend(sim, srv, srcIP, { proto: 'TCP', sport: dport, dport: sport, flags: 'RST', app: 'TCP', title: `TCP RST: Port ${dport} geschlossen`,
      expl: `Auf ${srv.name} läuft kein Dienst auf Port ${dport}. Der Rechner lehnt die Verbindung mit RST ab.`, info: 'RST, ACK' });
    sim.fail(src, `Port ${dport} auf ${srv.name} ist geschlossen`, `Auf ${srv.name} ist kein ${SERVICE_OF[dport] || 'passender Dienst'} aktiv. Installiere bzw. konfiguriere die Rolle in der Serververwaltung.`);
    return null;
  }
  r = ipSend(sim, srv, srcIP, { proto: 'TCP', sport: dport, dport: sport, flags: 'SYN, ACK', app: 'TCP', title: 'TCP SYN-ACK',
    expl: `Schritt 2 von 3: ${srv.name} bestätigt, dass Port ${dport} offen ist, und schickt ein eigenes SYN zurück.`, info: 'SYN, ACK' });
  if (!r.ok) return null;
  r = ipSend(sim, src, dstIP, { proto: 'TCP', sport, dport, flags: 'ACK', app: 'TCP', title: 'TCP ACK – Verbindung steht',
    expl: `Schritt 3 von 3: ${src.name} bestätigt. Die TCP-Verbindung ist aufgebaut, jetzt können Daten fließen.`, info: 'ACK' });
  if (!r.ok) return null;
  return { srv, sport, srcIP };
}

/* ---------- DNS ---------- */
const memberZone = x => (x.domain || x.dhcpDomain || '').toLowerCase();
function dnsAnswer(srv, q) {
  q = q.toLowerCase().replace(/\.$/, '');
  const zones = srv.services?.dns?.on ? srv.services.dns.zones : [];
  if (q.startsWith('_ldap._tcp.dc._msdcs.')) {
    const dom = q.slice('_ldap._tcp.dc._msdcs.'.length);
    if (!zones.some(z => z.name.toLowerCase() === dom)) return null;
    const dc = domainDC(dom);
    return dc && firstIP(dc) ? { ip: firstIP(dc), name: `${dc.name.toLowerCase()}.${dom}`, srv: true } : null;
  }
  const z = zones.filter(z => q === z.name.toLowerCase() || q.endsWith('.' + z.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0];
  if (!z) return null;
  const zn = z.name.toLowerCase(), rel = q === zn ? '' : q.slice(0, -(zn.length + 1));
  if (!rel) { const dc = domainDC(zn); return dc && firstIP(dc) ? { ip: firstIP(dc), name: q } : null; }
  const r = z.records.find(x => x.name.toLowerCase() === rel); if (r) return { ip: r.ip, name: q };
  if (z.dynamic !== false) {
    const d = S.devices.find(x => isHost(x) && x.name.toLowerCase() === rel && firstIP(x) && memberZone(x) === zn);
    if (d) return { ip: firstIP(d), name: q, dyn: true };
  }
  return null;
}
function dynamicRecords(z) { return z.dynamic === false ? [] : S.devices.filter(x => isHost(x) && firstIP(x) && memberZone(x) === z.name.toLowerCase()).map(x => ({ name: x.name.toLowerCase(), ip: firstIP(x) })); }
const suffixOf = dev => dev.domain || dev.dhcpDomain || '';
function dnsLookup(sim, src, name, o = {}) {
  if (ip2n(name) !== null) return { ip: name, fq: name };
  const sfx = suffixOf(src);
  const fq = (name.includes('.') || !sfx ? name : `${name}.${sfx}`).toLowerCase();
  src.dnsCache = src.dnsCache || {};
  if (!o.srv && !o.nocache && src.dnsCache[fq]) return { ip: src.dnsCache[fq], fq, cached: true };
  if (ip2n(src.dns) === null) { sim.fail(src, 'Kein DNS-Server eingetragen', `${src.name} kann den Namen „${name}“ nicht in eine IP-Adresse übersetzen, weil kein DNS-Server eingetragen ist. Bei DHCP kommt er aus den Bereichsoptionen, sonst in der IPv4-Konfiguration eintragen.`); return null; }
  const sport = eph();
  const r = ipSend(sim, src, src.dns, { proto: 'UDP', sport, dport: 53, app: 'DNS', title: o.title || `DNS-Anfrage: ${fq}?`,
    expl: o.expl || `${src.name} kennt nur den Namen „${name}“. Es fragt seinen DNS-Server ${src.dns} nach der IP-Adresse (UDP, Port 53).`,
    info: `Standard query ${o.srv ? 'SRV' : 'A'} ${fq}` });
  if (!r.ok) return null;
  const srv = r.dev;
  if (!srv.services?.dns?.on) { sim.fail(srv, `${srv.name} ist kein DNS-Server`, `Unter ${src.dns} läuft kein DNS-Dienst. Prüfe den eingetragenen DNS-Server oder installiere die Rolle DNS-Server.`); return null; }
  const ans = dnsAnswer(srv, fq);
  const r2 = ipSend(sim, srv, r.srcSeen || firstIP(src), { proto: 'UDP', sport: 53, dport: sport, app: 'DNS',
    title: ans ? `DNS-Antwort: ${fq} = ${ans.ip}` : `DNS-Antwort: ${fq} unbekannt`,
    expl: ans ? `${srv.name} findet den Eintrag in seiner Zone und antwortet mit ${ans.ip}.${ans.srv ? ' Der SRV-Eintrag verrät, welcher Server Domänencontroller ist. Diesen Eintrag legt das Heraufstufen zum Domänencontroller automatisch an.' : ''}${ans.dyn ? ' Der Eintrag wurde dynamisch angelegt: Domänen-PCs registrieren sich selbst im DNS.' : ''}` : `${srv.name} hat keinen Eintrag für ${fq} und antwortet mit „Name nicht gefunden“ (NXDOMAIN).`,
    info: ans ? `Standard query response ${o.srv ? 'SRV' : 'A'} ${ans.ip}` : 'Standard query response: No such name' });
  if (!r2.ok) return null;
  if (!ans) { sim.fail(src, `Name „${fq}“ nicht gefunden`, o.srv ? `Der DNS-Server kennt keinen Domänencontroller für diese Domäne. Ist ${src.dns} der DNS-Server der Domäne, und ist der Server heraufgestuft?` : 'Der DNS-Server kennt diesen Namen nicht. Lege einen Host-Eintrag (A) im DNS-Manager an oder prüfe die Schreibweise.'); return null; }
  if (!o.srv) src.dnsCache[fq] = ans.ip;
  return { ip: ans.ip, fq, server: srv };
}

/* ---------- DHCP ---------- */
function scopesOf(dev, all) {
  return (dev.services?.dhcp?.scopes || []).filter(s => all || s.active).map(s => ({ ...s, startN: ip2n(s.start), endN: ip2n(s.end) })).filter(s => s.startN !== null && s.endN !== null && s.endN >= s.startN);
}
function dhcpAllowed(d) {
  if (!d.services?.dhcp?.on) return { ok: false, why: `${d.name} hat keinen DHCP-Dienst.` };
  const anyDC = S.devices.some(x => x.services?.adds?.promoted);
  const inDomain = d.domain && domainDC(d.domain);
  if ((inDomain || anyDC) && !d.services.dhcp.authorized) return { ok: false, why: `Der DHCP-Server ${d.name} ist nicht in Active Directory autorisiert und verteilt deshalb keine Adressen. Lösung: im Server-Manager „DHCP-Konfiguration abschließen“ oder in der DHCP-Konsole „Autorisieren“.` };
  return { ok: true };
}
function allocate(srv, sc, client) {
  const mac = client.ifaces[0].mac;
  srv.leases = srv.leases || [];
  let l = srv.leases.find(x => x.mac === mac && sameNet(ip2n(x.ip), sc.startN, sc.prefix));
  if (l) { l.name = client.name; return l; }
  const used = new Set();
  S.devices.forEach(d => d.ifaces.forEach(f => { if (d !== client) { const n = ip2n(f.ip); if (n !== null) used.add(n); } }));
  srv.leases.forEach(x => used.add(ip2n(x.ip)));
  for (let n = sc.startN; n <= sc.endN; n++) if (!used.has(n)) { l = { ip: n2ip(n), mac, name: client.name, scope: sc.name }; srv.leases.push(l); return l; }
  return null;
}
function release(client) {
  const mac = client.ifaces[0].mac;
  S.devices.forEach(d => { if (d.leases) d.leases = d.leases.filter(l => l.mac !== mac); });
  client.ifaces[0].ip = ''; client.gw = ''; client.dns = ''; client.dhcpDomain = ''; client.dhcpServer = ''; client.dnsCache = {};
}
function dhcp(sim, client) {
  const f = client.ifaces[0];
  if (!neighbor(client, 0)) { sim.fail(client, 'Netzwerkkabel nicht angeschlossen', `${client.name} ist mit keinem Gerät verbunden.`); return false; }
  f.ip = ''; client.dnsCache = {};
  const xid = '0x' + Math.floor(Math.random() * 0xFFFFFFF).toString(16);
  const eps = l2Endpoints(client, 0);
  const bpaths = eps.length ? eps.map(e => e.path) : [[{ id: client.id, out: 0 }, { id: neighbor(client, 0).dev.id }]];
  const bcastLayers = (l7) => ({ l2: { src: f.mac, dst: BC, type: '0x0800 (IPv4)' }, l3: { src: '0.0.0.0', dst: '255.255.255.255', ttl: 128, proto: 'UDP' }, l4: { proto: 'UDP', sport: 68, dport: 67 }, l7 });
  sim.frame({ paths: bpaths, proto: 'DHCP', from: client, broadcast: true, title: 'DHCP Discover (Broadcast)',
    expl: `${client.name} hat noch keine IP-Adresse. Es ruft deshalb per Broadcast an alle (Ziel-MAC ${BC}, Ziel-IP 255.255.255.255): „Gibt es hier einen DHCP-Server?“ Als Absender-IP nutzt es 0.0.0.0.`,
    layers: bcastLayers(`DHCP Discover, Transaktions-ID ${xid}, Client-MAC ${f.mac}, Hostname ${client.name}`) });
  bpaths.forEach(p => learnMac(p, f.mac));
  let srv = null, scope = null, srvEp = null, relay = null, refused = null;
  for (const e of eps) {
    const d = e.dev;
    if (d.type === 'server' && d.services.dhcp.on) {
      const sIp = ip2n(firstIP(d) || '');
      const sc = sIp !== null && scopesOf(d).find(s => sameNet(s.startN, sIp, s.prefix));
      if (!sc) continue;
      const al = dhcpAllowed(d);
      if (!al.ok) { refused = { d, why: al.why }; continue; }
      srv = d; scope = sc; srvEp = e; break;
    }
  }
  if (!srv) for (const e of eps) if (isL3(e.dev)) { const rf = e.dev.ifaces[e.idx]; if (rf.helper && ip2n(rf.ip) !== null) { relay = { dev: e.dev, idx: e.idx, ep: e }; break; } }
  const apipa = () => { f.ip = `169.254.${1 + Math.floor(Math.random() * 253)}.${1 + Math.floor(Math.random() * 253)}`; f.prefix = 16; client.gw = ''; client.dns = ''; client.dhcpDomain = ''; };
  if (!srv && !relay) {
    if (refused) sim.fail(refused.d, 'DHCP-Server nicht autorisiert', refused.why);
    else sim.fail(client, 'Kein DHCP-Server antwortet', `Im Netzsegment von ${client.name} gibt es keinen DHCP-Server mit aktivem, passendem Bereich, und kein Router leitet die Anfrage weiter (DHCP-Relay bzw. „IP-Helper“). Windows gibt sich dann selbst eine APIPA-Adresse 169.254.x.x, mit der es nur eingeschränkt arbeiten kann.`);
    apipa(); return false;
  }
  let lease, giaddr = null;
  const cliLayers = (srcIP, l7, srcMac) => ({ l2: { src: srcMac, dst: f.mac, type: '0x0800 (IPv4)' }, l3: { src: srcIP, dst: lease.ip, ttl: 128, proto: 'UDP' }, l4: { proto: 'UDP', sport: 67, dport: 68 }, l7 });
  if (srv) {
    lease = allocate(srv, scope, client);
    if (!lease) { sim.fail(srv, `Bereich „${scope.name}“ ist voll`, 'Alle Adressen des Bereichs sind vergeben. Vergrößere den Bereich.'); apipa(); return false; }
    const back = reversePath(srvEp.path), sf = srv.ifaces[0];
    sim.info(srv, 'DHCP-Server prüft seinen Bereich', `${srv.name} findet im Bereich „${scope.name}“ (${scope.start} – ${scope.end}) die freie Adresse ${lease.ip} und reserviert sie kurz für ${client.name}.`);
    sim.frame({ paths: [back], proto: 'DHCP', from: srv, to: client, title: `DHCP Offer: ${lease.ip}`,
      expl: `${srv.name} bietet ${client.name} die Adresse ${lease.ip} an, zusammen mit Maske, Gateway (${scope.gw || '–'}), DNS-Server (${scope.dns || '–'}) und Domänenname.`,
      layers: cliLayers(sf.ip, `DHCP Offer ${lease.ip}/${scope.prefix}, Router ${scope.gw}, DNS ${scope.dns}, Lease ${scope.lease || 8} Tage`, sf.mac) });
    learnMac(back, sf.mac);
    sim.frame({ paths: bpaths, proto: 'DHCP', from: client, broadcast: true, title: `DHCP Request: Ich nehme ${lease.ip}`,
      expl: `${client.name} nimmt das Angebot an. Es antwortet wieder per Broadcast, damit auch andere DHCP-Server mitbekommen, welches Angebot gewählt wurde.`,
      layers: bcastLayers(`DHCP Request ${lease.ip}, Server ${sf.ip}`) });
    sim.frame({ paths: [back], proto: 'DHCP', from: srv, to: client, title: 'DHCP Ack: Adresse bestätigt',
      expl: `${srv.name} bestätigt die Vergabe und trägt sie in seine Liste der Adressleases ein.`,
      layers: cliLayers(sf.ip, `DHCP ACK ${lease.ip}`, sf.mac) });
  } else {
    const rd = relay.dev, rf = rd.ifaces[relay.idx]; giaddr = rf.ip;
    sim.info(rd, 'DHCP-Relay leitet weiter', `${rd.name} empfängt den Broadcast an ${rf.name}. Router leiten Broadcasts eigentlich nicht weiter. Weil hier aber eine Helper-Adresse (${rf.helper}) eingetragen ist, schickt er die Anfrage als Unicast an den DHCP-Server und trägt seine eigene Adresse ${giaddr} als Relay-Agent (giaddr) ein. Daran erkennt der Server, aus welchem Netz die Anfrage kommt.`);
    let r = ipSend(sim, rd, rf.helper, { proto: 'UDP', sport: 67, dport: 67, app: 'DHCP', srcIP: giaddr, title: 'DHCP Discover (über Relay)', expl: `${rd.name} reicht das Discover als Unicast an ${rf.helper} weiter.`, info: `DHCP Discover, giaddr ${giaddr}, Client-MAC ${f.mac}` });
    if (!r.ok) { apipa(); return false; }
    srv = r.dev;
    const al = dhcpAllowed(srv);
    if (!al.ok) { sim.fail(srv, srv.services?.dhcp?.on ? 'DHCP-Server nicht autorisiert' : `${srv.name} ist kein DHCP-Server`, al.why); apipa(); return false; }
    scope = scopesOf(srv).find(s => sameNet(s.startN, ip2n(giaddr), s.prefix));
    if (!scope) { sim.fail(srv, `Kein aktiver Bereich für das Netz von ${giaddr}`, `${srv.name} hat keinen aktiven DHCP-Bereich, der zum Netz des Relay-Agents ${giaddr} passt. Lege in der DHCP-Konsole einen passenden Bereich an und aktiviere ihn.`); apipa(); return false; }
    lease = allocate(srv, scope, client);
    if (!lease) { sim.fail(srv, `Bereich „${scope.name}“ ist voll`, 'Alle Adressen des Bereichs sind vergeben.'); apipa(); return false; }
    sim.info(srv, 'DHCP-Server wählt den Bereich', `Anhand der Relay-Adresse ${giaddr} wählt ${srv.name} den Bereich „${scope.name}“ und reserviert ${lease.ip}.`);
    r = ipSend(sim, srv, giaddr, { proto: 'UDP', sport: 67, dport: 67, app: 'DHCP', title: `DHCP Offer: ${lease.ip} (an Relay)`, expl: `${srv.name} schickt das Angebot an den Relay-Agenten ${giaddr} zurück.`, info: `DHCP Offer ${lease.ip}/${scope.prefix}` });
    if (!r.ok) { apipa(); return false; }
    const back = reversePath(relay.ep.path);
    sim.frame({ paths: [back], proto: 'DHCP', from: rd, to: client, title: `DHCP Offer: ${lease.ip}`, expl: `${rd.name} gibt das Angebot im Netz der Station an ${client.name} weiter: ${lease.ip}, Gateway ${scope.gw}, DNS ${scope.dns}.`, layers: cliLayers(giaddr, `DHCP Offer ${lease.ip}, Router ${scope.gw}, DNS ${scope.dns}`, rf.mac) });
    sim.frame({ paths: bpaths, proto: 'DHCP', from: client, broadcast: true, title: `DHCP Request: Ich nehme ${lease.ip}`, expl: `${client.name} nimmt das Angebot per Broadcast an.`, layers: bcastLayers(`DHCP Request ${lease.ip}`) });
    r = ipSend(sim, rd, rf.helper, { proto: 'UDP', sport: 67, dport: 67, app: 'DHCP', srcIP: giaddr, title: 'DHCP Request (über Relay)', expl: `${rd.name} leitet auch den Request an ${srv.name} weiter.`, info: `DHCP Request ${lease.ip}, giaddr ${giaddr}` });
    if (!r.ok) { apipa(); return false; }
    r = ipSend(sim, srv, giaddr, { proto: 'UDP', sport: 67, dport: 67, app: 'DHCP', title: 'DHCP Ack (an Relay)', expl: `${srv.name} bestätigt die Vergabe von ${lease.ip}.`, info: `DHCP ACK ${lease.ip}` });
    if (!r.ok) { apipa(); return false; }
    sim.frame({ paths: [back], proto: 'DHCP', from: rd, to: client, title: 'DHCP Ack: Adresse bestätigt', expl: `${rd.name} reicht die Bestätigung an ${client.name} weiter.`, layers: cliLayers(giaddr, `DHCP ACK ${lease.ip}`, rf.mac) });
  }
  f.ip = lease.ip; f.prefix = scope.prefix; client.gw = scope.gw; client.dns = scope.dns; client.dhcpDomain = scope.domain; client.dhcpServer = firstIP(srv);
  client.arp = {};
  sim.info(client, `${client.name} ist konfiguriert`, `${client.name} übernimmt ${lease.ip}/${scope.prefix}, Gateway ${scope.gw || '–'}, DNS-Server ${scope.dns || '–'}, DNS-Suffix ${scope.domain || '–'}. Die Lease läuft ${scope.lease || 8} Tage und wird nach der Hälfte der Zeit automatisch verlängert.`);
  return true;
}

/* ---------- Web, SMB, Druck ---------- */
function http(sim, client, url) {
  const raw = String(url).trim().replace(/^https?:\/\//i, '');
  const host = raw.split('/')[0], path = '/' + raw.split('/').slice(1).join('/');
  sim.web = { ok: false, host, url: 'http://' + raw };
  if (!host) { sim.web.reason = 'empty'; sim.print('Bitte eine Adresse angeben, z. B. start http://intranet'); return false; }
  if (!firstIP(client)) { sim.web.reason = 'noip'; sim.fail(client, `${client.name} hat keine IP-Adresse`, 'Ohne IP-Adresse kann der Browser nichts laden.'); sim.print('Keine Netzwerkverbindung.'); return false; }
  const res = dnsLookup(sim, client, host); if (!res) { sim.web.reason = 'dns'; sim.print(`Die Seite „${host}“ ist nicht erreichbar (Name nicht auflösbar).`); return false; }
  sim.web.ip = res.ip;
  const c = tcpConnect(sim, client, res.ip, 80, 'HTTP');
  if (!c) { sim.web.reason = sim.lastError && /geschlossen/.test(sim.lastError) ? 'refused' : 'timeout'; sim.print(`Verbindung zu ${host} fehlgeschlagen.`); return false; }
  let r = ipSend(sim, client, res.ip, { proto: 'TCP', sport: c.sport, dport: 80, flags: 'PSH, ACK', app: 'HTTP', title: `HTTP GET ${path}`, expl: `Der Browser auf ${client.name} fordert die Seite ${path} von ${host} an.`, info: `GET ${path} HTTP/1.1\nHost: ${host}\nUser-Agent: Seepark-Browser` });
  if (!r.ok) { sim.web.reason = 'timeout'; return false; }
  if (c.srv.type === 'firewall') {
    ipSend(sim, client, res.ip, { proto: 'TCP', sport: c.sport, dport: 80, flags: 'PSH, ACK', app: 'HTTP', title: 'HTTP GET / (Weboberfläche)', expl: `Der Browser ruft die Verwaltungsoberfläche der Firewall ${c.srv.name} auf.`, info: `GET / HTTP/1.1\nHost: ${host}` });
    ipSend(sim, c.srv, c.srcIP, { proto: 'TCP', sport: 80, dport: c.sport, flags: 'PSH, ACK', app: 'HTTP', title: 'HTTP 200 OK (Anmeldeseite)', expl: `${c.srv.name} liefert die Anmeldeseite ihrer Weboberfläche. Erreichbar ist sie nur, weil eine Regel (z. B. die Anti-Lockout-Regel auf LAN) den Zugriff erlaubt.`, info: 'HTTP/1.1 200 OK\n<title>Firewall – Anmeldung</title>' });
    Object.assign(sim.web, { ok: true, fwgui: true, fwId: c.srv.id, status: 200, title: `${c.srv.name} – Anmeldung`, server: c.srv.name });
    sim.print(`HTTP/1.1 200 OK – Weboberfläche der Firewall ${c.srv.name}`);
    return true;
  }
  const w = c.srv.services.web, title = w.title || 'Webseite';
  const notFound = path !== '/' && path !== '/index.html';
  r = ipSend(sim, c.srv, c.srcIP, { proto: 'TCP', sport: 80, dport: c.sport, flags: 'PSH, ACK', app: 'HTTP', title: notFound ? 'HTTP 404 Not Found' : 'HTTP 200 OK', expl: notFound ? `${c.srv.name} hat keine Seite ${path} und antwortet mit 404.` : `${c.srv.name} liefert die Seite „${title}“ aus. Der Browser zeigt sie an.`, info: notFound ? 'HTTP/1.1 404 Not Found' : `HTTP/1.1 200 OK\nServer: Microsoft-IIS/10.0\nContent-Type: text/html\n<title>${title}</title>` });
  if (!r.ok) { sim.web.reason = 'timeout'; return false; }
  Object.assign(sim.web, { ok: !notFound, reason: notFound ? '404' : '', status: notFound ? 404 : 200, title, body: w.body || '', server: c.srv.name });
  sim.info(client, notFound ? 'Seite nicht gefunden' : 'Seite geladen', notFound ? 'Der Webserver antwortet, kennt diese Seite aber nicht (404).' : `Der Browser zeigt „${title}“ an.`);
  sim.print(notFound ? 'HTTP/1.1 404 Not Found' : `HTTP/1.1 200 OK – „${title}“ wurde geladen.`);
  return !notFound;
}
function parseUNC(s) { const m = String(s).match(/^\\\\([^\\]+)\\([^\\]+)(?:\\(.*))?$/); return m ? { host: m[1], share: m[2], sub: (m[3] || '').replace(/\\+$/, '') } : null; }
function resolvePath(client, p) {
  p = String(p || '').trim().replace(/^"|"$/g, '');
  const m = p.match(/^([a-z]):\\?(.*)$/i);
  if (m) { const root = (client.drives || {})[m[1].toUpperCase()]; if (!root) return { err: `Laufwerk ${m[1].toUpperCase()}: ist nicht verbunden.` }; p = root + (m[2] ? '\\' + m[2] : ''); }
  const u = parseUNC(p); return u || { err: 'Pfad bitte als \\\\SERVER\\Freigabe\\Ordner oder S:\\Ordner angeben.' };
}
function smbReach(sim, client, host, handshake) {
  const res = dnsLookup(sim, client, host); if (!res) return null;
  if (handshake) { const c = tcpConnect(sim, client, res.ip, 445, 'SMB'); return c ? { srv: c.srv, sport: c.sport, srcIP: c.srcIP, ip: res.ip } : null; }
  return { srv: null, sport: eph(), srcIP: firstIP(client), ip: res.ip };
}
const RIGHT_TXT = r => r === 'none' ? 'kein Zugriff' : RIGHTS[r];
function netUse(sim, client, unc, letter) {
  const u = parseUNC(unc); if (!u) { sim.print('Syntax: net use S: \\\\DC01\\Abteilungen'); return false; }
  const user = client.loggedIn;
  const c = smbReach(sim, client, u.host, true); if (!c) { sim.print('Systemfehler 53: Der Netzwerkpfad wurde nicht gefunden.'); return false; }
  const srv = c.srv;
  let r = ipSend(sim, client, c.ip, { proto: 'TCP', sport: c.sport, dport: 445, flags: 'PSH, ACK', app: 'SMB', title: `SMB: Anmeldung und Verbindung zu \\\\${u.host}\\${u.share}`,
    expl: user ? `${client.name} meldet sich mit dem Kerberos-Dienstticket von ${user} am Server an (Session Setup) und möchte die Freigabe „${u.share}“ öffnen (Tree Connect).` : `Niemand ist an der Domäne angemeldet. ${client.name} versucht eine Anmeldung ohne Domänenkonto.`,
    info: `SMB2 Session Setup, Tree Connect \\\\${u.host}\\${u.share}` });
  if (!r.ok) return false;
  const special = ['sysvol', 'netlogon'].includes(u.share.toLowerCase()) && srv.services?.adds?.promoted;
  const a = special ? { share: 'read', eff: 'read' } : (user ? access(srv, user, u.share) : { share: 'none', eff: 'none' });
  if (a.err === 'share' || (!special && !shareOf(srv, u.share))) {
    ipSend(sim, srv, c.srcIP, { proto: 'TCP', sport: 445, dport: c.sport, flags: 'PSH, ACK', app: 'SMB', title: 'SMB: Freigabe nicht gefunden', expl: `${srv.name} hat keine Freigabe „${u.share}“.`, info: 'STATUS_BAD_NETWORK_NAME' });
    sim.fail(client, `Freigabe „${u.share}“ gibt es nicht`, `Gib den Ordner auf ${srv.name} frei (Explorer → Eigenschaften → Freigabe).`);
    sim.print('Systemfehler 67: Der Netzwerkname wurde nicht gefunden.'); return false;
  }
  if (a.share === 'none') {
    ipSend(sim, srv, c.srcIP, { proto: 'TCP', sport: 445, dport: c.sport, flags: 'PSH, ACK', app: 'SMB', title: 'SMB: Zugriff verweigert', expl: user ? `${user} hat in den Freigabeberechtigungen von „${u.share}“ kein Recht.` : `${srv.name} verlangt eine Domänenanmeldung.`, info: 'STATUS_ACCESS_DENIED' });
    sim.fail(client, 'Zugriff verweigert', user ? 'Prüfe die Freigabeberechtigungen (Erweiterte Freigabe → Berechtigungen).' : 'Melde dich zuerst an der Domäne an (Konsole: login m.becker).');
    sim.print('Systemfehler 5: Zugriff verweigert.'); return false;
  }
  r = ipSend(sim, srv, c.srcIP, { proto: 'TCP', sport: 445, dport: c.sport, flags: 'PSH, ACK', app: 'SMB', title: 'SMB: Verbindung hergestellt', expl: `${srv.name} erlaubt die Verbindung (Freigaberecht von ${user || 'Gast'}: ${RIGHT_TXT(a.share)}). Welche Ordner darin sichtbar und beschreibbar sind, entscheiden zusätzlich die NTFS-Rechte. Es gilt immer das strengere von beiden.`, info: 'Tree Connect Response: STATUS_SUCCESS' });
  if (!r.ok) return false;
  client.drives = client.drives || {};
  if (letter) client.drives[letter.toUpperCase()] = `\\\\${u.host}\\${u.share}`;
  sim.info(client, 'Laufwerk verbunden', letter ? `${letter.toUpperCase()} zeigt jetzt auf \\\\${u.host}\\${u.share}${a.sh ? ` (auf dem Server: ${a.sh.path})` : ''}.` : 'Die Freigabe ist geöffnet.');
  sim.print('Der Befehl wurde erfolgreich ausgeführt.');
  return true;
}
function fileOp(sim, client, pathArg, mode, fileName) {
  const user = client.loggedIn;
  if (!user) { sim.print('Zugriff verweigert. Bitte zuerst an der Domäne anmelden (login …).'); return false; }
  const p = resolvePath(client, pathArg); if (p.err) { sim.print(p.err); return false; }
  const c = smbReach(sim, client, p.host, false); if (!c) { sim.print('Der Netzwerkpfad wurde nicht gefunden.'); return false; }
  const unc = `\\\\${p.host}\\${p.share}${p.sub ? '\\' + p.sub : ''}`;
  const verb = { list: 'Ordnerinhalt lesen', write: `Datei „${fileName}“ anlegen`, mkdir: 'Ordner anlegen' }[mode];
  const rq = ipSend(sim, client, c.ip, { proto: 'TCP', sport: c.sport, dport: 445, flags: 'PSH, ACK', app: 'SMB', title: `SMB: ${verb} in ${unc}`, expl: `${client.name} möchte als ${user} in ${unc} ${verb.toLowerCase()}. Der Server prüft dafür Freigabe- und NTFS-Rechte.`, info: `SMB2 ${mode === 'list' ? 'Query Directory' : 'Create'} ${unc}` });
  if (!rq.ok) { sim.print('Der Netzwerkpfad wurde nicht gefunden.'); return false; }
  const srv = rq.dev;
  if (srv.type !== 'server') { sim.fail(client, `${srv.name} ist kein Dateiserver`, 'Unter dieser Adresse läuft kein SMB-Dienst.'); sim.print('Der Netzwerkpfad wurde nicht gefunden.'); return false; }
  const a = access(srv, user, p.share, p.sub);
  const need = mode === 'list' ? 'read' : 'modify';
  let status = 'STATUS_SUCCESS', ok = true, msg;
  if (a.err === 'share') { status = 'STATUS_BAD_NETWORK_NAME'; ok = false; msg = 'Der Netzwerkname wurde nicht gefunden.'; }
  else if (a.err === 'path') { status = 'STATUS_OBJECT_PATH_NOT_FOUND'; ok = false; msg = 'Das System kann den angegebenen Pfad nicht finden.'; }
  else if (RANK[a.eff] < RANK[need]) { status = 'STATUS_ACCESS_DENIED'; ok = false; msg = 'Zugriff verweigert.'; }
  const why = a.err ? '' : ` Freigabe: ${RIGHT_TXT(a.share)}, NTFS: ${RIGHT_TXT(a.ntfs)} → effektiv: ${RIGHT_TXT(a.eff)}.`;
  ipSend(sim, srv, c.srcIP, { proto: 'TCP', sport: 445, dport: c.sport, flags: 'PSH, ACK', app: 'SMB', title: ok ? 'SMB: erlaubt' : `SMB: ${msg}`, expl: `${srv.name} antwortet mit ${status}.${why}`, info: status });
  if (!ok) { if (status === 'STATUS_ACCESS_DENIED') sim.fail(client, `Zugriff verweigert für ${user}`, `Für „${verb}“ braucht ${user} mindestens „${RIGHTS[need]}“.${why}`); sim.print(msg); return false; }
  const f = a.folder;
  if (mode === 'list') {
    const sh = a.sh;
    sim.print('', ` Verzeichnis von ${unc}`, '');
    const kids = childFolders(srv, f.id).filter(k => !sh.abe || RANK[localAccess(srv, user, k)] >= RANK.read);
    kids.forEach(k => sim.print(`30.11.2026  08:00    <DIR>          ${k.name}`));
    (f.files || []).forEach(n => sim.print(`30.11.2026  08:00                 12 ${n}`));
    if (!kids.length && !(f.files || []).length) sim.print('Keine Dateien gefunden.');
    sim.print('', `Deine effektiven Rechte hier: ${RIGHT_TXT(a.eff)}${sh.abe ? ' (zugriffsbasierte Aufzählung aktiv: Ordner ohne Leserecht sind ausgeblendet)' : ''}`);
  } else if (mode === 'write') {
    f.files = f.files || []; if (!f.files.includes(fileName)) f.files.push(fileName);
    sim.print(`Datei ${fileName} wurde gespeichert.`);
  } else {
    const r = addFolder(srv, f, fileName);
    if (typeof r === 'string') { sim.print(r); return false; }
    sim.print(`Ordner ${fileName} wurde angelegt.`);
  }
  return true;
}
function printJob(sim, client, unc) {
  const u = parseUNC(unc); if (!u) { sim.print('Syntax: print \\\\DC01\\Stationsdrucker-1'); return false; }
  const c = smbReach(sim, client, u.host, true); if (!c) return false;
  let r = ipSend(sim, client, c.ip, { proto: 'TCP', sport: c.sport, dport: 445, flags: 'PSH, ACK', app: 'SMB', title: `Druckauftrag an \\\\${u.host}\\${u.share}`, expl: `${client.name} schickt das Dokument an die Druckwarteschlange auf dem Druckserver (über SMB). Der Client muss den Drucker selbst gar nicht kennen.`, info: `SMB2 Write (Spool) \\\\${u.host}\\${u.share}` });
  if (!r.ok) return false;
  const srv = c.srv;
  const p = srv.services?.print?.on && srv.services.print.printers.find(x => x.shared && x.share.toLowerCase() === u.share.toLowerCase());
  if (!p) { sim.fail(srv, `Drucker „${u.share}“ ist nicht freigegeben`, `${srv.name} hat keinen freigegebenen Drucker mit diesem Namen. Prüfe die Druckverwaltung.`); sim.print('Der Drucker wurde nicht gefunden.'); return false; }
  const dom = srv.domain || srv.services.adds?.domain;
  const P = principalsOfDir(dirOf(dom), client.loggedIn);
  if (p.allow.length && !p.allow.some(w => P.has(w.toLowerCase()))) {
    ipSend(sim, srv, c.srcIP, { proto: 'TCP', sport: 445, dport: c.sport, flags: 'ACK', app: 'SMB', title: 'Drucken verweigert', expl: `${client.loggedIn || 'Gast'} gehört zu keiner Gruppe mit Druckrecht (${p.allow.join(', ')}).`, info: 'STATUS_ACCESS_DENIED' });
    sim.fail(client, 'Keine Berechtigung zum Drucken', `Druckverwaltung → ${p.name} → Eigenschaften → Sicherheit.`); sim.print('Zugriff verweigert.'); return false;
  }
  ipSend(sim, srv, c.srcIP, { proto: 'TCP', sport: 445, dport: c.sport, flags: 'ACK', app: 'SMB', title: 'Auftrag angenommen', expl: `${srv.name} bestätigt den Eingang.`, info: 'STATUS_SUCCESS' });
  sim.info(srv, 'Druckwarteschlange', `${srv.name} stellt den Auftrag in die Warteschlange von „${p.name}“ (Treiber ${p.driver}) und schickt ihn an den Drucker unter ${p.ip}.`);
  const c2 = tcpConnect(sim, srv, p.ip, 9100, 'RAW-Druck'); if (!c2) return false;
  r = ipSend(sim, srv, p.ip, { proto: 'TCP', sport: c2.sport, dport: 9100, flags: 'PSH, ACK', app: 'Druck', title: 'Druckdaten an den Drucker', expl: `${srv.name} überträgt die Druckdaten über den Standard-TCP/IP-Port (RAW, Port 9100) an den Drucker.`, info: 'RAW 9100: Druckdaten' });
  if (!r.ok) return false;
  sim.info(r.dev, 'Seite wird gedruckt', `${r.dev.name} druckt das Dokument.`);
  sim.print(`Das Dokument wurde an ${u.share} gesendet.`);
  return true;
}

/* ---------- Domäne: Beitritt, Anmeldung, Gruppenrichtlinien ---------- */
function findDC(sim, client, dom, why) {
  return dnsLookup(sim, client, `_ldap._tcp.dc._msdcs.${dom}`, { srv: true, title: 'DNS-Anfrage (SRV): Wo ist ein Domänencontroller?', expl: `${why} Dafür braucht ${client.name} einen Domänencontroller und fragt den DNS-Server nach dem SRV-Eintrag _ldap._tcp.dc._msdcs.${dom}. Deshalb muss auf Domänen-PCs immer der DNS-Server der Domäne eingetragen sein.` });
}
function joinDomain(sim, client, dom, admin) {
  dom = String(dom || '').toLowerCase().trim();
  if (!dom.includes('.')) { sim.print('Bitte den vollständigen Domänennamen angeben, z. B. seepark.local.'); return false; }
  admin = String(admin || '').replace(/^.*\\/, '');
  if (client.services?.adds?.promoted) { sim.print('Ein Domänencontroller kann keiner anderen Domäne beitreten.'); return false; }
  const dc = findDC(sim, client, dom, `${client.name} soll der Domäne ${dom} beitreten.`);
  if (!dc) { sim.print(`Ein Active Directory-Domänencontroller für die Domäne „${dom}“ konnte nicht kontaktiert werden.`, 'Prüfe, ob als DNS-Server der Domänencontroller eingetragen ist.'); return false; }
  const cip = firstIP(client);
  let r = ipSend(sim, client, dc.ip, { proto: 'UDP', sport: eph(), dport: 88, app: 'Kerberos', title: `Kerberos: Anmeldung als ${admin}`, expl: `Für den Beitritt braucht es ein Konto, das Computer zur Domäne hinzufügen darf. ${client.name} meldet sich dafür als ${admin} am DC an.`, info: `AS-REQ ${admin}@${dom.toUpperCase()}` });
  if (!r.ok) return false;
  const dcDev = r.dev, dir = dcDev.services.adds.dir, P = principalsOfDir(dir, admin);
  if (!findUser(dir, admin) || !P.has('domänen-admins')) {
    ipSend(sim, dcDev, cip, { proto: 'UDP', sport: 88, dport: eph(), app: 'Kerberos', title: 'Zugriff verweigert', expl: findUser(dir, admin) ? `${admin} ist nicht Mitglied der Domänen-Admins.` : `Das Konto ${admin} gibt es nicht.`, info: 'KRB-ERROR' });
    sim.fail(client, 'Beitritt abgelehnt', 'Verwende ein Konto aus der Gruppe Domänen-Admins, z. B. adm.l.schulz oder Administrator.');
    sim.print('Zugriff verweigert.'); return false;
  }
  ipSend(sim, dcDev, cip, { proto: 'UDP', sport: 88, dport: eph(), app: 'Kerberos', title: 'Kerberos: Ticket erteilt', expl: `${admin} ist Domänen-Admin und darf den Computer aufnehmen.`, info: 'AS-REP' });
  r = ipSend(sim, client, dc.ip, { proto: 'TCP', sport: eph(), dport: 389, app: 'LDAP', title: `LDAP: Computerkonto ${client.name} anlegen`, expl: `${client.name} legt im Active Directory ein Computerkonto an (Standard: Container „Computers“) und vereinbart ein geheimes Computerkennwort. Damit vertraut die Domäne künftig diesem Rechner.`, info: `addRequest CN=${client.name},CN=Computers,DC=${dom.split('.').join(',DC=')}` });
  if (!r.ok) return false;
  if (!findComputer(dir, client.name)) dir.computers.push({ name: client.name, ou: 'cn-computers' });
  ipSend(sim, dcDev, cip, { proto: 'TCP', sport: 389, dport: eph(), app: 'LDAP', title: 'LDAP: Computerkonto angelegt', expl: `Das Konto ${client.name} steht jetzt in ${dom}/Computers. Verschiebe es in die passende OU, damit dort verknüpfte GPOs greifen.`, info: 'addResponse success' });
  client.domain = dom; client.loggedIn = ''; client.drives = {}; client.gpr = null; client.printers = [];
  sim.info(client, `Willkommen in der Domäne ${dom}`, `${client.name} ist jetzt Mitglied von ${dom}. Nach dem Neustart können sich Domänenbenutzer anmelden (z. B. login m.becker).`);
  sim.print(`Willkommen in der Domäne „${dom}“.`, 'Der Computer muss neu gestartet werden, damit die Änderungen wirksam werden. (Neustart wurde simuliert.)');
  return true;
}
function leaveDomain(sim, client) {
  if (!client.domain) { sim.print('Der Computer ist in keiner Domäne.'); return false; }
  const old = client.domain; client.domain = ''; client.loggedIn = ''; client.drives = {}; client.gpr = null; client.printers = [];
  sim.print(`Der Computer hat die Domäne ${old} verlassen und ist jetzt in der Arbeitsgruppe WORKGROUP.`, 'Hinweis: Das Computerkonto im Active Directory bleibt bestehen.');
  return true;
}
function gpFetch(sim, client, dcIP, dcDev, user, res) {
  const cip = firstIP(client), all = [...new Set([...(res.comp?.applied || []), ...(res.user?.applied || [])])];
  let r = ipSend(sim, client, dcIP, { proto: 'TCP', sport: eph(), dport: 389, app: 'LDAP', title: 'LDAP: Welche Gruppenrichtlinien gelten?', expl: `${client.name} fragt im Verzeichnis nach, in welcher OU ${user ? user + ' und ' : ''}der Computer liegen und welche GPOs dort verknüpft sind. (Der TCP-Verbindungsaufbau ist zur Übersicht weggelassen.)`, info: 'searchRequest gPLink, gPOptions' });
  if (!r.ok) return false;
  r = ipSend(sim, dcDev, cip, { proto: 'TCP', sport: 389, dport: eph(), app: 'LDAP', title: `LDAP-Antwort: ${all.length} GPO(s)`, expl: all.length ? `Zutreffend: ${all.map(g => `„${g}“`).join(', ')}.` : 'Es gelten keine Gruppenrichtlinien.', info: `searchResEntry: ${all.join('; ') || '–'}` });
  if (!r.ok) return false;
  if (all.length) {
    r = ipSend(sim, client, dcIP, { proto: 'TCP', sport: eph(), dport: 445, app: 'SMB', title: `SMB: GPO-Dateien aus SYSVOL lesen`, expl: 'Die eigentlichen Einstellungen der GPOs liegen als Dateien in der Freigabe SYSVOL auf jedem Domänencontroller. Der Client lädt sie herunter.', info: 'SMB2 Read \\\\…\\SYSVOL\\…\\Policies\\{…}' });
    if (!r.ok) return false;
    r = ipSend(sim, dcDev, cip, { proto: 'TCP', sport: 445, dport: eph(), app: 'SMB', title: 'SMB: GPO-Dateien übertragen', expl: `${dcDev.name} liefert die Richtliniendateien.`, info: 'SMB2 Read Response' });
    if (!r.ok) return false;
  }
  return true;
}
function applyUserGP(client, res) {
  client.gpr = res; client.drives = {}; client.printers = [];
  if (res.user) {
    Object.values(res.user.drives).forEach(d => { client.drives[d.letter] = d.path; });
    client.printers = res.user.printers.map(p => p.path);
  }
}
function login(sim, client, user) {
  if (!user) { sim.print('Syntax: login m.becker'); return false; }
  user = user.replace(/^.*\\/, '');
  const dom = client.domain;
  if (!dom) { sim.fail(client, `${client.name} ist nicht Mitglied einer Domäne`, 'Nimm den Computer zuerst in die Domäne auf (Reiter Konfiguration → Domäne beitreten). Das entspricht sysdm.cpl → Ändern → Domäne.'); sim.print('Anmeldung nicht möglich: Der Computer ist nicht in einer Domäne.'); return false; }
  const cip = firstIP(client);
  const dc = findDC(sim, client, dom, `Um ${user} anzumelden, braucht ${client.name} einen Domänencontroller.`);
  if (!dc) { sim.print('Es ist kein Anmeldeserver verfügbar.'); return false; }
  let r = ipSend(sim, client, dc.ip, { proto: 'UDP', sport: eph(), dport: 88, app: 'Kerberos', title: `Kerberos AS-REQ: Anmeldung ${user}`, expl: `${client.name} schickt den Benutzernamen und einen mit dem Kennwort verschlüsselten Zeitstempel an das Schlüsselverteilcenter (KDC) auf dem Domänencontroller. Das Kennwort selbst geht nie über das Netz. Deshalb müssen auch die Uhrzeiten von Client und Server übereinstimmen.`, info: `AS-REQ ${user}@${dom.toUpperCase()}` });
  if (!r.ok) return false;
  const dcDev = r.dev;
  if (!portOpen(dcDev, 88)) { sim.fail(dcDev, `${dcDev.name} ist kein Domänencontroller`, 'Der SRV-Eintrag zeigt auf einen Server ohne Active Directory.'); return false; }
  const dir = dcDev.services.adds.dir;
  if (!findComputer(dir, client.name)) {
    ipSend(sim, dcDev, cip, { proto: 'UDP', sport: 88, dport: eph(), app: 'Kerberos', title: 'Kerberos-Fehler: Computerkonto fehlt', expl: `Im Active Directory gibt es kein Computerkonto ${client.name}.`, info: 'KRB-ERROR' });
    sim.fail(client, 'Vertrauensstellung fehlgeschlagen', `Die Vertrauensstellung zwischen ${client.name} und der Domäne konnte nicht hergestellt werden, weil das Computerkonto fehlt (gelöscht?). Lösung: Domäne verlassen und erneut beitreten.`);
    sim.print('Die Vertrauensstellung zwischen dieser Arbeitsstation und der primären Domäne konnte nicht hergestellt werden.'); return false;
  }
  const u = findUser(dir, user);
  if (!u || !u.enabled) {
    ipSend(sim, dcDev, cip, { proto: 'UDP', sport: 88, dport: eph(), app: 'Kerberos', title: u ? 'Kerberos-Fehler: Konto deaktiviert' : 'Kerberos-Fehler: Benutzer unbekannt', expl: u ? `Das Konto ${user} ist deaktiviert.` : `Im Active Directory gibt es kein Konto „${user}“.`, info: u ? 'KRB-ERROR: KDC_ERR_CLIENT_REVOKED' : 'KRB-ERROR: KDC_ERR_C_PRINCIPAL_UNKNOWN' });
    sim.fail(client, u ? `Konto ${user} ist deaktiviert` : `Benutzer „${user}“ gibt es nicht`, u ? 'Aktiviere das Konto in „Active Directory-Benutzer und -Computer“.' : 'Lege das Konto in „Active Directory-Benutzer und -Computer“ an.');
    sim.print(u ? 'Ihr Konto wurde deaktiviert. Wenden Sie sich an den Systemadministrator.' : 'Der Benutzername oder das Kennwort ist falsch.');
    return false;
  }
  r = ipSend(sim, dcDev, cip, { proto: 'UDP', sport: 88, dport: eph(), app: 'Kerberos', title: 'Kerberos AS-REP: Ticket-Granting-Ticket', expl: `Der Zeitstempel ließ sich entschlüsseln, also stimmt das Kennwort. ${dcDev.name} stellt ein Ticket-Granting-Ticket (TGT) aus. Damit bekommt ${u.display} ohne erneute Kennworteingabe Zugang zu weiteren Diensten (Single Sign-on).`, info: 'AS-REP: TGT, gültig 10 Stunden' });
  if (!r.ok) return false;
  r = ipSend(sim, client, dc.ip, { proto: 'UDP', sport: eph(), dport: 88, app: 'Kerberos', title: 'Kerberos TGS-REQ: Dienstticket anfordern', expl: `Mit dem TGT bittet ${client.name} um Tickets für LDAP und den Dateizugriff (SYSVOL) auf ${dcDev.name}.`, info: `TGS-REQ ldap/${dcDev.name.toLowerCase()}, cifs/${dcDev.name.toLowerCase()}` });
  if (!r.ok) return false;
  r = ipSend(sim, dcDev, cip, { proto: 'UDP', sport: 88, dport: eph(), app: 'Kerberos', title: 'Kerberos TGS-REP: Diensttickets', expl: `${dcDev.name} stellt die Diensttickets aus.`, info: 'TGS-REP: Service-Tickets' });
  if (!r.ok) return false;
  const res = gpResult(dir, user, client.name);
  if (!gpFetch(sim, client, dc.ip, dcDev, user, res)) return false;
  client.loggedIn = u.sam;
  applyUserGP(client, res);
  const nb = netbiosOf(dom);
  const dr = Object.entries(client.drives).map(([l, p]) => `${l}: → ${p}`);
  sim.info(client, `Angemeldet als ${nb}\\${u.sam}`, `${u.display} ist angemeldet. Gruppen: ${res.user.groups.filter(g => !['Domänen-Benutzer'].includes(g)).join(', ') || '–'}. GPOs: ${res.user.applied.join(', ') || 'keine'}.${dr.length ? ' Laufwerke: ' + dr.join(', ') + '.' : ''}${client.printers.length ? ' Drucker: ' + client.printers.join(', ') + '.' : ''}`);
  sim.print(`Anmeldung erfolgreich: ${nb}\\${u.sam} (${u.display})`);
  res.comp?.applied.forEach(g => sim.print(`  Computer-GPO: ${g}`));
  res.user.applied.forEach(g => sim.print(`  Benutzer-GPO: ${g}`));
  dr.forEach(x => sim.print(`  Laufwerk ${x}`));
  client.printers.forEach(p => sim.print(`  Drucker ${p}`));
  res.user.skipped.forEach(s => sim.print(`  übersprungen: ${s}`));
  return true;
}
function gpupdate(sim, client) {
  if (!client.domain) { sim.print('Der Computer ist nicht Mitglied einer Domäne.'); return false; }
  const dc = findDC(sim, client, client.domain, 'gpupdate holt die Gruppenrichtlinien neu.'); if (!dc) return false;
  const dcDev = domainDC(client.domain); if (!dcDev) return false;
  const res = gpResult(dcDev.services.adds.dir, client.loggedIn, client.name);
  if (!gpFetch(sim, client, dc.ip, dcDev, client.loggedIn, res)) return false;
  const old = client.gpr; client.gpr = res;
  sim.print('Die Richtlinie wird aktualisiert...', '', 'Die Aktualisierung der Computerrichtlinie wurde erfolgreich abgeschlossen.');
  if (client.loggedIn) {
    sim.print('Die Aktualisierung der Benutzerrichtlinie wurde erfolgreich abgeschlossen.');
    const changed = JSON.stringify(Object.keys(res.user?.drives || {})) !== JSON.stringify(Object.keys(old?.user?.drives || {})) || (res.user?.printers || []).length !== (old?.user?.printers || []).length;
    if (changed) sim.print('', 'Hinweis: Laufwerks- und Druckerzuordnungen werden bei der nächsten Anmeldung wirksam.', 'Melde dich ab und wieder an (logout, dann login …).');
  }
  return true;
}
function gpresultText(client) {
  const o = [];
  if (!client.domain) return ['Der Computer ist nicht Mitglied einer Domäne. Es gelten keine Gruppenrichtlinien.'];
  const r = client.gpr;
  const nb = netbiosOf(client.domain);
  o.push('', 'Microsoft (R) Windows (R) Betriebssystem – Gruppenrichtlinienergebnis (simuliert)', '');
  o.push('COMPUTEREINSTELLUNGEN', '---------------------', `    Computer: ${client.name}, Standort: ${r?.comp?.ou || '?'}`, '    Angewendete Gruppenrichtlinienobjekte');
  (r?.comp?.applied || []).forEach(g => o.push(`        ${g}`));
  if (r?.comp?.denied?.length) { o.push('    Folgende GPOs wurden nicht angewendet:'); r.comp.denied.forEach(g => o.push(`        ${g}`)); }
  if (!client.loggedIn) { o.push('', 'BENUTZEREINSTELLUNGEN', '    (niemand angemeldet)'); return o; }
  o.push('', 'BENUTZEREINSTELLUNGEN', '---------------------', `    ${nb}\\${client.loggedIn}, Standort: ${r?.user?.ou || '?'}`, '    Angewendete Gruppenrichtlinienobjekte');
  (r?.user?.applied || []).forEach(g => o.push(`        ${g}`));
  if (r?.user?.denied?.length) { o.push('    Folgende GPOs wurden nicht angewendet:'); r.user.denied.forEach(g => o.push(`        ${g}`)); }
  o.push('    Der Benutzer ist Mitglied der folgenden Sicherheitsgruppen');
  (r?.user?.groups || []).forEach(g => o.push(`        ${g}`));
  return o;
}

function ping(sim, src, target, trace, count = 1) {
  if (!firstIP(src)) { sim.fail(src, `${src.name} hat keine IP-Adresse`, 'Trage eine IP-Adresse ein oder hole sie per DHCP.'); sim.print('PING: Fehler beim Übertragen. Allgemeiner Fehler.'); return false; }
  const res = dnsLookup(sim, src, target);
  if (!res) { sim.print(`Ping-Anforderung konnte Host „${target}“ nicht finden.`); return false; }
  const ip = res.ip;
  sim.print(`${trace ? 'Routenverfolgung zu' : 'Ping wird ausgeführt für'} ${res.fq !== ip ? `${res.fq} [${ip}]` : ip}${trace ? '' : ' mit 32 Bytes Daten:'}`);
  const n = trace ? 1 : Math.max(1, Math.min(4, count));
  let r, back, got = 0;
  for (let i = 0; i < n; i++) {
    const tag = n > 1 ? ` (${i + 1}/${n})` : '';
    r = ipSend(sim, src, ip, { proto: 'ICMP', app: 'ICMP', title: `Ping${tag}: Echo Request an ${ip}`, expl: i === 0 ? `${src.name} schickt ein ICMP Echo Request („Bist du da?“) an ${ip}.` : `Weitere Echo-Anfrage${tag}. Die MAC-Adressen stehen jetzt im ARP-Cache, deshalb geht das Paket ohne ARP-Anfrage direkt los.`, info: `ICMP Echo Request, Sequenz ${i + 1}, 32 Bytes` });
    if (!r.ok) { sim.print('Zeitüberschreitung der Anforderung.'); break; }
    back = ipSend(sim, r.dev, r.srcSeen || firstIP(src), { proto: 'ICMP', app: 'ICMP', srcIP: ip, title: `Ping${tag}: Echo Reply von ${ip}`, expl: `${r.dev.name} antwortet mit einem ICMP Echo Reply. Die Antwort sucht sich ihren Weg zurück genauso wie die Anfrage.`, info: `ICMP Echo Reply, Sequenz ${i + 1}, 32 Bytes` });
    if (!back.ok) { sim.print('Zeitüberschreitung der Anforderung.'); break; }
    got++;
    if (!trace) sim.print(`Antwort von ${ip}: Bytes=32 Zeit<1ms TTL=${back.ttl}`);
  }
  if (!got) { if (!trace) sim.print('', `Ping-Statistik für ${ip}:`, `    Pakete: Gesendet = ${n}, Empfangen = 0, Verloren = ${n} (100% Verlust)`); return false; }
  if (trace) {
    r.trail.forEach((t, i) => sim.print(`  ${i + 1}    <1 ms    <1 ms    <1 ms  ${t.dev === r.dev ? `${r.dev.name} [${ip}]` : `${t.ip} (${t.dev.name})`}`));
    sim.print('', 'Ablaufverfolgung beendet.');
  } else sim.print('', `Ping-Statistik für ${ip}:`, `    Pakete: Gesendet = ${n}, Empfangen = ${got}, Verloren = ${n - got} (${Math.round((n - got) / n * 100)}% Verlust)`, ...(n === 1 ? ['', 'Hinweis: In der Simulation schickt ping ein Paket. Mehr Pakete: ping -n 4 <Ziel>'] : []));
  return true;
}

/* ---------- Konsole ---------- */
function ipconfigText(d, all) {
  const f = d.ifaces[0], o = ['', 'Windows-IP-Konfiguration', ''];
  if (all) o.push(`   Hostname  . . . . . . . . . . . . : ${d.name}`, `   Primäres DNS-Suffix . . . . . . . : ${d.domain || ''}`, '');
  o.push('Ethernet-Adapter Ethernet:', '');
  if (!neighbor(d, 0)) { o.push('   Medienstatus. . . . . . . . . . . : Medium getrennt'); return o; }
  o.push(`   Verbindungsspezifisches DNS-Suffix: ${d.dhcp ? d.dhcpDomain || '' : ''}`);
  if (all) o.push(`   Physische Adresse . . . . . . . . : ${f.mac.replace(/:/g, '-')}`, `   DHCP aktiviert. . . . . . . . . . : ${d.dhcp ? 'Ja' : 'Nein'}`);
  if (f.ip) {
    const apipa = f.ip.startsWith('169.254.');
    o.push(`   ${apipa ? 'Autokonfiguration IPv4-Adresse' : 'IPv4-Adresse  . . . . . . . . . .'} : ${f.ip}`, `   Subnetzmaske  . . . . . . . . . . : ${maskStr(f.prefix)}`);
  }
  o.push(`   Standardgateway . . . . . . . . . : ${d.gw || ''}`);
  if (all) { if (d.dhcp && d.dhcpServer) o.push(`   DHCP-Server . . . . . . . . . . . : ${d.dhcpServer}`); o.push(`   DNS-Server  . . . . . . . . . . . : ${d.dns || ''}`); }
  return o;
}
function routeTable(d) {
  const o = ['Codes: C - direkt verbunden, S - statisch', ''];
  d.ifaces.forEach(f => { const n = ip2n(f.ip); if (n !== null) o.push(`C    ${n2ip(netOf(n, f.prefix))}/${f.prefix} ist direkt verbunden, ${f.name}`); });
  parseRoutes(d.routes).forEach(r => o.push(`S    ${n2ip(r.net)}/${r.p} [1/0] über ${n2ip(r.via)}`));
  if (o.length === 2) o.push('(leer – keine Schnittstelle hat eine IP-Adresse)');
  return o;
}
const HELP = {
  host: ['Netzwerk:', '  ipconfig [/all | /release | /renew | /flushdns]', '  ping [-n 4] <IP oder Name>   tracert <IP oder Name>', '  nslookup <Name>            arp -a | arp -d', '  start http://intranet', 'Domäne:', '  Add-Computer -DomainName seepark.local -Credential SEEPARK\\adm.l.schulz', '  Remove-Computer', '  login <benutzer>   logout   whoami [/groups]', '  gpupdate /force    gpresult /r', 'Dateien und Drucker:', '  net use [S: \\\\DC01\\Abteilungen]', '  dir S:\\Stationen', '  echo test > S:\\Stationen\\Station 1\\test.txt', '  mkdir S:\\IT\\Neu', '  print \\\\DC01\\Stationsdrucker-1', '  cls'],
  server: ['Zusätzlich auf Servern:', '  icacls E:\\Abteilungen\\IT     (NTFS-Rechte anzeigen)', '  net share                    (Freigaben anzeigen)', '  net user /domain             (Domänenbenutzer)', '  dcdiag                       (Domänencontroller prüfen)'],
  router: ['Befehle:', '  show ip route', '  show ip interface brief', '  show arp', '  ping <IP>    traceroute <IP>', '  cls'],
  switch: ['Befehle:', '  show mac address-table', '  show interfaces status', '  cls'],
};
function runCommand(sim, d, line) {
  const raw = String(line).trim(); if (!raw) return;
  if (!isUp(d) && !/^(cls|clear)$/i.test(raw)) { sim.print(`${d.name} ist ausgeschaltet oder startet nicht.`, d.hw?.reason ? `Grund: ${d.hw.reason}` : '', 'Öffne die Hardware-Werkstatt: Strom anschließen, einschalten und Bauteile prüfen.'); return; }
  const [cmd0, ...args] = raw.split(/\s+/); const cmd = cmd0.toLowerCase(); const a1 = (args[0] || '').toLowerCase();
  if (cmd === 'cls' || cmd === 'clear') { sim.clear = true; return; }
  if (HOOKS.command && HOOKS.command(sim, d, raw)) return;
  if ((cmd === 'help' || cmd === '?' || cmd === 'hilfe') && d.type !== 'firewall') { sim.print(...HELP[d.type === 'router' ? 'router' : d.type === 'switch' ? 'switch' : 'host']); if (d.type === 'server') sim.print(...HELP.server); return; }
  if (d.type === 'switch') {
    if (cmd === 'show' && a1 === 'mac') {
      sim.print('          Mac Address Table', '-------------------------------------------', 'Vlan    Mac Address         Type        Ports');
      const e = Object.entries(d.mact);
      if (!e.length) sim.print('(leer – der Switch lernt Adressen, sobald Rahmen durchlaufen)');
      e.forEach(([m, p]) => sim.print(`   1    ${m}   DYNAMIC     ${p}`));
      return;
    }
    if (cmd === 'show' && a1.startsWith('int')) { d.ifaces.forEach((f, i) => { const nb = neighbor(d, i); sim.print(`${f.name.padEnd(8)} ${nb ? 'connected   ' + nb.dev.name : 'notconnect'}`); }); return; }
    sim.print(`% Unbekannter Befehl „${raw}“. „help“ zeigt alle Befehle.`); return;
  }
  if (d.type === 'firewall') {
    const F = d.fw;
    if (cmd === 'pfctl' && a1 === '-d') { F.enabled = false; sim.print('pf disabled', 'ACHTUNG: Die Firewall filtert jetzt nicht mehr. Alles wird durchgelassen (nur zum Testen!). Wieder an: pfctl -e'); return; }
    if (cmd === 'pfctl' && a1 === '-e') { F.enabled = true; sim.print('pf enabled'); return; }
    if (cmd === 'pfctl' && a1 === '-s') {
      const w = (args[1] || 'rules').toLowerCase();
      if (w.startsWith('r')) { sim.print(`# Regeln (${F.enabled ? 'aktiv' : 'Filter AUS'}), je Schnittstelle von oben nach unten, sonst gilt: block`); d.ifaces.forEach((_, i) => { const rs = F.rules.filter(r => r.iface === i); if (!rs.length) return; sim.print(`[${fwIfName(d, i)}]`); rs.forEach((r, k) => sim.print(`  ${k + 1}. ${r.disabled ? '(aus) ' : ''}${fwRuleText(d, r)}${r.descr ? '  # ' + r.descr : ''}`)); }); sim.print('  *. block all  # Standard-Sperrregel'); return; }
      if (w.startsWith('s')) { if (!F.states.length) sim.print('(Zustandstabelle leer)'); F.states.slice(-25).forEach(x => sim.print(`${x.iface.padEnd(6)} ${x.proto.padEnd(5)} ${portTxt(x.a, x.ap)} -> ${portTxt(x.b, x.bp)}  ESTABLISHED`)); return; }
      if (w.startsWith('n')) { sim.print(`Ausgehendes NAT: ${F.nat.outbound === 'auto' ? 'automatisch (interne Netze → WAN-Adresse)' : 'deaktiviert'}`); F.nat.forwards.forEach(f => sim.print(`rdr on ${fwIfName(d, 0)} proto ${f.proto} to ${d.ifaces[0].ip} port ${f.extPort} -> ${f.target}${f.targetPort ? ' port ' + f.targetPort : ''}  # ${f.descr || ''}`)); if (!F.nat.forwards.length) sim.print('(keine Port-Weiterleitungen)'); return; }
      sim.print('pfctl -s rules | state | nat'); return;
    }
    if ((cmd === 'show' && a1.startsWith('int')) || cmd === 'ifconfig') { d.ifaces.forEach((f, i) => sim.print(`${fwIfName(d, i).padEnd(8)} (${FW_IF[i]})  ${(f.ip ? f.ip + '/' + f.prefix : 'keine Adresse').padEnd(18)} ${neighbor(d, i) ? 'up' : 'down'}${f.helper ? '  DHCP-Relay → ' + f.helper : ''}`)); return; }
    if ((cmd === 'show' && a1 === 'ip') || cmd === 'netstat') { sim.print(...routeTable(d)); if (ip2n(F.gwWan) !== null) sim.print(`S    0.0.0.0/0 [Standard] über ${F.gwWan} (WAN-Gateway)`); return; }
    if (cmd === 'help' || cmd === '?') { sim.print('Befehle der Firewall:', '  show interfaces          Schnittstellen und Adressen', '  show ip route            Routingtabelle', '  pfctl -s rules           Regeln anzeigen', '  pfctl -s state           Zustandstabelle', '  pfctl -s nat             NAT anzeigen', '  pfctl -d / pfctl -e      Filter aus / an (nur zum Testen!)', '  ping <IP>', 'Die eigentliche Konfiguration erfolgt in der Weboberfläche (Doppelklick oder http://<LAN-Adresse> im Browser eines Clients).'); return; }
  }
  if (d.type === 'router' || d.type === 'firewall') {
    if (cmd === 'show' && a1 === 'ip' && (args[1] || '').toLowerCase() === 'route') { sim.print(...routeTable(d)); return; }
    if (cmd === 'show' && a1 === 'ip' && (args[1] || '').toLowerCase().startsWith('int')) {
      sim.print('Interface    IP-Address       Status');
      d.ifaces.forEach((f, i) => sim.print(`${f.name.padEnd(12)} ${(f.ip ? f.ip + '/' + f.prefix : 'unassigned').padEnd(17)}${neighbor(d, i) ? 'up' : 'down'}${f.helper ? '   helper ' + f.helper : ''}`));
      return;
    }
    if (cmd === 'show' && a1 === 'arp') { const e = Object.entries(d.arp); if (!e.length) sim.print('(ARP-Cache leer)'); e.forEach(([ip, m]) => sim.print(`Internet  ${ip.padEnd(16)} ${m}`)); return; }
    if (cmd === 'ping' && args[0]) {
      const r = ipSend(sim, d, args[0], { proto: 'ICMP', app: 'ICMP', title: `Ping: Echo Request an ${args[0]}`, expl: `${d.name} prüft die Erreichbarkeit von ${args[0]}.`, info: 'ICMP Echo Request' });
      if (r.ok) { const rt = route(d, ip2n(args[0])); const b = ipSend(sim, r.dev, r.dev === d ? args[0] : (rt.idx >= 0 ? d.ifaces[rt.idx].ip : firstIP(d)), { proto: 'ICMP', app: 'ICMP', srcIP: args[0], title: 'Ping: Echo Reply', expl: `${r.dev.name} antwortet.`, info: 'ICMP Echo Reply' }); sim.print(b.ok ? 'Success rate is 100 percent (5/5)' : 'Success rate is 0 percent (0/5)'); }
      else sim.print('Success rate is 0 percent (0/5)');
      return;
    }
    if ((cmd === 'traceroute' || cmd === 'tracert') && args[0]) { const r = ipSend(sim, d, args[0], { proto: 'ICMP', app: 'ICMP', title: `Traceroute zu ${args[0]}`, expl: 'Routenverfolgung.', info: 'ICMP' }); if (r.ok) r.trail.forEach((t, i) => sim.print(`  ${i + 1} ${t.ip} (${t.dev.name})`)); else sim.print('  * * * Ziel nicht erreichbar'); return; }
    sim.print(`% Unbekannter Befehl „${raw}“. „help“ zeigt alle Befehle.`); return;
  }
  if (d.type === 'printer') { sim.print('Ein Netzwerkdrucker hat keine Konsole. Teste ihn von einem PC aus, z. B. mit ping.'); return; }
  // Server-Befehle
  if (d.type === 'server') {
    if (cmd === 'icacls') {
      const f = folderByPath(d, raw.slice(6).trim().replace(/^"|"$/g, ''));
      if (!f) { sim.print('Das System kann die angegebene Datei nicht finden.'); return; }
      const ab = { full: '(F)', modify: '(M)', read: '(RX)' };
      acesFor(d, f).forEach((a, i) => sim.print(`${i ? ' '.repeat(f.path.length + 1) : f.path + ' '}${a.who}:${a.inherited ? '(I)' : ''}${a.scope === 'all' ? '(OI)(CI)' : ''}${ab[a.right]}`));
      sim.print('', `Vererbung: ${f.inherit ? 'aktiviert' : 'deaktiviert'}. (I) = geerbt, (OI)(CI) = gilt auch für Unterordner und Dateien, F = Vollzugriff, M = Ändern, RX = Lesen`);
      return;
    }
    if (cmd === 'net' && a1 === 'share') {
      sim.print('Freigabename   Ressource                       Beschreibung', '-------------------------------------------------------------------------------');
      sim.print('C$             C:\\                             Standardfreigabe', 'ADMIN$         C:\\Windows                      Remoteverwaltung');
      if (d.services.adds.promoted) sim.print('NETLOGON       C:\\Windows\\SYSVOL\\sysvol\\…\\SCRIPTS  Freigabe für Anmeldeserver', 'SYSVOL         C:\\Windows\\SYSVOL\\sysvol        Freigabe für Anmeldeserver');
      d.services.file.shares.forEach(s => sim.print(`${s.name.padEnd(15)}${s.path.padEnd(32)}${s.perms.map(p => `${p.who}: ${RIGHTS[p.right]}`).join(', ')}`));
      d.services.print.printers.filter(p => p.shared).forEach(p => sim.print(`${p.share.padEnd(15)}${('IP_' + p.ip).padEnd(32)}Drucker`));
      return;
    }
    if (cmd === 'net' && a1 === 'user') {
      const dir = dirOf(d.domain || d.services.adds.domain);
      if (!dir) { sim.print('Dieser Server ist nicht Mitglied einer Domäne.'); return; }
      sim.print(`Benutzerkonten für \\\\${domainDC(d.domain)?.name}`, '-------------------------------------------------------------------------------');
      dir.users.forEach(u => sim.print(`${u.sam.padEnd(22)}${u.display}${u.enabled ? '' : '  (deaktiviert)'}`));
      return;
    }
    if (cmd === 'dcdiag') {
      const a = d.services.adds;
      if (!a.promoted) { sim.print('Dieser Server ist kein Domänencontroller.'); return; }
      const z = d.services.dns.on && d.services.dns.zones.some(x => x.name.toLowerCase() === a.domain.toLowerCase());
      const own = d.dns === firstIP(d);
      sim.print('Verzeichnisserverdiagnose', '', `   Test wird gestartet: Connectivity ......................... ${d.name} hat den Test Connectivity bestanden.`,
        `   Test wird gestartet: Advertising .......................... ${d.name} hat den Test Advertising bestanden.`,
        `   Test wird gestartet: DNS (Zone ${a.domain}) ............... ${z ? 'bestanden' : 'NICHT bestanden – keine DNS-Zone für die Domäne'}.`,
        `   Test wird gestartet: DNS-Client ........................... ${own ? 'bestanden' : `Warnung – bevorzugter DNS-Server ist ${d.dns || 'leer'}, sollte ${firstIP(d)} sein`}.`,
        `   Test wird gestartet: SysVolCheck .......................... ${d.name} hat den Test SysVolCheck bestanden.`);
      return;
    }
  }
  switch (cmd) {
    case 'hostname': sim.print(d.name); return;
    case 'whoami':
      if (!d.loggedIn) { sim.print(`${d.name.toLowerCase()}\\administrator`); return; }
      if (a1 === '/groups') { const dir = dirOf(d.domain); sim.print('GRUPPENINFORMATIONEN', '-------------------', ...['Jeder', 'VORDEFINIERT\\Benutzer', 'NT-AUTORITÄT\\Authentifizierte Benutzer', ...groupMembersOf(dir, d.loggedIn).map(g => `${netbiosOf(d.domain)}\\${g}`)]); return; }
      sim.print(`${netbiosOf(d.domain).toLowerCase()}\\${d.loggedIn}`); return;
    case 'ipconfig':
      if (a1 === '/flushdns') { d.dnsCache = {}; sim.print('Der DNS-Auflösungscache wurde geleert.'); return; }
      if (a1 === '/displaydns') { const e = Object.entries(d.dnsCache || {}); sim.print(...(e.length ? e.map(([n, ip]) => `    ${n} → ${ip}`) : ['    (Cache leer)'])); return; }
      if (a1 === '/release') { if (!d.dhcp) { sim.print('DHCP ist für diesen Adapter nicht aktiviert.'); return; } release(d); sim.info(d, 'Adresse freigegeben', `${d.name} gibt seine DHCP-Adresse zurück und hat jetzt keine IP-Adresse mehr.`); sim.print(...ipconfigText(d)); return; }
      if (a1 === '/renew') { if (!d.dhcp) { sim.print('DHCP ist für diesen Adapter nicht aktiviert.'); return; } dhcp(sim, d); sim.print(...ipconfigText(d)); return; }
      sim.print(...ipconfigText(d, a1 === '/all')); return;
    case 'ping': { const nIdx = args.findIndex(a => a.toLowerCase() === '-n'); const cnt = nIdx >= 0 ? parseInt(args[nIdx + 1], 10) || 1 : 1; const tgt = args.filter((a, i) => i !== nIdx && i !== nIdx + 1 || nIdx < 0)[0]; if (!tgt) { sim.print('Syntax: ping [-n Anzahl] <IP-Adresse oder Name>'); return; } if (/^-t$/i.test(tgt)) { sim.print('Dauer-Ping (-t) gibt es in der Simulation nicht. Nutze ping -n 4 <Ziel>.'); return; } ping(sim, d, tgt, false, cnt); return; }
    case 'tracert': case 'traceroute': if (!args[0]) { sim.print('Syntax: tracert <IP-Adresse oder Name>'); return; } ping(sim, d, args[0], true); return;
    case 'nslookup': {
      if (!args[0]) { sim.print('Syntax: nslookup <Name>'); return; }
      const dnsDev = S.devices.find(x => firstIP(x) === d.dns);
      sim.print(`Server:  ${dnsDev ? dnsDev.name.toLowerCase() + (suffixOf(dnsDev) ? '.' + suffixOf(dnsDev) : '') : 'Unknown'}`, `Address:  ${d.dns || '–'}`, '');
      const r = dnsLookup(sim, d, args[0], { nocache: true });
      if (r) sim.print(`Name:    ${r.fq}`, `Address:  ${r.ip}`); else sim.print(`*** ${d.dns || 'Unknown'} wurde von ${args[0]} nicht gefunden: Non-existent domain`);
      return;
    }
    case 'arp':
      if (a1 === '-d') { d.arp = {}; sim.print('ARP-Cache gelöscht.'); return; }
      sim.print(`Schnittstelle: ${firstIP(d) || '–'}`, '  Internetadresse       Physische Adresse     Typ');
      Object.entries(d.arp).forEach(([ip, m]) => sim.print(`  ${ip.padEnd(21)} ${m.replace(/:/g, '-').toLowerCase().padEnd(21)} dynamisch`));
      if (!Object.keys(d.arp).length) sim.print('  (keine Einträge)');
      return;
    case 'start': case 'curl': case 'browser': if (!args[0]) { sim.print('Syntax: start http://intranet'); return; } http(sim, d, args[0]); return;
    case 'login': case 'anmelden': login(sim, d, args[0]); return;
    case 'logout': case 'abmelden': case 'logoff': d.loggedIn = ''; d.drives = {}; d.printers = []; sim.print('Abgemeldet.'); return;
    case 'add-computer': {
      const dn = raw.match(/-DomainName\s+(\S+)/i), cr = raw.match(/-Credential\s+(\S+)/i);
      if (!dn || !cr) { sim.print('Syntax: Add-Computer -DomainName seepark.local -Credential SEEPARK\\adm.l.schulz'); return; }
      joinDomain(sim, d, dn[1], cr[1]); return;
    }
    case 'remove-computer': leaveDomain(sim, d); return;
    case 'gpupdate': gpupdate(sim, d); return;
    case 'gpresult': sim.print(...gpresultText(d)); return;
    case 'dir': fileOp(sim, d, raw.slice(3).trim(), 'list'); return;
    case 'mkdir': case 'md': { const p = raw.slice(cmd0.length).trim().replace(/^"|"$/g, ''); const i = p.lastIndexOf('\\'); if (i < 3) { sim.print('Syntax: mkdir S:\\IT\\Neuer Ordner'); return; } fileOp(sim, d, p.slice(0, i), 'mkdir', p.slice(i + 1)); return; }
    case 'echo': {
      const m = raw.match(/>\s*"?(.+?)"?\s*$/);
      if (!m) { sim.print(raw.slice(5)); return; }
      const p = m[1], i = p.lastIndexOf('\\'); if (i < 2) { sim.print('Syntax: echo test > S:\\Ordner\\datei.txt'); return; }
      fileOp(sim, d, p.slice(0, i), 'write', p.slice(i + 1)); return;
    }
    case 'net':
      if (a1 === 'use') {
        if (!args[1]) { const e = Object.entries(d.drives || {}); sim.print(e.length ? e.map(([l, p]) => `OK           ${l}:        ${p}`).join('\n') : 'Es sind keine Einträge in der Liste.'); return; }
        const letter = /^[a-z]:$/i.test(args[1]) ? args[1][0] : null;
        if (letter && (args[2] || '').toLowerCase() === '/delete') { delete (d.drives || {})[letter.toUpperCase()]; sim.print(`${letter.toUpperCase()}: wurde erfolgreich gelöscht.`); return; }
        netUse(sim, d, letter ? args[2] : args[1], letter); return;
      }
      break;
    case 'print': if (!args[0]) { sim.print('Syntax: print \\\\DC01\\Stationsdrucker-1'); return; } printJob(sim, d, args[0]); return;
  }
  sim.print(`Der Befehl „${cmd0}“ ist entweder falsch geschrieben oder konnte nicht gefunden werden. „help“ zeigt alle Befehle.`);
}

/* ---------- Netzwerk-Check ---------- */
function check() {
  const out = [], seen = {};
  const add = (level, d, msg) => out.push({ level, dev: d?.id, name: d?.name || '', msg });
  S.devices.forEach(d => {
    if (!isUp(d)) add('err', d, `ist ausgeschaltet oder startet nicht${d.hw?.reason ? ' (' + d.hw.reason + ')' : ''}.`);
    if (d.type !== 'switch' && !d.ifaces.some((_, i) => linkAt(d.id, i))) add('warn', d, 'ist nicht verkabelt.');
    d.ifaces.forEach(f => {
      if (f.ip && ip2n(f.ip) === null) add('err', d, `hat eine ungültige IP-Adresse „${f.ip}“.`);
      const n = ip2n(f.ip); if (n === null || f.ip.startsWith('169.254.')) return;
      if (seen[f.ip] && seen[f.ip] !== d) add('err', d, `nutzt dieselbe IP ${f.ip} wie ${seen[f.ip].name} (IP-Konflikt).`); else seen[f.ip] = d;
    });
    if (isHost(d)) {
      const f = d.ifaces[0], n = ip2n(f.ip);
      if (!f.ip) add(d.dhcp ? 'warn' : 'err', d, d.dhcp ? 'hat noch keine DHCP-Adresse (Konsole: ipconfig /renew).' : 'hat keine IP-Adresse.');
      if (f.ip.startsWith('169.254.')) add('err', d, `hat nur eine APIPA-Adresse ${f.ip} (kein DHCP-Server erreichbar).`);
      if (n !== null && !f.ip.startsWith('169.254.')) {
        const gw = ip2n(d.gw);
        if (d.gw && gw === null) add('err', d, `hat ein ungültiges Gateway „${d.gw}“.`);
        else if (gw !== null && !sameNet(n, gw, f.prefix)) add('err', d, `Gateway ${d.gw} liegt nicht im eigenen Netz.`);
        else if (gw === null && d.type !== 'printer') add('warn', d, 'hat kein Standardgateway (nur das eigene Netz ist erreichbar).');
        else if (gw !== null && !S.devices.some(x => hasIP(x, gw))) add('err', d, `Gateway ${d.gw} gibt es im Netz nicht.`);
        if (d.type !== 'printer' && !d.dns && isPrivate(f.ip)) add('warn', d, 'hat keinen DNS-Server (Namen und Domäne funktionieren nicht).');
        else if (d.dns && !S.devices.some(x => firstIP(x) === d.dns && x.services?.dns?.on)) add('warn', d, `DNS-Server ${d.dns} ist kein aktiver DNS-Server.`);
      }
      if (d.domain && !d.services?.adds?.promoted) {
        const dir = dirOf(d.domain);
        if (!dir) add('warn', d, `ist in der Domäne „${d.domain}“, aber kein Domänencontroller stellt sie bereit.`);
        else if (!findComputer(dir, d.name)) add('err', d, 'hat kein Computerkonto im Active Directory (Vertrauensstellung gestört).');
      }
    }
    if (d.type === 'firewall') {
      const F = d.fw;
      if (!F.enabled) add('err', d, 'Paketfilter ist ausgeschaltet (pfctl -d) – alles wird durchgelassen.');
      if (F.draft) add('warn', d, 'Es gibt Änderungen an Regeln/NAT, die noch nicht angewendet wurden.');
      d.ifaces.forEach((f, i) => { if (i > 1 && f.ip && linkAt(d.id, i) && !F.rules.some(r => r.iface === i && !r.disabled)) add('warn', d, `${fwIfName(d, i)} hat keine Regeln – dort wird alles gesperrt.`); });
    }
    if (isL3(d)) {
      const nets = {};
      d.ifaces.forEach((f, i) => {
        const n = ip2n(f.ip);
        if (linkAt(d.id, i) && !f.ip) add('warn', d, `Port ${f.name} ist verkabelt, hat aber keine IP-Adresse.`);
        if (n === null) return;
        const k = netOf(n, f.prefix) + '/' + f.prefix;
        if (nets[k]) add('err', d, `${nets[k]} und ${f.name} liegen im selben Netz.`); else nets[k] = f.name;
        if (f.helper && ip2n(f.helper) === null) add('err', d, `Helper-Adresse an ${f.name} ist ungültig.`);
      });
    }
    if (d.services) {
      const s = d.services;
      if (s.adds.on && !s.adds.promoted) add('warn', d, 'hat die Rolle AD DS, ist aber noch nicht zum Domänencontroller heraufgestuft.');
      if (s.adds.promoted && !s.dns.on) add('warn', d, 'ist Domänencontroller ohne DNS-Server. Active Directory braucht DNS.');
      if (s.adds.promoted && d.dns && d.dns !== firstIP(d)) add('warn', d, 'ist Domänencontroller, sollte als DNS-Server aber sich selbst eintragen.');
      if (s.dhcp.on) {
        if (!dhcpAllowed(d).ok) add('warn', d, 'DHCP-Server ist nicht autorisiert und verteilt keine Adressen.');
        if (!scopesOf(d).length) add('warn', d, 'DHCP ist installiert, aber es gibt keinen aktiven Bereich.');
        scopesOf(d, true).forEach(x => { const g = ip2n(x.gw); if (g !== null && !sameNet(g, x.startN, x.prefix)) add('err', d, `Bereich „${x.name}“: Router ${x.gw} liegt nicht im Bereichsnetz.`); });
      }
      if (d.dhcp && (s.dhcp.on || s.adds.on || s.dns.on)) add('warn', d, 'Server mit diesen Rollen brauchen eine feste IP-Adresse, nicht DHCP.');
    }
  });
  return out;
}

/* ---------- Fortschritt der Wochenaufgabe ---------- */
function weekProgress() {
  const srv = byName('DC01') || S.devices.find(d => d.type === 'server');
  const cl = byName('CL-ST1-01') || S.devices.find(d => d.type === 'pc');
  const s = srv?.services, f = srv?.ifaces[0];
  const dir = s?.adds?.promoted ? s.adds.dir : null;
  const ok = (c, text, hint) => ({ ok: !!c, text, hint });
  const ou = p => dir && ouByPath(dir, p);
  const user = n => findUser(dir, n);
  const inOU = (o, p) => o && ou(p) && o.ou === ou(p).id;
  const grp = n => findGroup(dir, n);
  const scope = s && s.dhcp.scopes.find(x => x.start === '192.168.10.100' && x.end === '192.168.10.200');
  const zone = s && s.dns.on && s.dns.zones.some(z => z.name.toLowerCase() === 'seepark.local');
  const data = srv && srv.disks.flatMap(k => k.vols).find(v => v.letter === 'E');
  const sh = srv && shareOf(srv, 'Abteilungen');
  const acc = (u, sub) => sh && srv && s.adds.promoted ? access(srv, u, 'Abteilungen', sub).eff : 'none';
  const W = r => RANK[r] >= RANK.modify, R0 = r => RANK[r] < RANK.read;
  const pr = s && s.print.printers.find(p => p.name.toLowerCase() === 'stationsdrucker-1');
  const gpoBy = test => dir && dir.gpos.find(test);
  const linked = (g, p) => g && ou(p) && (dir.links[ou(p).id] || []).includes(g.id);
  const gD = gpoBy(g => (g.drives || []).some(x => x.letter === 'S' && x.path.toLowerCase() === '\\\\dc01\\abteilungen'));
  const gP = gpoBy(g => (g.printers || []).some(x => x.path.toLowerCase() === '\\\\dc01\\stationsdrucker-1'));
  const res = dir && cl && findComputer(dir, cl.name) ? gpResult(dir, 'm.becker', cl.name) : null;
  const members = (g, list) => grp(g) && list.every(m => grp(g).members.map(x => x.toLowerCase()).includes(m));
  return [
    { day: 1, title: 'Server bereitstellen', items: [
      ok(srv && srv.name === 'DC01', 'Server heißt DC01', 'Server-Manager → Lokaler Server → Computername'),
      ok(f && !srv.dhcp && f.ip === '192.168.10.10' && f.prefix === 24, 'Feste IP-Adresse 192.168.10.10/24', 'Lokaler Server → Ethernet'),
      ok(srv && srv.gw === '192.168.10.1', 'Gateway 192.168.10.1'),
      ok(srv && srv.dns === '192.168.10.10', 'DNS-Server 192.168.10.10 (der Server selbst)'),
      ok(s && s.adds.on, 'Rolle Active Directory-Domänendienste installiert', 'Verwalten → Rollen und Features hinzufügen'),
      ok(s && s.dhcp.on, 'Rolle DHCP-Server installiert'),
      ok(srv && ['tools-adds', 'gpmc', 'tools-dhcp'].every(x => srv.features.includes(x)), 'Verwaltungstools installiert (AD DS, GPO, DHCP)', 'Beim Hinzufügen der Rolle „Features hinzufügen“ mit Verwaltungstools wählen'),
    ] },
    { day: 2, title: 'Domäne, Benutzer, Gruppen', items: [
      ok(s && s.adds.promoted && s.adds.domain.toLowerCase() === 'seepark.local', 'Domänencontroller für seepark.local', 'Fahne im Server-Manager → Server zu einem Domänencontroller heraufstufen'),
      ok(s && s.adds.netbios === 'SEEPARK', 'NetBIOS-Name SEEPARK'),
      ok(zone, 'DNS-Zone seepark.local vorhanden'),
      ok(s && s.dhcp.authorized, 'DHCP-Server autorisiert', 'Fahne → DHCP-Konfiguration abschließen'),
      ok(scope && scope.active && scope.prefix === 24, 'Bereich 192.168.10.100–200 (/24) aktiv'),
      ok(scope && scope.gw === '192.168.10.1' && scope.dns === '192.168.10.10' && (scope.domain || '').toLowerCase() === 'seepark.local', 'Bereichsoptionen: Router .1, DNS .10, Domäne seepark.local'),
      ok(ou('Klinik/Benutzer') && ou('Klinik/Gruppen') && ou('Klinik/Computer'), 'OU-Struktur Klinik → Benutzer, Gruppen, Computer'),
      ok(['l.schulz', 'adm.l.schulz', 'm.becker', 's.yilmaz'].every(n => inOU(user(n), 'Klinik/Benutzer')), 'Vier Benutzer in Klinik/Benutzer angelegt'),
      ok(['IT', 'Stationsleitung', 'Station 1', 'Station 2'].every(n => inOU(grp(n), 'Klinik/Gruppen') && grp(n).scope === 'Global' && grp(n).type === 'Sicherheit'), 'Vier globale Sicherheitsgruppen in Klinik/Gruppen'),
      ok(members('IT', ['l.schulz']) && members('Station 1', ['m.becker']) && members('Station 2', ['s.yilmaz']) && members('Stationsleitung', ['s.yilmaz']) && members('Domänen-Admins', ['adm.l.schulz']), 'Gruppenmitgliedschaften stimmen (inkl. adm.l.schulz in Domänen-Admins)'),
      ok(cl && cl.dhcp && cl.ifaces[0].ip.startsWith('192.168.10.') && cl.ifaces[0].ip !== '', 'Client hat eine Adresse per DHCP', 'Auf dem Client: ipconfig /renew'),
      ok(cl && cl.name === 'CL-ST1-01', 'Client heißt CL-ST1-01'),
      ok(cl && dir && inOU(findComputer(dir, cl.name), 'Klinik/Computer'), 'Client ist in der Domäne, Computerkonto liegt in Klinik/Computer', 'Domäne beitreten, dann Computerkonto in AD-Benutzer und -Computer verschieben'),
      ok(cl && cl.loggedIn === 'm.becker', 'm.becker ist am Client angemeldet', 'Konsole des Clients: login m.becker'),
    ] },
    { day: 3, title: 'Festplatte und Abteilungsordner', items: [
      ok(data && data.fs === 'NTFS' && data.label === 'Daten', 'Laufwerk E: (NTFS, Bezeichnung „Daten“)', 'Datenträgerverwaltung: Festplatte hinzufügen, online, initialisieren, Volume anlegen'),
      ok(srv && ['E:\\Abteilungen\\IT', 'E:\\Abteilungen\\Stationen\\Station 1', 'E:\\Abteilungen\\Stationen\\Station 2'].every(p => folderByPath(srv, p)), 'Ordnerstruktur E:\\Abteilungen angelegt'),
      ok(sh && sh.path.toLowerCase() === 'e:\\abteilungen' && sh.perms.some(p => p.who === 'Authentifizierte Benutzer' && RANK[p.right] >= RANK.modify), 'Freigabe „Abteilungen“, Authentifizierte Benutzer: Ändern'),
      ok(W(acc('m.becker', 'Stationen\\Station 1')) && R0(acc('m.becker', 'Stationen\\Station 2')) && R0(acc('m.becker', 'IT')), 'm.becker: schreibt in Station 1, kein Zugriff auf Station 2 und IT'),
      ok(W(acc('s.yilmaz', 'Stationen\\Station 1')) && W(acc('s.yilmaz', 'Stationen\\Station 2')), 's.yilmaz: schreibt in Station 1 und Station 2'),
      ok(W(acc('l.schulz', 'IT')) && !W(acc('l.schulz', 'Stationen\\Station 1')) && !W(acc('l.schulz', 'Stationen\\Station 2')), 'l.schulz: schreibt in IT, nicht in den Stationen'),
      ok(sh && sh.abe, 'Zugriffsbasierte Aufzählung aktiviert (Tipp)'),
    ] },
    { day: 4, title: 'Druckserver und GPOs', items: [
      ok(s && s.print.on, 'Rolle Druck- und Dokumentdienste (Druckserver)'),
      ok(pr && pr.ip === '192.168.10.50' && pr.shared && pr.share.toLowerCase() === 'stationsdrucker-1', 'Stationsdrucker-1 an 192.168.10.50 freigegeben', 'Druckverwaltung → Drucker hinzufügen'),
      ok(gD && linked(gD, 'Klinik/Benutzer'), 'GPO mit Laufwerk S: → \\\\DC01\\Abteilungen, verknüpft mit Klinik/Benutzer'),
      ok(gP && linked(gP, 'Klinik/Benutzer'), 'GPO mit Drucker \\\\DC01\\Stationsdrucker-1, verknüpft mit Klinik/Benutzer'),
      ok(res?.user && res.user.drives.S && res.user.printers.some(p => p.path.toLowerCase() === '\\\\dc01\\stationsdrucker-1'), 'Für m.becker auf CL-ST1-01 gelten S: und der Drucker (gpresult)'),
      ok(cl && cl.loggedIn === 'm.becker' && cl.drives?.S, 'm.becker hat sich neu angemeldet und S: ist verbunden', 'Client: gpupdate /force, logout, login m.becker'),
    ] },
  ];
}

/* ---------- Vorlagen ---------- */
function silentDhcp() { S.devices.filter(d => isHost(d) && d.dhcp).forEach(d => dhcp(new Sim({ showArp: false }), d)); S.devices.forEach(d => { d.arp = {}; d.mact = {}; d.dnsCache = {}; }); }
function setHost(d, ip, gw, dns, extra = {}) { d.dhcp = false; d.ifaces[0].ip = ip; d.ifaces[0].prefix = 24; d.gw = gw; d.dns = dns; Object.assign(d, extra); }
const ALL_TOOLS = ['tools-adds', 'gpmc', 'tools-dns', 'tools-dhcp', 'tools-print'];
function scenarioDC(dc, o) {
  const s = dc.services, dom = 'seepark.local';
  dc.domain = dom; dc.features = [...ALL_TOOLS];
  s.adds = { on: true, promoted: true, domain: dom, netbios: 'SEEPARK', level: 'Windows Server 2025', dir: newDir(dc.name) };
  const dir = s.adds.dir;
  const kl = addOU(dir, 'Klinik', null), ub = addOU(dir, 'Benutzer', kl.id), ug = addOU(dir, 'Gruppen', kl.id), uc = addOU(dir, 'Computer', kl.id);
  const U = (sam, first, last, display) => dir.users.push({ sam, first, last, display, ou: ub.id, enabled: true, desc: '' });
  U('l.schulz', 'Lena', 'Schulz', 'Lena Schulz'); U('adm.l.schulz', 'Lena', 'Schulz', 'Lena Schulz (Admin)'); U('m.becker', 'Max', 'Becker', 'Max Becker'); U('s.yilmaz', 'Sara', 'Yilmaz', 'Sara Yilmaz');
  const G = (name, members) => dir.groups.push({ name, ou: ug.id, scope: 'Global', type: 'Sicherheit', members, desc: '' });
  G('IT', ['l.schulz']); G('Stationsleitung', ['s.yilmaz']); G('Station 1', ['m.becker']); G('Station 2', ['s.yilmaz']);
  findGroup(dir, 'Domänen-Admins').members.push('adm.l.schulz');
  (o.computers || []).forEach(n => dir.computers.push({ name: n, ou: uc.id }));
  dir.gpos.push(
    { id: 'gpo-lw', name: 'Laufwerke Abteilungen', enabled: true, filter: ['Authentifizierte Benutzer'], set: {}, drives: [{ letter: 'S', path: '\\\\DC01\\Abteilungen', label: 'Abteilungen', action: 'Aktualisieren', target: '' }], printers: [] },
    { id: 'gpo-dr', name: 'Drucker Station 1', enabled: true, filter: ['Authentifizierte Benutzer'], set: {}, drives: [], printers: [{ path: '\\\\DC01\\Stationsdrucker-1', def: true, action: 'Aktualisieren', target: 'Station 1' }] },
    { id: 'gpo-bs', name: 'Bildschirmsperre', enabled: true, filter: ['Authentifizierte Benutzer'], set: { saverTimeout: { on: true, value: 600 }, saverSecure: { on: true } }, drives: [], printers: [] },
  );
  dir.links[ub.id] = ['gpo-lw', 'gpo-dr', 'gpo-bs'];
  s.dns = { on: true, zones: [{ name: dom, dynamic: true, records: o.records }] };
  s.dhcp = { on: true, authorized: true, scopes: o.scopes };
  // Datenträger E: mit Abteilungsordnern
  const disk = addDisk(dc, 20); disk.online = true; disk.init = 'GPT';
  addVolume(dc, disk, { letter: 'E', label: 'Daten', fs: 'NTFS', size: 20 });
  const root = folderByPath(dc, 'E:\\');
  const abt = addFolder(dc, root, 'Abteilungen'); disableInherit(dc, abt, false);
  abt.acl = [{ who: 'Administratoren', right: 'full', scope: 'all' }, { who: 'SYSTEM', right: 'full', scope: 'all' }, { who: 'Authentifizierte Benutzer', right: 'read', scope: 'this' }];
  const it = addFolder(dc, abt, 'IT'); it.acl = [{ who: 'IT', right: 'modify', scope: 'all' }];
  const st = addFolder(dc, abt, 'Stationen'); st.acl = [{ who: 'Station 1', right: 'read', scope: 'this' }, { who: 'Station 2', right: 'read', scope: 'this' }, { who: 'Stationsleitung', right: 'read', scope: 'this' }];
  const s1 = addFolder(dc, st, 'Station 1'); s1.acl = [{ who: 'Station 1', right: 'modify', scope: 'all' }, { who: 'Stationsleitung', right: 'modify', scope: 'all' }];
  const s2 = addFolder(dc, st, 'Station 2'); s2.acl = [{ who: 'Station 2', right: 'modify', scope: 'all' }, { who: 'Stationsleitung', right: 'modify', scope: 'all' }];
  s1.files = ['Dienstplan.xlsx']; s2.files = ['Übergabe.docx']; it.files = ['Netzplan.pdf'];
  s.file = { on: true, fsrm: false, shares: [{ name: 'Abteilungen', path: 'E:\\Abteilungen', perms: [{ who: 'Authentifizierte Benutzer', right: 'modify' }], abe: true }] };
  s.print = { on: true, printers: o.printers.map(([name, ip]) => ({ name, ip, driver: 'Generic / Text Only', shared: true, share: name, allow: [] })) };
}
function presetKlinik() {
  S = { devices: [], links: [], zones: [], seq: 1 };
  S.zones = [
    { x: 40, y: 230, w: 640, h: 380, label: 'Haus A · Serverraum, IT, Station 1 · 192.168.10.0/24', color: '#0e7490' },
    { x: 720, y: 230, w: 400, h: 380, label: 'Haus B · Station 2 · 192.168.20.0/24', color: '#7c3aed' },
  ];
  const rt = makeDevice('router', 580, 120, { name: 'RT-01' });
  rt.ifaces[0].ip = '192.168.10.1'; rt.ifaces[1].ip = '192.168.20.1'; rt.ifaces[1].helper = '192.168.10.10';
  const swA = makeDevice('switch', 360, 310, { name: 'SW-HAUS-A' });
  const swB = makeDevice('switch', 920, 310, { name: 'SW-HAUS-B' });
  const dc = makeDevice('server', 110, 450, { name: 'DC01' });
  setHost(dc, '192.168.10.10', '192.168.10.1', '192.168.10.10');
  scenarioDC(dc, {
    computers: ['INTRA01', 'CL-IT-01', 'CL-ST1-01', 'CL-ST2-01', 'CL-SL-01'],
    records: [{ name: 'intranet', ip: '192.168.10.20' }, { name: 'stationsdrucker-1', ip: '192.168.10.50' }, { name: 'stationsdrucker-2', ip: '192.168.20.50' }],
    scopes: [
      { id: uid('sc'), name: 'Klinik Haus A', start: '192.168.10.100', end: '192.168.10.200', prefix: 24, gw: '192.168.10.1', dns: '192.168.10.10', domain: 'seepark.local', lease: 8, active: true },
      { id: uid('sc'), name: 'Station 2 Haus B', start: '192.168.20.100', end: '192.168.20.200', prefix: 24, gw: '192.168.20.1', dns: '192.168.10.10', domain: 'seepark.local', lease: 8, active: true },
    ],
    printers: [['Stationsdrucker-1', '192.168.10.50'], ['Stationsdrucker-2', '192.168.20.50']],
  });
  const web = makeDevice('server', 250, 530, { name: 'INTRA01' });
  setHost(web, '192.168.10.20', '192.168.10.1', '192.168.10.10', { domain: 'seepark.local' });
  web.services.web = { on: true, title: 'Intranet Klinik am Seepark', body: 'Willkommen im Intranet der Klinik am Seepark!\n\n## Aktuelles\nAb Montag melden sich alle Mitarbeitenden mit ihrem Domänenkonto an.\nDas Abteilungslaufwerk S: ersetzt die USB-Sticks.\n\n## Speiseplan heute\nGemüselasagne oder Hähnchen mit Reis, dazu Salat.\n\n## IT-Service\nLena Schulz, Durchwahl 210' }; web.features = [];
  const it = makeDevice('pc', 400, 530, { name: 'CL-IT-01' }); it.domain = 'seepark.local';
  const st1 = makeDevice('pc', 540, 450, { name: 'CL-ST1-01' }); st1.domain = 'seepark.local';
  const p1 = makeDevice('printer', 590, 560, { name: 'Stationsdrucker-1' }); setHost(p1, '192.168.10.50', '192.168.10.1', '');
  const st2 = makeDevice('pc', 820, 470, { name: 'CL-ST2-01' }); st2.domain = 'seepark.local';
  const sl = makeDevice('pc', 960, 540, { name: 'CL-SL-01' }); sl.domain = 'seepark.local';
  const p2 = makeDevice('printer', 1060, 440, { name: 'Stationsdrucker-2' }); setHost(p2, '192.168.20.50', '192.168.20.1', '');
  connect(rt, swA, 0, 0); connect(rt, swB, 1, 0);
  [dc, web, it, st1, p1].forEach(d => connect(swA, d));
  [st2, sl, p2].forEach(d => connect(swB, d));
  silentDhcp();
}
function presetTest() {
  S = { devices: [], links: [], zones: [{ x: 60, y: 200, w: 760, h: 360, label: 'Testumgebung der Woche · fertig eingerichtet · 192.168.10.0/24', color: '#0e7490' }], seq: 1 };
  const rt = makeDevice('router', 440, 110, { name: 'RT-01' }); rt.ifaces[0].ip = '192.168.10.1';
  const sw = makeDevice('switch', 440, 290, { name: 'SW-01' });
  const dc = makeDevice('server', 200, 450, { name: 'DC01' });
  setHost(dc, '192.168.10.10', '192.168.10.1', '192.168.10.10');
  scenarioDC(dc, {
    computers: ['CL-ST1-01'], records: [{ name: 'stationsdrucker-1', ip: '192.168.10.50' }],
    scopes: [{ id: uid('sc'), name: 'Klinik', start: '192.168.10.100', end: '192.168.10.200', prefix: 24, gw: '192.168.10.1', dns: '192.168.10.10', domain: 'seepark.local', lease: 8, active: true }],
    printers: [['Stationsdrucker-1', '192.168.10.50']],
  });
  const cl = makeDevice('pc', 440, 470, { name: 'CL-ST1-01' }); cl.domain = 'seepark.local';
  const pr = makeDevice('printer', 680, 450, { name: 'Stationsdrucker-1' }); setHost(pr, '192.168.10.50', '192.168.10.1', '');
  connect(rt, sw, 0, 0); [dc, cl, pr].forEach(d => connect(sw, d));
  silentDhcp();
}
function presetWoche() {
  S = { devices: [], links: [], zones: [{ x: 60, y: 200, w: 760, h: 360, label: 'Wochenaufgabe · frisch installierter Server · 192.168.10.0/24', color: '#ea580c' }], seq: 1 };
  const rt = makeDevice('router', 440, 110, { name: 'RT-01' }); rt.ifaces[0].ip = '192.168.10.1';
  const sw = makeDevice('switch', 440, 290, { name: 'SW-01' });
  const srv = makeDevice('server', 200, 450, { name: 'WIN-7KQ2M4H1' }); srv.dhcp = true;
  const cl = makeDevice('pc', 440, 470, { name: 'DESKTOP-9F3LX2' });
  const pr = makeDevice('printer', 680, 450, { name: 'Stationsdrucker-1' }); setHost(pr, '192.168.10.50', '192.168.10.1', '');
  connect(rt, sw, 0, 0); [srv, cl, pr].forEach(d => connect(sw, d));
  silentDhcp();
}
function presetFirewall() {
  presetKlinik();
  const rt = byName('RT-01'); removeDevice(rt.id);
  S.zones = [
    { id: uid('z'), x: 40, y: 230, w: 640, h: 380, label: 'LAN · Haus A · Serverraum, IT, Station 1 · 192.168.10.0/24', color: '#0e7490' },
    { id: uid('z'), x: 720, y: 230, w: 400, h: 380, label: 'OPT1 „HAUSB“ · Station 2 · 192.168.20.0/24', color: '#7c3aed' },
    { id: uid('z'), x: 40, y: -190, w: 400, h: 230, label: 'OPT2 „DMZ“ · öffentlicher Webserver · 192.168.50.0/24', color: '#ea580c' },
    { id: uid('z'), x: 720, y: -190, w: 400, h: 230, label: 'WAN · „Internet“ (Testnetz) · 203.0.113.0/24', color: '#64748b' },
  ];
  const fw = makeDevice('firewall', 580, 110, { name: 'FW-01' });
  fw.ifaces[0].ip = '203.0.113.2'; fw.ifaces[1].ip = '192.168.10.1'; fw.ifaces[2].ip = '192.168.20.1'; fw.ifaces[2].helper = '192.168.10.10'; fw.ifaces[3].ip = '192.168.50.1';
  fw.fw.ifdesc = ['WAN', 'LAN', 'HAUSB', 'DMZ'];
  fw.fw.rules.push(
    fwRule({ iface: 2, src: { type: 'ifnet', iface: 2 }, descr: 'Haus B darf überallhin' }),
    fwRule({ iface: 3, proto: 'UDP', src: { type: 'ifnet', iface: 3 }, dst: { type: 'host', value: '192.168.10.10' }, dport: '53', descr: 'DMZ: DNS-Anfragen an DC01' }),
    fwRule({ iface: 3, action: 'block', src: { type: 'ifnet', iface: 3 }, dst: { type: 'ifnet', iface: 1 }, descr: 'DMZ darf nicht ins LAN', log: true }),
    fwRule({ iface: 3, src: { type: 'ifnet', iface: 3 }, descr: 'DMZ darf ins Internet' }),
    fwRule({ iface: 0, proto: 'TCP', dst: { type: 'host', value: '192.168.50.10' }, dport: '80', descr: 'NAT: Webseite der Klinik (WEB01)' }),
  );
  fw.fw.nat.forwards.push({ id: uid('pf'), proto: 'TCP', extPort: '80', target: '192.168.50.10', targetPort: '80', descr: 'Webseite der Klinik' });
  fw.fw.aliases.push({ name: 'SERVER_LAN', type: 'host', values: ['192.168.10.10', '192.168.10.20'], descr: 'Server im LAN' });
  const swA = byName('SW-HAUS-A'), swB = byName('SW-HAUS-B');
  const swD = makeDevice('switch', 240, -60, { name: 'SW-DMZ' });
  const web = makeDevice('server', 120, -10, { name: 'WEB01' }); setHost(web, '192.168.50.10', '192.168.50.1', '192.168.10.10');
  web.services.web = { on: true, title: 'Klinik am Seepark – Öffentliche Webseite', body: 'Herzlich willkommen in der Klinik am Seepark!\n\n## Besuchszeiten\nTäglich von 10 bis 19 Uhr.\n\n## Notfall\nDie Notaufnahme ist rund um die Uhr geöffnet.' }; web.features = [];
  const swI = makeDevice('switch', 920, -60, { name: 'SW-INTERNET' });
  const ext = makeDevice('server', 1050, -10, { name: 'PORTAL-EXTERN' }); setHost(ext, '203.0.113.80', '203.0.113.2', '');
  ext.services.web = { on: true, title: 'Gesundheitsportal (Internet)', body: 'Dies ist eine Seite „im Internet“.\n\nWenn du sie von einem Klinik-PC aus siehst, hat die Firewall die Verbindung erlaubt und per NAT übersetzt.' }; ext.features = [];
  const ho = makeDevice('pc', 820, -20, { name: 'HOMEOFFICE' }); setHost(ho, '203.0.113.50', '203.0.113.2', ''); ho.dhcp = false;
  connect(fw, swI, 0, 0); connect(fw, swA, 1, 0); connect(fw, swB, 2, 0); connect(fw, swD, 3, 0);
  connect(swD, web); connect(swI, ext); connect(swI, ho);
  const z = byName('DC01').services.dns.zones[0]; z.records.push({ name: 'www', ip: '192.168.50.10' }, { name: 'portal', ip: '203.0.113.80' }, { name: 'firewall', ip: '192.168.10.1' });
  silentDhcp();
  fw.fw.states = []; fw.fw.natStates = []; fw.fw.log = [];
}
function presetEmpty() { S = { devices: [], links: [], zones: [], seq: 1 }; }
const PRESETS = { klinik: presetKlinik, firewall: presetFirewall, test: presetTest, woche: presetWoche, leer: presetEmpty };

function serialize() { return JSON.stringify({ app: 'seepark-netz', v: 2, devices: S.devices, links: S.links, zones: S.zones, seq: S.seq, sec: S.sec || null }); }
function load(obj) {
  if (!obj || !Array.isArray(obj.devices) || !Array.isArray(obj.links)) throw new Error('Keine gültige Netzwerk-Datei.');
  if (obj.v !== 2) throw new Error('Die Datei stammt aus einer älteren Version des Labors und kann nicht geladen werden.');
  obj.devices.forEach(d => {
    if (!TYPES[d.type]) throw new Error(`Unbekannter Gerätetyp „${d.type}“.`);
    d.arp = d.arp || {}; d.mact = d.mact || {}; d.leases = d.leases || []; d.dnsCache = d.dnsCache || {};
    if (d.type === 'firewall') { const keep = d.fw; fwDefaults(d); d.fw = Object.assign(d.fw, keep || {}); }
    if (d.type === 'server') {
      const def = defaultServices();
      d.services = Object.assign(def, d.services || {});
      d.features = d.features || []; d.disks = d.disks || []; d.folders = d.folders || [];
    }
  });
  S = { devices: obj.devices, links: obj.links, zones: obj.zones || [], seq: Math.max(obj.seq || 1, 1000) };
  if (obj.sec) S.sec = obj.sec;
}

return {
  HOOKS, portOpen, ipSend, tcpConnect, eph, sameNet, setHost, silentDhcp, fwDefaults, scenarioDC, presetFirewall,
  TYPES, COLORS, RIGHTS, RANK, SPECIALS, GP_SETTINGS, ALL_TOOLS, state: () => S, byId, byName, uid, ip2n, n2ip, parsePrefix, maskStr, sameNet, makeDevice, connect,
  isUp, isL3, FW_IF, fwRule, fwIfName, fwRuleText, fwSpecText, isPrivate,
  removeDevice, removeLink, neighbor, linkAt, l2Endpoints, firstIP, isHost, Sim, runCommand, ipconfigText, routeTable, dhcp, release, check, PRESETS,
  serialize, load, resetL2, scopesOf, dhcpAllowed, dnsAnswer, dynamicRecords, domainDC, dirOf, netbiosOf, newDir, ouPath, ouLabel, ouByPath, addOU,
  principalsOfDir, findUser, findGroup, findComputer, groupMembersOf, gpResult, folderByPath, folderById, childFolders, addFolder, removeFolder,
  acesFor, disableInherit, access, localAccess, addDisk, addVolume, usedLetters, shareOf, weekProgress, gpresultText,
};
})();
