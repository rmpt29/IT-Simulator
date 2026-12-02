'use strict';
/* Klinik am Seepark – IT-Sicherheit: Engine (ohne Browser-Abhängigkeit)
   Simulierte Angriffe (Red Team), IDS/IPS, SIEM mit Korrelation, Abwehrmaßnahmen (Blue Team), Schwachstellenscan.
   Alles läuft nur im Simulator: Es wird kein echter Angriffscode erzeugt. */
const SEC = (() => {
const N = NET;
const S = () => N.state();
const byName = n => N.byName(n);
const ipOf = d => N.firstIP(d);

/* ======================= Zustand ======================= */
const DEFAULT_IDS = [
  'alert tcp any any -> $HOME_NET any (msg:"ET SCAN Nmap SYN-Portscan"; content:"nmap-syn"; threshold:count 6; priority:2; sid:2000001;)',
  'alert icmp any any -> any any (msg:"ET SCAN ICMP Ping-Sweep"; content:"ping-sweep"; threshold:count 5; priority:3; sid:2000002;)',
  'alert udp any any -> $HOME_NET 88 (msg:"Kerberos: viele Anmeldeversuche (Password Spraying)"; content:"krb-spray"; threshold:count 5; priority:1; sid:2000003;)',
  'alert tcp any any -> $HOME_NET 80 (msg:"ET WEB SQL-Injection-Versuch (OR 1=1)"; content:"\' OR 1=1"; priority:1; sid:2000004;)',
  'alert tcp any any -> $HOME_NET 80 (msg:"ET DOS SYN-Flood auf Webserver"; content:"syn-flood"; threshold:count 15; priority:1; sid:2000005;)',
  'alert tcp $HOME_NET any -> $EXTERNAL_NET 443 (msg:"ET MALWARE C2-Beacon cdn-updates.example"; content:"cdn-updates.example"; priority:1; sid:2000006;)',
  'alert udp $HOME_NET any -> $EXTERNAL_NET 53 (msg:"ET POLICY DNS-Tunnel (sehr lange Subdomain)"; content:"dns-tunnel"; threshold:count 3; priority:1; sid:2000007;)',
  'alert tcp $EXTERNAL_NET any -> $HOME_NET 445 (msg:"SMB aus dem Internet"; priority:1; sid:2000008;)',
  'alert tcp $HOME_NET any -> $EXTERNAL_NET any (msg:"ET POLICY Download einer Office-Makrodatei (.docm)"; content:".docm"; priority:2; sid:2000009;)',
];
const DEFAULT_RULES = () => [
  { id: 'r-brute', name: 'Brute Force / Password Spraying', eids: ['4625', '4771'], key: 'src', count: 5, window: 10, sev: 'kritisch', on: true, tech: 'T1110.003', desc: 'Viele fehlgeschlagene Anmeldungen von derselben Quelle.' },
  { id: 'r-lock', name: 'Konto gesperrt', eids: ['4740'], key: 'user', count: 1, window: 60, sev: 'hoch', on: true, tech: 'T1110', desc: 'Ein Konto wurde nach zu vielen Fehlversuchen gesperrt.' },
  { id: 'r-ids', name: 'IDS-Alarm', eids: ['IDS'], key: 'sid', count: 1, window: 30, sev: 'auto', on: true, tech: '', desc: 'Jede Signatur des IDS/IPS erzeugt einen Alarm.' },
  { id: 'r-av', name: 'Schadsoftware erkannt', eids: ['1116'], key: 'dev', count: 1, window: 60, sev: 'kritisch', on: true, tech: 'T1204.002', desc: 'Der Virenschutz hat Schadsoftware gefunden.' },
  { id: 'r-edr', name: 'Verdächtiges Verhalten (EDR)', eids: ['EDR'], key: 'dev', count: 1, window: 30, sev: 'kritisch', on: true, tech: 'T1059.001', desc: 'Der EDR-Agent meldet verdächtiges Verhalten, z. B. Word startet PowerShell.' },
  { id: 'r-proc', name: 'Office startet Skript-Interpreter', eids: ['4688'], key: 'dev', count: 1, window: 30, sev: 'hoch', on: true, susp: true, tech: 'T1204.002', desc: 'Prozessprotokoll: WINWORD.EXE startet powershell.exe.' },
  { id: 'r-ransom', name: 'Massenhafte Dateiänderungen (Ransomware?)', eids: ['4663'], key: 'user', count: 6, window: 10, sev: 'kritisch', on: true, tech: 'T1486', desc: 'Sehr viele Dateien werden in kurzer Zeit umbenannt oder verschlüsselt.' },
  { id: 'r-admin', name: 'Neue Anmeldung mit Domänen-Admin über das Netz', eids: ['4624'], key: 'user', count: 1, window: 60, sev: 'kritisch', on: true, admin: true, tech: 'T1021.002', desc: 'Ein Admin-Konto meldet sich über das Netz an einem Server an (Lateral Movement?).' },
  { id: 'r-svc', name: 'Neuer Dienst installiert (PsExec?)', eids: ['7045'], key: 'dev', count: 1, window: 60, sev: 'hoch', on: true, tech: 'T1569.002', desc: 'Auf einem Server wurde ein neuer Dienst angelegt.' },
  { id: 'r-fw', name: 'Viele Firewall-Sperren von einer Quelle', eids: ['FW'], key: 'src', count: 8, window: 10, sev: 'mittel', on: true, tech: 'T1046', desc: 'Eine Quelle stößt immer wieder an die Firewall – typisch für einen Scan.' },
  { id: 'r-l2', name: 'Angriff im LAN (ARP-Spoofing / fremder DHCP)', eids: ['DAI', 'DHCP-SNOOP'], key: 'dev', count: 1, window: 30, sev: 'kritisch', on: true, tech: 'T1557', desc: 'Der Switch hat gefälschte ARP- oder DHCP-Pakete verworfen.' },
  { id: 'r-web', name: 'Auffällige Datenbankabfrage am Webserver', eids: ['WEB'], key: 'dev', count: 1, window: 30, sev: 'hoch', on: true, susp: true, tech: 'T1190', desc: 'Das Webserver-Protokoll zeigt SQL-Fehler oder SQL-Befehle in Parametern.' },
];
const HOMES = { 'm.becker': 'CL-ST1-01', 's.yilmaz': 'CL-SL-01', 'l.schulz': 'CL-IT-01', 'k.wagner': 'CL-ST2-01', 'p.neumann': 'CL-ST2-01' };
function fresh() {
  return { clock: 8 * 60, seq: 1, events: [], alerts: [], rules: DEFAULT_RULES(), fwSeen: {}, homes: { ...HOMES },
    loot: { hosts: [], ports: {}, creds: [], sessions: [], data: [], admin: false, encrypted: 0, mitm: [] },
    backups: [], report: {}, rvb: null, done: {}, outcome: null };
}
function st() { const s = S(); if (!s.sec) s.sec = fresh(); return s.sec; }
const hms = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function tick(n = 1) { st().clock += n; }

function hostSec(d) {
  if (!d) return {};
  const def = d.type === 'switch' ? { dhcpSnoop: false, dai: false, shut: [] } : (d.type === 'pc' || d.type === 'server') ? { av: true, edr: false, edrBlock: false, agent: false, isolated: false, infected: false } : {};
  d.sec = d.sec || {};
  for (const k in def) if (!(k in d.sec)) d.sec[k] = Array.isArray(def[k]) ? [] : def[k];
  return d.sec;
}
/* Gehört das Gerät zur Klinik (nicht „Internet“)? */
function isClinic(d) {
  if (d.role === 'attacker') return false;
  if (d.type === 'switch') { const nbs = d.ifaces.map((_, i) => N.neighbor(d, i)).filter(Boolean).map(x => x.dev).filter(x => N.isHost(x)); return !nbs.length || nbs.some(x => N.isPrivate(ipOf(x) || '')); }
  if (N.isHost(d)) return !ipOf(d) || N.isPrivate(ipOf(d));
  return true;
}
function idsOf(fw) {
  if (!fw || fw.type !== 'firewall') return null;
  if (!fw.fw.ids) fw.fw.ids = { on: false, mode: 'ids', ifaces: [true, false, false, false], rules: DEFAULT_IDS.map(t => ({ text: t, on: true })) };
  return fw.fw.ids;
}
const siemDev = () => S().devices.find(d => d.siem);
const attackers = () => S().devices.filter(d => d.role === 'attacker');
const firewalls = () => S().devices.filter(d => d.type === 'firewall');
const dcDev = () => S().devices.find(d => d.services?.adds?.promoted);
const dirOf = () => dcDev()?.services.adds.dir || null;

/* ======================= Protokoll und SIEM ======================= */
function forwards(dev) {
  if (!siemDev() || !dev) return false;
  if (dev.type === 'firewall') return !!dev.fw.syslog;
  if (dev.type === 'switch') return true;
  return !!hostSec(dev).agent;
}
/* e: { eid, lvl: 'info'|'warn'|'crit', msg, src, user, sid, real } */
function log(dev, e) {
  const s = st();
  const ev = { n: s.seq++, t: s.clock, dev: dev?.name || '?', type: dev?.type || '', fwd: forwards(dev), lvl: 'info', ...e };
  s.events.push(ev);
  if (s.events.length > 3000) s.events.splice(0, s.events.length - 3000);
  return ev;
}
/* Firewall-Protokoll ins SIEM übernehmen (Syslog) */
function harvestFw() {
  const s = st();
  firewalls().forEach(fw => {
    const seen = s.fwSeen[fw.id] || 0;
    fw.fw.log.filter(x => x.n > seen && x.act !== 'pass').forEach(x => log(fw, { eid: 'FW', lvl: 'warn', msg: `Firewall ${x.act === 'reject' ? 'lehnt ab' : 'sperrt'} ${x.proto} ${x.src} → ${x.dst} auf ${x.ifn} (${x.rule})`, src: String(x.src).split(':')[0], real: !!S().devices.find(a => a.role === 'attacker' && ipOf(a) === String(x.src).split(':')[0]) }));
    s.fwSeen[fw.id] = Math.max(seen, ...fw.fw.log.map(x => x.n), 0);
  });
}
const SEV_RANK = { niedrig: 1, mittel: 2, hoch: 3, kritisch: 4 };
function correlate() {
  const s = st(); if (!siemDev()) return [];
  const made = [];
  s.rules.filter(r => r.on).forEach(r => {
    const evs = s.events.filter(e => e.fwd && r.eids.includes(String(e.eid)) && e.t >= s.clock - r.window && (!r.susp || e.susp) && (!r.admin || e.admin));
    const groups = {};
    evs.forEach(e => { const k = String(e[r.key] ?? e.dev); (groups[k] = groups[k] || []).push(e); });
    Object.entries(groups).forEach(([k, list]) => {
      if (list.length < r.count) return;
      const open = s.alerts.find(a => a.rule === r.id && a.key === k && a.t >= s.clock - r.window);
      if (open) { open.count = Math.max(open.count, list.length); open.evs = [...new Set([...open.evs, ...list.map(e => e.n)])]; return; }
      const ids = list[0].eid === 'IDS';
      const sev = r.sev === 'auto' ? (ids ? ({ 1: 'kritisch', 2: 'hoch', 3: 'mittel' }[list[0].prio] || 'mittel') : 'mittel') : r.sev;
      const a = { n: s.seq++, t: s.clock, rule: r.id, name: ids ? `IDS: ${list[0].msg}` : r.name, sev, key: k, count: list.length, status: 'neu', tech: list[0].tech || r.tech || '', evs: list.map(e => e.n), real: list.some(e => e.real), note: '' };
      s.alerts.push(a); made.push(a);
    });
  });
  return made;
}
function after(sim) {
  harvestFw();
  noise();
  const made = correlate();
  if (sim && made.length && siemDev()) sim.info(siemDev(), `SIEM: ${made.length} neue${made.length > 1 ? '' : 'r'} Alarm${made.length > 1 ? 'e' : ''}`, made.map(a => `[${a.sev}] ${a.name} (${a.key})`).join(' · '));
  rvbAfter();
}
/* normale Ereignisse im Hintergrund, damit das SIEM nicht nur Angriffe zeigt */
function noise() {
  const s = st(), dir = dirOf(), dc = dcDev(); if (!dir || !dc) return;
  const users = dir.users.filter(u => u.enabled && !u.sam.startsWith('adm.'));
  if (Math.random() < 0.7) { const u = users[Math.floor(Math.random() * users.length)]; const pc = byName(s.homes[u.sam]); log(dc, { eid: '4624', msg: `Anmeldung erfolgreich: ${u.sam} an ${pc?.name || 'Arbeitsplatz'} (Typ 2, interaktiv)`, user: u.sam, src: pc ? ipOf(pc) : '' }); }
  if (Math.random() < 0.18) { const u = users[Math.floor(Math.random() * users.length)]; const pc = byName(s.homes[u.sam]); log(dc, { eid: '4771', lvl: 'warn', msg: `Kerberos-Vorauthentifizierung fehlgeschlagen: ${u.sam} (Tippfehler im Kennwort?)`, user: u.sam, src: pc ? ipOf(pc) : '' }); }
}

/* ======================= IDS/IPS ======================= */
const SID_TECH = { 2000001: 'T1046', 2000002: 'T1018', 2000003: 'T1110.003', 2000004: 'T1190', 2000005: 'T1498', 2000006: 'T1071.001', 2000007: 'T1048.003', 2000008: 'T1021.002', 2000009: 'T1566.002' };
function parseRule(text) {
  const m = String(text).trim().match(/^(alert|drop|pass)\s+(ip|tcp|udp|icmp)\s+(\S+)\s+(\S+)\s+->\s+(\S+)\s+(\S+)\s*\((.*)\)\s*$/i);
  if (!m) return { err: 'Aufbau: aktion protokoll quelle port -> ziel port (optionen;)' };
  const o = {}; m[7].split(';').map(x => x.trim()).filter(Boolean).forEach(x => { const i = x.indexOf(':'); if (i < 0) o[x.toLowerCase()] = true; else o[x.slice(0, i).trim().toLowerCase()] = x.slice(i + 1).trim().replace(/^"(.*)"$/, '$1'); });
  if (!o.sid || !/^\d+$/.test(o.sid)) return { err: 'Jede Regel braucht eine eindeutige Nummer: sid:1000001;' };
  if (!o.msg) return { err: 'Jede Regel braucht eine Meldung: msg:"Text";' };
  const thr = o.threshold ? +String(o.threshold).replace(/\D+/g, '') || 1 : 1;
  return { action: m[1].toLowerCase(), proto: m[2].toLowerCase(), src: m[3], sport: m[4], dst: m[5], dport: m[6], msg: o.msg, content: o.content || '', sid: +o.sid, thr, prio: +(o.priority || 2) };
}
/* Wie bei Suricata auf pfSense: Zum eigenen Netz gehören die privaten Netze und die Adressen der Firewall selbst (auch die WAN-Adresse) */
const isHome = ip => N.isPrivate(ip) || firewalls().some(fw => fw.ifaces.some(f => f.ip === ip));
function addrMatch(spec, ip) {
  let neg = false; spec = String(spec);
  if (spec.startsWith('!')) { neg = true; spec = spec.slice(1); }
  let r;
  if (spec === 'any') r = true;
  else if (spec === '$HOME_NET') r = isHome(ip);
  else if (spec === '$EXTERNAL_NET') r = !isHome(ip);
  else if (spec.includes('/')) { const [a, p] = spec.split('/'); const an = N.ip2n(a), n = N.ip2n(ip); r = an !== null && n !== null && N.sameNet(an, n, +p); }
  else r = spec === ip;
  return neg ? !r : r;
}
function portMatch(spec, port) {
  if (spec === 'any') return true; if (port == null) return false;
  return String(spec).split(',').some(x => { if (x.includes(':')) { const [a, b] = x.split(':'); return port >= (+a || 0) && port <= (+b || 65535); } return +x === port; });
}
function inspect(sim, fw, inIdx, pkt, srcIP, dstIP) {
  const ids = fw.fw.ids; if (!ids || !ids.on || !ids.ifaces[inIdx]) return null;
  const p = { proto: String(pkt.proto).toLowerCase(), data: `${pkt.info || ''} ${pkt.sig || ''}`.toLowerCase() };
  sim._ids = sim._ids || { cnt: {}, alerted: {} };
  for (const r0 of ids.rules) {
    if (!r0.on) continue;
    const r = parseRule(r0.text); if (r.err) continue;
    if (r.proto !== 'ip' && r.proto !== p.proto) continue;
    if (!addrMatch(r.src, srcIP) || !addrMatch(r.dst, dstIP) || !portMatch(r.sport, pkt.sport) || !portMatch(r.dport, pkt.dport)) continue;
    if (r.content && !p.data.includes(r.content.toLowerCase())) continue;
    if (r.action === 'pass') return null;
    const key = r.sid + '|' + srcIP, c = (sim._ids.cnt[key] = (sim._ids.cnt[key] || 0) + 1);
    if (c < r.thr) continue;
    const ifn = N.fwIfName(fw, inIdx), drop = r.action === 'drop' && ids.mode === 'ips';
    if (!sim._ids.alerted[key]) {
      sim._ids.alerted[key] = true;
      const real = !!S().devices.find(a => (a.role === 'attacker' || a.sec?.infected) && ipOf(a) === srcIP) || !!pkt.real;
      log(fw, { eid: 'IDS', lvl: r.prio === 1 ? 'crit' : 'warn', msg: r.msg, sid: r.sid, prio: r.prio, src: srcIP, dst: dstIP, real, action: drop ? 'verworfen' : 'gemeldet', ifn, tech: SID_TECH[r.sid] || '' });
      sim.info(fw, `${drop ? 'IPS verwirft' : 'IDS meldet'}: ${r.msg}`, `Die Signatur sid:${r.sid} passt auf ein Paket von ${srcIP} an ${dstIP} (Schnittstelle ${ifn}).${r.thr > 1 ? ` Sie schlägt erst nach ${r.thr} passenden Paketen an (threshold).` : ''} ${drop ? 'Das IPS ist im Blockiermodus und verwirft das Paket – es kommt nicht an.' : 'Ein IDS meldet nur. Das Paket läuft trotzdem weiter. Zum Blockieren braucht es den IPS-Modus und die Aktion „drop“.'}`);
    }
    if (drop) { sim.fail(fw, `IPS verwirft Paket (sid:${r.sid})`, `${r.msg}. Das Intrusion Prevention System hat das Paket verworfen.`); return 'drop'; }
  }
  return null;
}
N.HOOKS.inspect = inspect;

/* ======================= Hilfen für Angriffe ======================= */
function resolve(src, t) {
  if (!t) return null;
  if (N.ip2n(t) !== null) return t;
  const d = byName(t); if (d) return ipOf(d);
  const m = String(t).match(/^https?:\/\/([^/:]+)/i); if (m) return resolve(src, m[1]);
  return null;
}
function sub(main) { const s = new N.Sim({ showArp: false }); s._ids = main._ids = main._ids || { cnt: {}, alerted: {} }; return s; }
function merge(main, s, max = 99) { let n = 0; s.ev.forEach(e => { if (e.kind !== 'frame' || n++ < max) main.ev.push(e); }); }
function send(main, src, ip, pkt, o = {}) { const s = sub(main); const r = N.ipSend(s, src, ip, { real: true, ...pkt }); if (o.show !== false) merge(main, s, o.max); r.sim = s; return r; }
const outcome = (kind, txt) => { st().outcome = { kind, txt, t: st().clock }; };
function loot() { return st().loot; }
function addUnique(arr, v) { if (!arr.includes(v)) arr.push(v); }
function lockoutThreshold() {
  const dir = dirOf(); if (!dir) return 0;
  let v = 0;
  (dir.links.domain || []).forEach(id => { const g = dir.gpos.find(x => x.id === id); if (g && g.enabled && g.set.lockout?.on) v = +g.set.lockout.value || 0; });
  return v;
}
function macroBlocked(sam, comp) {
  const dir = dirOf(); if (!dir) return false;
  try { return !!N.gpResult(dir, sam, comp).user?.eff?.macroBlock?.on; } catch { return false; }
}
const userOfHost = h => h.loggedIn || Object.entries(st().homes).find(([, v]) => v === h.name)?.[0] || null;
const isAdmin = sam => { const dir = dirOf(); return !!dir && N.groupMembersOf(dir, sam).some(g => g === 'Domänen-Admins' || g === 'Administratoren'); };

/* ======================= Angriffe ======================= */
const PORTS = [[21, 'ftp'], [22, 'ssh'], [23, 'telnet'], [25, 'smtp'], [53, 'domain'], [80, 'http'], [88, 'kerberos'], [135, 'msrpc'], [389, 'ldap'], [443, 'https'], [445, 'microsoft-ds'], [3389, 'ms-wbt-server'], [9100, 'jetdirect']];
function nmapPorts(sim, src, target, o = {}) {
  const ip = resolve(src, target);
  if (!ip) { sim.print(`Failed to resolve "${target}".`); return null; }
  sim.print('Starting Nmap 7.95 ( Simulation )', `Nmap scan report for ${target}${target !== ip ? ` (${ip})` : ''}`);
  const open = [], closed = [], filtered = []; let shown = 0;
  PORTS.forEach(([port, name]) => {
    const r = send(sim, src, ip, { proto: 'TCP', app: 'Scan', sport: N.eph(), dport: port, flags: 'SYN', sig: 'nmap-syn', title: `Portscan: SYN an Port ${port}`, expl: `${src.name} klopft an Port ${port} (${name}). Ein SYN-Scan baut keine vollständige Verbindung auf: Kommt SYN-ACK zurück, ist der Port offen – der Scanner bricht dann sofort mit RST ab.`, info: `SYN (nmap -sS) Port ${port}` }, { show: shown < 3 });
    if (!r.ok) { filtered.push(port); if (shown < 3) shown++; return; }
    if (N.portOpen(r.dev, port)) {
      open.push([port, name]);
      send(sim, r.dev, r.srcSeen || ipOf(src), { proto: 'TCP', app: 'TCP', sport: port, dport: 40000, flags: 'SYN, ACK', title: `SYN-ACK: Port ${port} ist offen`, expl: `${r.dev.name} antwortet – auf Port ${port} lauscht ein Dienst. Genau diese Information sucht der Angreifer.`, info: 'SYN, ACK' }, { show: true, max: 1 });
      shown++;
    } else { closed.push(port); send(sim, r.dev, r.srcSeen || ipOf(src), { proto: 'TCP', app: 'TCP', sport: port, dport: 40000, flags: 'RST', title: `RST: Port ${port} geschlossen`, info: 'RST, ACK' }, { show: false }); }
  });
  sim.print('PORT       STATE     SERVICE');
  open.forEach(([p, n]) => sim.print(`${(p + '/tcp').padEnd(10)} open      ${n}`));
  closed.slice(0, 4).forEach(p => sim.print(`${(p + '/tcp').padEnd(10)} closed    ${PORTS.find(x => x[0] === p)[1]}`));
  if (filtered.length) sim.print(`Not shown: ${filtered.length} filtered tcp ports (no-response)`);
  if (closed.length > 4) sim.print(`Not shown: ${closed.length - 4} closed tcp ports (reset)`);
  sim.print(`Nmap done: 1 IP address (${open.length || closed.length ? '1 host up' : '0 hosts up'})`);
  if (o.noLoot) return { open, filtered };
  loot().ports[ip] = open.map(x => x[0]); addUnique(loot().hosts, ip);
  outcome(open.length ? 'ok' : 'blocked', open.length ? `${open.length} offene Ports gefunden` : 'Alles gefiltert');
  tick(2);
  return { open, filtered };
}
function nmapSweep(sim, src, net) {
  const [base, pre] = String(net).split('/'); const bn = N.ip2n(base), p = +pre || 24;
  if (bn === null) { sim.print('Syntax: nmap -sn 192.168.20.0/24'); return; }
  const targets = new Set();
  S().devices.forEach(d => d.ifaces.forEach(f => { const n = N.ip2n(f.ip); if (n !== null && N.sameNet(n, bn, p) && d !== src) targets.add(f.ip); }));
  const n0 = (bn >>> 8 << 8) >>> 0; [77, 199].forEach(x => targets.add(N.n2ip(n0 + x)));
  sim.print('Starting Nmap 7.95 ( Simulation )');
  let up = 0, shown = 0;
  [...targets].sort((a, b) => N.ip2n(a) - N.ip2n(b)).forEach(ip => {
    const r = send(sim, src, ip, { proto: 'ICMP', app: 'Scan', sig: 'ping-sweep', title: `Ping-Sweep: Ist ${ip} da?`, expl: `${src.name} schickt nacheinander an jede Adresse im Netz ein Echo Request. Wer antwortet, „lebt“ – so entsteht eine Liste aller Geräte.`, info: 'ICMP Echo Request (nmap -sn)' }, { show: shown < 4 });
    if (shown < 4) shown++;
    if (r.ok) { up++; const d = r.dev; sim.print(`Nmap scan report for ${d.name.toLowerCase()} (${ip})`, 'Host is up (0.0012s latency).'); addUnique(loot().hosts, ip); }
  });
  sim.print(`Nmap done: ${targets.size} IP addresses (${up} hosts up)`);
  outcome(up ? 'ok' : 'blocked', `${up} Geräte gefunden`); tick(2);
}
const WORDLIST = ['Sommer2026!', 'Klinik123', 'Passwort1', 'Winter2025!', 'Seepark2026'];
function spray(sim, src, target, pw) {
  pw = pw || 'Sommer2026!';
  const ip = resolve(src, target), dir = dirOf(), dc = dcDev();
  if (!ip || !dir) { sim.print('Syntax: spray DC01 Sommer2026!'); return; }
  sim.print(`kerbrute passwordspray -d seepark.local --dc ${target} benutzer.txt '${pw}'`, '(Benutzernamen aus der Webseite und aus sozialen Netzwerken zusammengestellt)', '');
  const thr = lockoutThreshold(), mfa = !!hostSec(dc).mfa;
  let shown = 0, hits = 0;
  for (const u of dir.users.filter(x => x.enabled)) {
    const r = send(sim, src, ip, { proto: 'UDP', app: 'Kerberos', sport: N.eph(), dport: 88, sig: 'krb-spray', title: `Kerberos AS-REQ: ${u.sam} mit „${pw}“`, expl: 'Password Spraying: ein einziges, häufiges Kennwort wird bei vielen Konten ausprobiert. So bleibt der Angreifer pro Konto unter der Sperrschwelle.', info: `AS-REQ ${u.sam}@SEEPARK.LOCAL (Kennwort-Versuch)` }, { show: shown < 3 });
    if (shown < 3) shown++;
    if (!r.ok) { sim.print(`[!] ${target} nicht erreichbar – ${r.blocked ? 'Firewall/IPS blockiert' : 'kein Weg ins Netz'}`); outcome('blocked', 'DC nicht erreichbar'); tick(1); return; }
    if (u.locked) { sim.print(`[!] ${u.sam.padEnd(14)} Konto gesperrt`); log(dc, { eid: '4771', lvl: 'warn', msg: `Kerberos-Vorauthentifizierung fehlgeschlagen: ${u.sam} (Konto gesperrt)`, user: u.sam, src: ipOf(src), real: true }); continue; }
    const ok = u.weakPw && u.weakPw === pw;
    if (!ok) {
      u.badPw = (u.badPw || 0) + 1;
      log(dc, { eid: '4771', lvl: 'warn', msg: `Kerberos-Vorauthentifizierung fehlgeschlagen: ${u.sam} (falsches Kennwort, 0x18)`, user: u.sam, src: ipOf(src), real: true });
      if (thr > 0 && u.badPw >= thr) { u.locked = true; log(dc, { eid: '4740', lvl: 'warn', msg: `Benutzerkonto gesperrt: ${u.sam} (${u.badPw} Fehlversuche, Schwelle ${thr})`, user: u.sam, src: ipOf(src), real: true }); sim.print(`[-] ${u.sam.padEnd(14)} falsch – Konto jetzt GESPERRT`); }
      else sim.print(`[-] ${u.sam.padEnd(14)} falsch`);
      continue;
    }
    if (mfa) { log(dc, { eid: '4625', lvl: 'warn', msg: `Anmeldung abgelehnt: ${u.sam} – Kennwort richtig, zweiter Faktor (MFA) fehlt`, user: u.sam, src: ipOf(src), real: true }); sim.print(`[~] ${u.sam.padEnd(14)} Kennwort RICHTIG, aber MFA verlangt – Zugang verweigert`); continue; }
    hits++;
    log(dc, { eid: '4768', lvl: 'info', msg: `Kerberos-TGT ausgestellt: ${u.sam} von ${ipOf(src)} (unbekanntes Gerät!)`, user: u.sam, src: ipOf(src), real: true });
    if (!loot().creds.some(c => c.user === u.sam)) loot().creds.push({ user: u.sam, pw, how: 'Password Spraying', admin: isAdmin(u.sam) });
    sim.print(`[+] GÜLTIG:  ${u.sam}@seepark.local : ${pw}`);
  }
  sim.print('', hits ? `${hits} gültige Zugangsdaten gefunden.` : 'Keine gültigen Zugangsdaten.');
  outcome(hits ? 'ok' : 'blocked', hits ? `${hits} Konten geknackt` : 'kein Treffer'); tick(3);
}
function victimOf(sam) {
  const s = st(); return byName(s.homes[sam]) || S().devices.find(d => d.loggedIn === sam) || null;
}
function phish(sim, src, sam, neu) {
  const dir = dirOf(); const u = dir && N.findUser(dir, sam);
  if (!u) { sim.print('Syntax: phish m.becker [--neu]', 'Benutzer: ' + (dir ? dir.users.map(x => x.sam).join(', ') : '–')); return; }
  const v = victimOf(sam);
  if (!v) { sim.print(`Kein Arbeitsplatz für ${sam} bekannt.`); return; }
  const hs = hostSec(v), aip = ipOf(src);
  sim.print(`[*] Phishing-Mail an ${sam}@seepark.local – Betreff: „Offene Rechnung 2026-1187 – bitte prüfen“`, `[*] Anhang/Link: http://cdn-updates.example/Rechnung.docm${neu ? ' (neue, noch unbekannte Variante)' : ''}`);
  sim.info(v, `Phishing-Mail bei ${u.display}`, `${u.display} bekommt eine gut gemachte Mail mit angeblicher Rechnung. Ein Klick auf den Link lädt eine Word-Datei mit Makro herunter. Gegen den Klick hilft vor allem Schulung (Absender prüfen, Link-Ziel ansehen, im Zweifel anrufen).`);
  tick(5);
  const r = send(sim, v, aip, { proto: 'TCP', app: 'HTTP', sport: N.eph(), dport: 443, sig: '', title: 'Download: Rechnung.docm', expl: `${v.name} lädt die Datei vom Server des Angreifers. Die Firewall erlaubt das, weil das LAN „überallhin“ darf.`, info: 'GET /Rechnung.docm HTTP/1.1 Host: cdn-updates.example (.docm)' });
  if (!r.ok) { sim.print('[-] Download der Datei gescheitert (Firewall/Proxy).'); outcome('blocked', 'Download blockiert'); return; }
  log(v, { eid: '4688', msg: `Prozess erstellt: WINWORD.EXE öffnet Rechnung.docm (${sam})`, user: sam, real: true });
  if (macroBlocked(sam, v.name)) {
    log(v, { eid: 'OFFICE', lvl: 'info', msg: 'Makro aus dem Internet blockiert (Gruppenrichtlinie)', user: sam, real: true });
    sim.info(v, 'Makro blockiert (GPO)', 'Die Gruppenrichtlinie „Makros aus dem Internet blockieren“ greift: Word zeigt nur einen roten Balken, das Makro läuft nicht. Angriff gescheitert.');
    sim.print('[-] Das Opfer hat geöffnet, aber das Makro wurde per Gruppenrichtlinie blockiert.'); outcome('blocked', 'Makro per GPO blockiert'); tick(2); return;
  }
  if (hs.av && !neu) {
    log(v, { eid: '1116', lvl: 'crit', msg: 'Microsoft Defender: Trojan:O97M/Rechnung.A erkannt in Rechnung.docm', user: sam, real: true });
    log(v, { eid: '1117', lvl: 'info', msg: 'Microsoft Defender: Datei in Quarantäne verschoben', user: sam, real: true });
    sim.info(v, 'Virenschutz schlägt an', 'Der Virenschutz kennt diese Schadsoftware (Signatur) und verschiebt die Datei in Quarantäne. Gegen neue Varianten hilft das nicht – dafür gibt es verhaltensbasierte Erkennung (EDR).');
    sim.print('[-] Der Virenschutz des Opfers hat die Datei erkannt (bekannte Signatur). Tipp: --neu'); outcome('blocked', 'Virenschutz'); tick(2); return;
  }
  log(v, { eid: '4688', lvl: 'warn', msg: `Prozess erstellt: WINWORD.EXE → powershell.exe -nop -w hidden -enc JABjAD0A… (${sam})`, user: sam, susp: true, real: true });
  if (hs.edr) {
    log(v, { eid: 'EDR', lvl: 'crit', msg: `EDR: Office-Anwendung startet verschleierte PowerShell (${hs.edrBlock ? 'Prozess beendet' : 'nur gemeldet'})`, user: sam, real: true });
    if (hs.edrBlock) { sim.info(v, 'EDR stoppt den Angriff', 'Der EDR-Agent erkennt nicht die Datei, sondern das Verhalten: Word startet eine versteckte PowerShell. Im Blockiermodus beendet er den Prozess sofort.'); sim.print('[-] EDR hat den Prozess beendet.'); outcome('blocked', 'EDR (Blockiermodus)'); tick(2); return; }
  }
  hs.infected = true; hs.malware = 'Fernsteuerungs-Trojaner „SeeRAT“';
  const b = send(sim, v, aip, { proto: 'TCP', app: 'C2', sport: N.eph(), dport: 443, title: 'C2-Beacon: Trojaner meldet sich beim Angreifer', expl: `Die Schadsoftware auf ${v.name} baut eine verschlüsselte Verbindung zum Angreifer auf (Command and Control). Von innen nach außen lässt die Firewall das zu – genau deshalb ist ein Egress-Filter wichtig.`, info: 'HTTPS POST /beacon Host: cdn-updates.example' });
  if (!b.ok) { sim.print('[~] Makro lief, aber der Trojaner erreicht den Angreifer nicht (ausgehender Verkehr gesperrt).'); outcome('partial', 'infiziert, aber keine C2-Verbindung'); tick(2); return; }
  addUnique(loot().sessions, v.name);
  sim.print(`[+] Neue Sitzung: ${v.name} (${ipOf(v)}) – Benutzer ${sam}`, `    Weiter mit: session ${v.name} dump | ransom | exfil`);
  outcome('ok', `Sitzung auf ${v.name}`); tick(3);
}
function c2Alive(sim, h, src) {
  if (!loot().sessions.includes(h.name) || !hostSec(h).infected) { sim.print(`Keine Sitzung auf ${h.name}.`); return false; }
  const b = send(sim, h, ipOf(src), { proto: 'TCP', app: 'C2', sport: N.eph(), dport: 443, title: 'C2: Befehl abholen', info: 'HTTPS GET /tasks Host: cdn-updates.example' }, { max: 1 });
  if (!b.ok) { sim.print(`[-] Sitzung ${h.name} antwortet nicht (isoliert oder ausgehender Verkehr gesperrt).`); outcome('blocked', 'Sitzung tot'); return false; }
  return true;
}
function dump(sim, h) {
  const hs = hostSec(h), dc = dcDev(), sam = userOfHost(h);
  if (hs.edr) {
    log(h, { eid: 'EDR', lvl: 'crit', msg: `EDR: Zugriff auf den LSASS-Speicher (Credential Dumping)${hs.edrBlock ? ' – blockiert' : ''}`, real: true });
    if (hs.edrBlock) { sim.print('[-] EDR blockiert den Zugriff auf LSASS.'); outcome('blocked', 'EDR'); return; }
  }
  log(h, { eid: '4688', lvl: 'warn', msg: 'Prozess erstellt: rundll32.exe comsvcs.dll MiniDump (LSASS)', susp: true, real: true });
  const got = [];
  if (sam) got.push({ user: sam, pw: '(NTLM-Hash)', how: `Speicher von ${h.name}`, admin: isAdmin(sam) });
  if (hs.adminCache && !hostSec(dc).tiering) got.push({ user: hs.adminCache, pw: '(NTLM-Hash)', how: `zwischengespeichert auf ${h.name}`, admin: isAdmin(hs.adminCache) });
  got.forEach(c => { if (!loot().creds.some(x => x.user === c.user)) loot().creds.push(c); if (c.admin) loot().admin = true; });
  sim.print(`[*] Anmeldedaten aus dem Speicher von ${h.name}:`, ...got.map(c => `    ${c.user}${c.admin ? '  ← DOMÄNEN-ADMIN!' : ''}  ${c.pw}`));
  if (!got.length) sim.print('    (keine)');
  sim.info(h, 'Anmeldedaten abgegriffen', `Windows hält die Anmeldedaten angemeldeter Benutzer im Speicher (LSASS). Hat sich ein Admin an diesem PC angemeldet, kann der Angreifer dessen Daten stehlen. Schutz: Admins melden sich nie an normalen PCs an (Tiering), LAPS, Credential Guard, EDR.`);
  outcome(got.some(c => c.admin) ? 'ok' : 'partial', got.some(c => c.admin) ? 'Domänen-Admin erbeutet' : 'Benutzerdaten erbeutet'); tick(2);
}
function encrypt(sim, from, sam, label) {
  const hs = hostSec(from), servers = S().devices.filter(d => d.type === 'server' && d.services?.file?.on);
  let n = 0, stopped = false; const touched = [];
  for (const srv of servers) {
    for (const f of srv.folders || []) {
      if (!f.files?.length) continue;
      const right = N.localAccess(srv, sam, f);
      if (right !== 'modify' && right !== 'full') continue;
      const before = f.files.filter(x => !x.endsWith('.locked') && x !== 'LIES_MICH.txt');
      if (!before.length) continue;
      for (const file of before) {
        if (hs.edr && hs.edrBlock && n >= 2) { stopped = true; break; }
        f.files[f.files.indexOf(file)] = file + '.locked'; n++;
        log(srv, { eid: '4663', lvl: 'warn', msg: `Datei geändert: ${f.path}\\${file} → ${file}.locked (Benutzer ${sam}, von ${from.name})`, user: sam, src: ipOf(from), real: true });
      }
      if (!f.files.includes('LIES_MICH.txt')) f.files.push('LIES_MICH.txt');
      touched.push(f.path);
      if (stopped) break;
    }
    if (n) send(sim, from, ipOf(srv), { proto: 'TCP', app: 'SMB', sport: N.eph(), dport: 445, title: `Ransomware schreibt auf ${srv.name}`, expl: `Die Schadsoftware verschlüsselt alle Dateien, die ${sam} ändern darf. Genau deshalb sind knappe NTFS-Rechte so wichtig: Was ein Konto nicht ändern darf, kann auch die Ransomware nicht verschlüsseln.`, info: `SMB2 WRITE …\\*.locked (${n} Dateien)` }, { max: 1 });
    if (stopped) break;
  }
  if (hs.edr) log(from, { eid: 'EDR', lvl: 'crit', msg: `EDR: Massenhafte Verschlüsselung durch ${label}${stopped ? ' – Prozess beendet' : ''}`, user: sam, real: true });
  loot().encrypted += n;
  sim.print(`[*] Verschlüsselt als ${sam}: ${n} Dateien${touched.length ? ' in ' + touched.join(', ') : ''}${stopped ? ' – dann vom EDR gestoppt' : ''}`);
  if (n) sim.info(from, `Ransomware: ${n} Dateien verschlüsselt`, `Betroffen: ${touched.join(', ')}. Erste Hilfe: betroffenen PC sofort isolieren, Konto sperren, aus dem Backup wiederherstellen. Kein Lösegeld zahlen.`);
  outcome(n ? 'ok' : 'blocked', n ? `${n} Dateien verschlüsselt` : 'keine Schreibrechte'); tick(4);
}
function exfil(sim, h, src) {
  let ok = 0;
  for (let i = 0; i < 4; i++) {
    const r = send(sim, h, ipOf(src), { proto: 'UDP', app: 'Exfil', sport: N.eph(), dport: 53, sig: 'dns-tunnel', title: 'DNS-Tunnel: Daten in Subdomains versteckt', expl: 'Die Schadsoftware zerlegt Dateien in kleine Stücke und schickt sie als lange DNS-Namen an einen DNS-Server des Angreifers. DNS ist fast überall erlaubt – deshalb sollte nur der interne DNS-Server nach außen fragen dürfen.', info: `TXT? 50617469656e74656e2d4c6973746520537461...${i}.dns-tunnel.cdn-updates.example` }, { max: i < 2 ? 1 : 0 });
    if (r.ok) ok++; else break;
  }
  if (ok) { addUnique(loot().data, `Datenabfluss über DNS von ${h.name}`); sim.print(`[+] ${ok * 64} KB über DNS ausgeleitet (Patientenliste_Station.xlsx).`); outcome('ok', 'Daten ausgeleitet'); }
  else { sim.print('[-] DNS nach außen gesperrt – nichts ausgeleitet.'); outcome('blocked', 'DNS nach außen gesperrt'); }
  tick(3);
}
function psexec(sim, src, target) {
  const t = byName(target);
  if (!t) { sim.print('Syntax: psexec DC01'); return; }
  const adm = loot().creds.find(c => c.admin);
  if (!adm) { sim.print('[-] Zugriff verweigert: Für psexec braucht man Admin-Zugangsdaten.'); outcome('blocked', 'keine Admin-Daten'); return; }
  const r = send(sim, src, ipOf(t), { proto: 'TCP', app: 'SMB', sport: N.eph(), dport: 445, title: `Lateral Movement: ${src.name} → ${t.name}`, expl: `Mit den gestohlenen Admin-Daten (${adm.user}) meldet sich der Angreifer über SMB an ${t.name} an und legt einen Dienst an, der seinen Code startet (PsExec-Prinzip).`, info: `SMB2 SESSION_SETUP SEEPARK\\${adm.user} · ADMIN$ · svcctl CreateService` });
  if (!r.ok) { sim.print(`[-] ${t.name} nicht erreichbar.`); outcome('blocked', 'nicht erreichbar'); return; }
  log(t, { eid: '4624', lvl: 'warn', msg: `Anmeldung über das Netz (Typ 3): ${adm.user} von ${src.name}`, user: adm.user, src: ipOf(src), admin: true, real: true });
  log(t, { eid: '7045', lvl: 'warn', msg: 'Neuer Dienst installiert: „PSEXESVC“', real: true });
  if (hostSec(t).edr && hostSec(t).edrBlock) { log(t, { eid: 'EDR', lvl: 'crit', msg: 'EDR: Fernausführung über Dienst blockiert', real: true }); sim.print('[-] EDR auf dem Ziel blockiert die Ausführung.'); outcome('blocked', 'EDR'); return; }
  hostSec(t).infected = true; hostSec(t).malware = 'Fernzugriff über PsExec';
  addUnique(loot().sessions, t.name);
  sim.print(`[+] Sitzung auf ${t.name} als ${adm.user}.`, `    Weiter mit: session ${t.name} ransom`);
  outcome('ok', `Sitzung auf ${t.name}`); tick(3);
}
function sameSegment(a, b) { return a.ifaces.some((_, i) => N.l2Endpoints(a, i).some(e => e.dev === b)); }
function switchesBetween(a, b) {
  for (let i = 0; i < a.ifaces.length; i++) { const e = N.l2Endpoints(a, i).find(x => x.dev === b); if (e) return e.path.map(h => N.byId(h.id)).filter(d => d && d.type === 'switch'); }
  return [];
}
function arpspoof(sim, src, victim, gw) {
  const v = byName(victim);
  if (!v || !gw) { sim.print('Syntax: arpspoof CL-ST2-01 192.168.20.1'); return; }
  if (!sameSegment(src, v)) { sim.print(`[-] ${v.name} ist nicht im selben Netzsegment – ARP funktioniert nur im eigenen LAN.`); outcome('blocked', 'anderes Segment'); return; }
  const sws = switchesBetween(src, v), dai = sws.find(s => hostSec(s).dai);
  const path = (() => { for (let i = 0; i < src.ifaces.length; i++) { const e = N.l2Endpoints(src, i).find(x => x.dev === v); if (e) return e.path; } return null; })();
  if (path) sim.frame({ paths: [path], proto: 'Angriff', from: src, to: v, title: `Gefälschte ARP-Antwort: „${gw} ist bei mir“`, expl: `${src.name} behauptet, die MAC-Adresse des Gateways ${gw} zu haben. ARP prüft das nicht – ${v.name} glaubt es und schickt künftig alles über den Angreifer (Man-in-the-Middle).`, layers: { l2: { src: src.ifaces[0].mac, dst: v.ifaces[0].mac, type: '0x0806 (ARP)' }, l7: `ARP Reply (unaufgefordert): ${gw} ist ${src.ifaces[0].mac}` } });
  if (dai) {
    log(dai, { eid: 'DAI', lvl: 'crit', msg: `Dynamic ARP Inspection: gefälschtes ARP von ${src.name} (${src.ifaces[0].mac}) für ${gw} verworfen`, src: ipOf(src), real: true });
    sim.fail(dai, 'Dynamic ARP Inspection verwirft das Paket', `${dai.name} vergleicht ARP-Antworten mit der Tabelle aus DHCP Snooping. ${gw} gehört nicht zu ${src.name} – das Paket wird verworfen und gemeldet.`);
    sim.print('[-] Gefälschte ARP-Pakete werden vom Switch verworfen (DAI).'); outcome('blocked', 'DAI'); tick(1); return;
  }
  v.arp[gw] = src.ifaces[0].mac; addUnique(loot().mitm, v.name);
  const who = v.loggedIn ? ` Mitgeschnitten: Anmeldung von ${v.loggedIn} am Intranet (HTTP, Klartext).` : '';
  if (who) addUnique(loot().data, `Mitschnitt von ${v.name}`);
  sim.print(`[+] ${v.name} schickt jetzt alles über ${src.name}.${who}`, '    Erkennen: arp -a auf dem Opfer zeigt für das Gateway die MAC des Angreifers.');
  outcome('ok', `MITM bei ${v.name}`); tick(2);
}
const isMitm = v => { const gw = v.gw; if (!gw || !v.arp?.[gw]) return false; const a = attackers().find(x => x.ifaces.some(f => f.mac === v.arp[gw])); return !!a; };
function rogueDhcp(sim, src) {
  const victims = S().devices.filter(d => d !== src && d.type === 'pc' && d.dhcp && sameSegment(src, d));
  sim.print('[*] Starte eigenen DHCP-Server: Gateway und DNS = ' + ipOf(src));
  let n = 0;
  victims.forEach(v => {
    const sws = switchesBetween(src, v), snoop = sws.find(s => hostSec(s).dhcpSnoop);
    const path = (() => { for (let i = 0; i < src.ifaces.length; i++) { const e = N.l2Endpoints(src, i).find(x => x.dev === v); if (e) return e.path; } return null; })();
    if (path && n < 2) sim.frame({ paths: [path], proto: 'Angriff', from: src, to: v, title: 'Fremder DHCP-Server: DHCPOFFER', expl: `${src.name} antwortet schneller als der echte DHCP-Server und trägt sich selbst als Gateway und DNS-Server ein.`, layers: { l2: { src: src.ifaces[0].mac, dst: 'FF:FF:FF:FF:FF:FF', type: '0x0800 (IPv4)' }, l7: `DHCPOFFER Router=${ipOf(src)} DNS=${ipOf(src)}` } });
    if (snoop) { log(snoop, { eid: 'DHCP-SNOOP', lvl: 'crit', msg: `DHCP Snooping: DHCPOFFER von nicht vertrauenswürdigem Port (${src.name}) verworfen`, src: ipOf(src), real: true }); return; }
    v.gw = ipOf(src); v.dns = ipOf(src); n++;
  });
  if (victims.length && n === 0) { sim.print('[-] Der Switch verwirft fremde DHCP-Angebote (DHCP Snooping).'); outcome('blocked', 'DHCP Snooping'); }
  else { sim.print(`[+] ${n} Clients nutzen jetzt ${src.name} als Gateway und DNS-Server.`); outcome(n ? 'ok' : 'blocked', `${n} Clients umgeleitet`); }
  tick(2);
}
function synflood(sim, src, target, port) {
  port = +port || 80; const ip = resolve(src, target);
  if (!ip) { sim.print('Syntax: synflood 203.0.113.2 80'); return; }
  let arrived = 0, dropped = 0, dev = null;
  for (let i = 0; i < 30; i++) {
    const r = send(sim, src, ip, { proto: 'TCP', app: 'Angriff', sport: N.eph(), dport: port, flags: 'SYN', sig: 'syn-flood', title: 'SYN-Flood', expl: 'Tausende SYN-Pakete mit gefälschten Absendern. Der Server reserviert für jedes einen Platz und wartet auf das ACK, das nie kommt – bis kein Platz mehr frei ist.', info: 'SYN (Flut)' }, { show: i < 3 });
    if (r.ok) { arrived++; dev = r.dev; } else if (r.ips || r.blocked) dropped++;
  }
  sim.print(`[*] 30 000 SYN-Pakete gesendet (dargestellt: 30) – angekommen: ${arrived}, verworfen: ${dropped}`);
  if (dev && arrived >= 15 && (dev.services?.web?.on)) {
    hostSec(dev).dos = true;
    log(dev, { eid: 'WEB', lvl: 'crit', msg: 'Webserver: SYN-Warteschlange voll, keine neuen Verbindungen möglich', real: true });
    sim.info(dev, `${dev.name} ist überlastet`, 'Die Webseite ist nicht mehr erreichbar (Denial of Service). Gegenmaßnahmen: IPS mit Drop-Regel, Rate-Limits, SYN-Cookies, DDoS-Schutz beim Provider.');
    sim.print(`[+] ${dev.name} antwortet nicht mehr – Webseite offline.`); outcome('ok', 'Webseite offline');
  } else { sim.print('[-] Der Dienst hält stand.'); outcome('blocked', 'abgewehrt'); }
  tick(2);
}
function sqlmap(sim, src, url) {
  const ip = resolve(src, url);
  if (!ip) { sim.print('Syntax: sqlmap http://203.0.113.2/login.php'); return; }
  sim.print(`sqlmap -u "${url}?user=admin" --dump`, '[*] Teste Parameter „user“ …');
  const r = send(sim, src, ip, { proto: 'TCP', app: 'HTTP', sport: N.eph(), dport: 80, title: "SQL-Injection: user=admin' OR 1=1--", expl: "Der Angreifer schreibt SQL-Befehle in ein Eingabefeld. Baut die Webanwendung daraus ungeprüft eine Datenbankabfrage, liefert die Datenbank alle Datensätze statt nur einen.", info: "GET /login.php?user=admin' OR 1=1-- HTTP/1.1" });
  if (!r.ok) { sim.print('[-] Keine Antwort (Firewall/IPS).'); outcome('blocked', 'blockiert'); tick(1); return; }
  const w = r.dev;
  if (!w.services?.web?.on || hostSec(w).dos) { sim.print('[-] Kein Webserver erreichbar.'); outcome('blocked', 'kein Webserver'); return; }
  if (!hostSec(w).vulnWeb) { log(w, { eid: 'WEB', lvl: 'info', msg: "Webanwendung: ungültige Eingabe abgewiesen (user=admin' OR 1=1--)", susp: true, real: true }); sim.print('[-] Parameter „user“ ist nicht angreifbar (vorbereitete Abfragen).'); outcome('blocked', 'gepatcht'); tick(1); return; }
  log(w, { eid: 'WEB', lvl: 'crit', msg: "Webanwendung: SQL-Fehler und 1243 Datensätze an 1 Anfrage ausgeliefert (user=admin' OR 1=1--)", susp: true, real: true });
  addUnique(loot().data, 'Datenbank der Webseite (Terminanfragen)');
  sim.print("[+] Parameter „user“ ist angreifbar (boolean-based blind).", '[+] Tabelle terminanfragen: 1243 Einträge (Name, Telefon, Geburtsdatum, Anliegen)', '    → personenbezogene Gesundheitsdaten! Meldepflicht nach DSGVO prüfen.');
  outcome('ok', 'Datenbank ausgelesen'); tick(2);
}

/* ======================= Befehle am Angreifer ======================= */
const RED_HELP = [
  'Angriffswerkzeuge (nur Simulation):',
  '  nmap -sn 192.168.20.0/24          Ping-Sweep: welche Geräte gibt es?',
  '  nmap 203.0.113.2                  Portscan: welche Dienste sind offen?',
  '  spray DC01 Sommer2026!            Password Spraying gegen Domänenkonten',
  '  phish m.becker [--neu]            Phishing-Mail mit Makro-Dokument',
  '  sessions                          übernommene Rechner anzeigen',
  '  session CL-ST1-01 dump|ransom|exfil|psexec DC01',
  '  psexec DC01                       mit Admin-Daten auf einen Server',
  '  arpspoof CL-ST2-01 192.168.20.1   Man-in-the-Middle im LAN',
  '  dhcp-rogue                        eigener DHCP-Server im LAN',
  '  synflood 203.0.113.2 80           Webseite überlasten',
  '  sqlmap http://203.0.113.2/login.php   SQL-Injection',
  '  loot                              Beute anzeigen',
  'Häufige Kennwörter: ' + WORDLIST.join(', '),
  'Normale Befehle (ping, ipconfig …) gehen auch.',
];
function showLoot(sim) {
  const l = loot();
  sim.print('Beute:', `  Geräte: ${l.hosts.join(', ') || '–'}`, `  Offene Ports: ${Object.entries(l.ports).map(([k, v]) => `${k} (${v.join(',') || '–'})`).join('; ') || '–'}`,
    `  Zugangsdaten: ${l.creds.map(c => c.user + (c.admin ? ' [ADMIN]' : '')).join(', ') || '–'}`, `  Sitzungen: ${l.sessions.join(', ') || '–'}`,
    `  Daten: ${l.data.join('; ') || '–'}`, `  Verschlüsselte Dateien: ${l.encrypted}`);
}
function sessionCmd(sim, src, args) {
  const h = byName(args[0] || '');
  if (!h) { sim.print('Syntax: session CL-ST1-01 dump|ransom|exfil|psexec DC01'); return; }
  if (!c2Alive(sim, h, src)) return;
  const sub_ = (args[1] || '').toLowerCase();
  if (sub_ === 'dump') return dump(sim, h);
  if (sub_ === 'ransom') {
    /* Mit erbeuteten Admin-Daten (auf einem Server oder mit --admin) verschlüsselt die Schadsoftware alles, sonst nur, was der angemeldete Benutzer ändern darf */
    const adm = loot().creds.find(c => c.admin);
    const sam = adm && (h.type === 'server' || args.includes('--admin')) ? adm.user : userOfHost(h);
    return encrypt(sim, h, sam || 'SYSTEM', `Schadsoftware auf ${h.name}`);
  }
  if (sub_ === 'exfil') return exfil(sim, h, src);
  if (sub_ === 'psexec') return psexec(sim, h, args[2]);
  if (sub_ === 'nmap') return attackCmd(sim, h, ['nmap', ...args.slice(2)], src);
  sim.print('Unterbefehle: dump, ransom, exfil, psexec <Server>, nmap …');
}
function attackCmd(sim, d, parts, via) {
  const [c, ...a] = parts; const cmd = c.toLowerCase();
  if (cmd === 'nmap') { if (a[0] === '-sn') return nmapSweep(sim, d, a[1]); const t = a.filter(x => !x.startsWith('-'))[0]; if (!t) { sim.print('Syntax: nmap 203.0.113.2  oder  nmap -sn 192.168.20.0/24'); return true; } return nmapPorts(sim, d, t); }
  if (cmd === 'spray' || cmd === 'kerbrute') return spray(sim, d, a.filter(x => !x.startsWith('-') && x !== 'passwordspray')[0], a.filter(x => !x.startsWith('-') && x !== 'passwordspray')[1]);
  if (cmd === 'phish') return phish(sim, d, a[0], a.includes('--neu'));
  if (cmd === 'sessions') { sim.print('Aktive Sitzungen:', ...(loot().sessions.length ? loot().sessions.map(s => `  ${s}${hostSec(byName(s)).isolated ? ' (isoliert – keine Verbindung)' : ''}`) : ['  (keine)'])); return true; }
  if (cmd === 'session') return sessionCmd(sim, d, a);
  if (cmd === 'psexec') return psexec(sim, d, a[0]);
  if (cmd === 'arpspoof') return arpspoof(sim, d, a.filter(x => !x.startsWith('-'))[0], a.filter(x => !x.startsWith('-'))[1]);
  if (cmd === 'dhcp-rogue') return rogueDhcp(sim, d);
  if (cmd === 'synflood' || cmd === 'hping3') return synflood(sim, d, a.filter(x => !x.startsWith('-'))[0], a.filter(x => !x.startsWith('-'))[1]);
  if (cmd === 'sqlmap') return sqlmap(sim, d, a.filter(x => !x.startsWith('-'))[0]);
  if (cmd === 'loot') { showLoot(sim); return true; }
  return false;
}
const RED_CMDS = ['nmap', 'spray', 'kerbrute', 'phish', 'sessions', 'session', 'psexec', 'arpspoof', 'dhcp-rogue', 'synflood', 'hping3', 'sqlmap', 'loot'];
N.HOOKS.command = (sim, d, raw) => {
  if (d.role !== 'attacker') return false;
  const parts = raw.split(/\s+/), cmd = parts[0].toLowerCase();
  if (cmd === 'help' || cmd === 'hilfe' || cmd === '?') { sim.print(...RED_HELP); return true; }
  if (!RED_CMDS.includes(cmd)) return false;
  const rv = st().rvb;
  if (rv && rv.active && cmd !== 'loot' && cmd !== 'sessions') {
    if (rv.phase !== 'red') { sim.print('Red gegen Blue: Jetzt ist das Blue Team dran. Warte auf die nächste Runde.'); return true; }
    if (rv.redUsed >= 1) { sim.print('Red gegen Blue: Pro Runde ist nur ein Angriff erlaubt.'); return true; }
    rv.redUsed++;
  }
  st().outcome = null;
  attackCmd(sim, d, parts);
  if (rv && rv.active && cmd !== 'loot' && cmd !== 'sessions') { rv.history.push({ round: rv.round, who: 'Red', what: raw, result: st().outcome?.txt || '' }); if (st().outcome?.kind === 'blocked') rv.blue += 2; }
  after(sim);
  return true;
};

/* ======================= Abwehr (Blue Team) ======================= */
const BLUE = {
  isolate(d, on = true) { hostSec(d).isolated = on; log(d, { eid: 'EDR', lvl: 'info', msg: on ? 'Gerät vom Netz isoliert (Blue Team)' : 'Isolierung aufgehoben' }); },
  clean(d) { const h = hostSec(d); const was = h.infected; h.infected = false; h.malware = ''; h.dos = false; const L = loot(); L.sessions = L.sessions.filter(x => x !== d.name); log(d, { eid: 'EDR', lvl: 'info', msg: was ? 'Schadsoftware entfernt, Gerät neu aufgesetzt' : 'Prüfung: keine Schadsoftware gefunden' }); return was; },
  restartWeb(d) { hostSec(d).dos = false; log(d, { eid: 'WEB', msg: 'Webdienst neu gestartet' }); },
  patchWeb(d) { hostSec(d).vulnWeb = false; log(d, { eid: 'WEB', msg: 'Webanwendung aktualisiert: Eingaben werden geprüft (vorbereitete Abfragen)' }); },
  unlock(u) { u.locked = false; u.badPw = 0; },
  resetPw(u) { u.weakPw = null; u.badPw = 0; u.locked = false; const L = loot(); L.creds = L.creds.filter(c => c.user !== u.sam); L.admin = L.creds.some(c => c.admin); },
  disable(u, off = true) { u.enabled = !off; },
  shutPort(sw, idx) { const l = N.linkAt(sw.id, idx); if (!l) return null; const nb = N.neighbor(sw, idx); N.removeLink(l.id); hostSec(sw).shut.push({ port: sw.ifaces[idx].name, dev: nb?.dev.name || '?' }); log(sw, { eid: 'PORT-SEC', lvl: 'info', msg: `Port ${sw.ifaces[idx].name} abgeschaltet (${nb?.dev.name || '?'})` }); return nb?.dev; },
  backup(label) {
    const s = st(); const snap = {};
    S().devices.filter(d => d.type === 'server' && d.folders).forEach(d => { snap[d.id] = Object.fromEntries(d.folders.map(f => [f.id, [...(f.files || [])]])); });
    s.backups.push({ n: s.seq++, t: s.clock, label: label || `Sicherung ${hms(s.clock)}`, snap });
    if (s.backups.length > 6) s.backups.shift();
  },
  restore(b) {
    let n = 0;
    Object.entries(b.snap).forEach(([id, map]) => { const d = N.byId(id); if (!d) return; d.folders.forEach(f => { if (map[f.id]) { if (JSON.stringify(f.files) !== JSON.stringify(map[f.id])) n++; f.files = [...map[f.id]]; } }); });
    st().restoreTest = st().clock;
    log(siemDev() || dcDev(), { eid: 'BACKUP', msg: `Wiederherstellung aus „${b.label}“: ${n} Ordner zurückgesetzt` });
    return n;
  },
  quickLockout(v = 5) {
    const dir = dirOf(); if (!dir) return false;
    let g = dir.gpos.find(x => x.name === 'Kontosperrung');
    if (!g) { g = { id: N.uid('gpo'), name: 'Kontosperrung', enabled: true, filter: ['Authentifizierte Benutzer'], set: {}, drives: [], printers: [] }; dir.gpos.push(g); }
    g.set.lockout = { on: true, value: v };
    dir.links.domain = dir.links.domain || []; if (!dir.links.domain.includes(g.id)) dir.links.domain.push(g.id);
    return true;
  },
  quickMacro() {
    const dir = dirOf(); if (!dir) return false;
    let g = dir.gpos.find(x => x.name === 'Office-Makros blockieren');
    if (!g) { g = { id: N.uid('gpo'), name: 'Office-Makros blockieren', enabled: true, filter: ['Authentifizierte Benutzer'], set: {}, drives: [], printers: [] }; dir.gpos.push(g); }
    g.set.macroBlock = { on: true };
    dir.links.domain = dir.links.domain || []; if (!dir.links.domain.includes(g.id)) dir.links.domain.push(g.id);
    return true;
  },
  /* Ausgehenden Verkehr der internen Netze einschränken: nur Web und Ping nach außen, DNS nur vom DC */
  quickEgress(fw) {
    const F = fw.fw, dc = dcDev(), dcip = dc ? ipOf(dc) : '192.168.10.10';
    let n = 0;
    fw.ifaces.forEach((f, idx) => {
      if (idx === 0 || !f.ip || F.rules.some(r => r.iface === idx && r.descr === 'Egress: alles andere sperren')) return;
      const any = F.rules.find(r => r.iface === idx && !r.disabled && r.action === 'pass' && r.proto === 'any' && r.src?.type === 'ifnet' && (!r.dst || r.dst.type === 'any'));
      if (!any) return;
      const R = o => N.fwRule({ iface: idx, ...o });
      const add = [
        R({ src: { type: 'ifnet', iface: idx }, dst: { type: 'net', value: '192.168.0.0/16' }, descr: 'Egress: interne Netze' }),
        R({ proto: 'UDP', src: { type: 'host', value: dcip }, dport: '53', descr: 'Egress: nur DC darf DNS nach außen' }),
        R({ proto: 'TCP', src: { type: 'ifnet', iface: idx }, dport: '80', descr: 'Egress: Web (HTTP)' }),
        R({ proto: 'ICMP', src: { type: 'ifnet', iface: idx }, descr: 'Egress: Ping' }),
        R({ action: 'block', src: { type: 'ifnet', iface: idx }, descr: 'Egress: alles andere sperren', log: true }),
      ];
      F.rules.splice(F.rules.indexOf(any), 0, ...add);
      any.disabled = true; n++;
    });
    return n;
  },
};

/* ======================= Schwachstellenscan ======================= */
const egressOpen = fw => !!fw.fw.rules.find(r => r.iface === 1 && !r.disabled && r.action === 'pass' && r.proto === 'any' && r.src?.type === 'ifnet' && (!r.dst || r.dst.type === 'any'));
const segOpen = fw => fw.fw.rules.filter((r, i) => r.iface >= 2 && !r.disabled && r.action === 'pass' && r.proto === 'any' && (!r.dst || r.dst.type === 'any') && r.src?.type === 'ifnet' && !fw.fw.rules.slice(0, i).some(b => b.iface === r.iface && !b.disabled && b.action !== 'pass' && b.dst?.type === 'ifnet' && b.dst.iface === 1));
function vulnScan(simOut) {
  const out = [], add = (sev, host, title, fix, tab) => out.push({ sev, host, title, fix, tab });
  const dir = dirOf(), dc = dcDev();
  firewalls().forEach(fw => {
    const ids = idsOf(fw);
    if (!ids.on) add('hoch', fw.name, 'Kein IDS/IPS aktiv – Angriffe im Netzverkehr bleiben unbemerkt', 'IDS/IPS einschalten, mindestens auf WAN und auf den internen Schnittstellen.', 'ids');
    else if (!ids.ifaces.slice(1).some(Boolean)) add('mittel', fw.name, 'IDS überwacht nur WAN – Angriffe von innen (Gäste, infizierte PCs) sieht es nicht', 'Auch LAN/HAUSB/DMZ überwachen.', 'ids');
    if (ids.on && ids.mode !== 'ips') add('niedrig', fw.name, 'IDS nur im Meldemodus – nichts wird blockiert', 'Für kritische Signaturen IPS-Modus mit „drop“.', 'ids');
    if (!fw.fw.syslog) add('mittel', fw.name, 'Firewall sendet keine Protokolle an das SIEM', 'Syslog an das SIEM aktivieren.', 'ids');
    if (egressOpen(fw)) add('hoch', fw.name, 'Kein Egress-Filter: Das LAN darf beliebig ins Internet (C2-Verbindungen, DNS-Tunnel)', 'Ausgehend nur nötige Dienste erlauben, DNS nur vom DC.', 'netz');
    segOpen(fw).forEach(r => add('mittel', fw.name, `Segment ${N.fwIfName(fw, r.iface)} darf überallhin („${r.descr}“) – keine Trennung vom LAN`, 'Nur nötige Ziele freigeben (z. B. Alias SERVER_LAN), Rest sperren.', 'netz'));
  });
  if (!siemDev()) add('hoch', '–', 'Kein SIEM – Protokolle werden nirgends zentral ausgewertet', 'SIEM-Rolle auf einem Server installieren.', 'siem');
  const noEdr = [], noAgent = [];
  S().devices.filter(d => (d.type === 'pc' || d.type === 'server') && isClinic(d)).forEach(d => {
    const h = hostSec(d);
    if (h.infected) add('kritisch', d.name, `Kompromittiert: ${h.malware || 'Schadsoftware'}`, 'Isolieren, bereinigen/neu aufsetzen, Kennwörter zurücksetzen.', 'endpunkte');
    if (!h.av) add('hoch', d.name, 'Virenschutz ausgeschaltet', 'Virenschutz einschalten.', 'endpunkte');
    if (!h.edr) noEdr.push(d.name);
    if (siemDev() && !h.agent && d !== siemDev()) noAgent.push(d.name);
    if (h.dos) add('hoch', d.name, 'Dienst überlastet (Denial of Service)', 'Ursache abstellen, Dienst neu starten.', 'netz');
    if (h.vulnWeb) add('kritisch', d.name, 'Webanwendung anfällig für SQL-Injection (/login.php)', 'Anwendung aktualisieren (vorbereitete Abfragen), bis dahin IPS-Drop-Regel.', 'netz');
    if (h.adminCache && !hostSec(dc).tiering) add('hoch', d.name, `Domänen-Admin ${h.adminCache} meldet sich an diesem Arbeitsplatz an – Anmeldedaten liegen im Speicher`, 'Admin-Tiering: Admin-Konten nur auf Servern/Admin-PCs.', 'netz');
    if (isMitm(d)) add('kritisch', d.name, 'ARP-Cache vergiftet – Verkehr läuft über den Angreifer', 'DAI einschalten, ARP-Cache leeren (arp -d).', 'netz');
    if (d.dhcp && attackers().some(a => ipOf(a) === d.dns)) add('kritisch', d.name, 'DNS/Gateway von fremdem DHCP-Server', 'DHCP Snooping einschalten, ipconfig /renew.', 'netz');
  });
  if (noEdr.length) add('mittel', noEdr.length > 2 ? `${noEdr.length} Geräte` : noEdr.join(', '), `Kein EDR – neue Schadsoftware wird nicht am Verhalten erkannt (${noEdr.join(', ')})`, 'EDR-Agent installieren, auf Arbeitsplätzen im Blockiermodus.', 'endpunkte');
  if (noAgent.length) add('niedrig', noAgent.length > 2 ? `${noAgent.length} Geräte` : noAgent.join(', '), `Kein SIEM-Agent – Ereignisse fehlen im SIEM (${noAgent.join(', ')})`, 'Agent installieren (Log-Quellen anbinden).', 'endpunkte');
  if (dir) {
    if (!lockoutThreshold()) add('hoch', dc?.name || 'DC', 'Keine Kontosperrung – Kennwörter lassen sich unbegrenzt durchprobieren', 'Kontensperrungsschwelle 5–10 per GPO auf Domänenebene.', 'netz');
    if (!hostSec(dc).mfa) add('mittel', dc?.name || 'DC', 'Keine Mehr-Faktor-Authentifizierung', 'MFA für Fernzugriff und Admins einführen.', 'netz');
    dir.users.filter(u => u.weakPw).forEach(u => add('hoch', u.sam, `Schwaches Kennwort (steht in gängigen Wortlisten)`, 'Kennwort zurücksetzen, Kennwortrichtlinie verschärfen, Schulung.', 'endpunkte'));
    dir.users.filter(u => u.locked).forEach(u => add('niedrig', u.sam, 'Konto gesperrt', 'Ursache klären, dann entsperren.', 'endpunkte'));
    if (!dir.gpos.some(g => g.enabled && g.set.macroBlock?.on)) add('hoch', 'Domäne', 'Office-Makros aus dem Internet sind erlaubt', 'GPO „Makros aus dem Internet blockieren“.', 'netz');
  }
  S().devices.filter(d => d.type === 'switch' && isClinic(d)).forEach(sw => { const h = hostSec(sw); if (!h.dhcpSnoop || !h.dai) add('mittel', sw.name, `Switch ohne ${[!h.dhcpSnoop && 'DHCP Snooping', !h.dai && 'Dynamic ARP Inspection'].filter(Boolean).join(' und ')}`, 'Schutzfunktionen am Access-Switch einschalten.', 'netz'); });
  const s = st();
  if (!s.backups.length) add('kritisch', '–', 'Keine Datensicherung vorhanden', 'Backup anlegen (3-2-1-Regel).', 'netz');
  else if (s.clock - s.backups[s.backups.length - 1].t > 24 * 60) add('mittel', '–', 'Letzte Sicherung älter als 24 Stunden', 'Regelmäßig sichern.', 'netz');
  // der Scanner erzeugt selbst Verkehr (kann im IDS als Fehlalarm auftauchen)
  const sc = siemDev();
  if (sc && simOut) { const web = byName('WEB01'); if (web) nmapPorts(simOut, sc, ipOf(web), { noLoot: true }); after(simOut); }
  return out.sort((a, b) => SEV_RANK[b.sev] - SEV_RANK[a.sev]);
}
function hardening() { const f = vulnScan(null); const w = f.reduce((m, x) => m + SEV_RANK[x.sev] ** 1.5, 0); return { findings: f, score: Math.max(0, Math.min(100, Math.round(100 - w * 1.1))) }; }

/* ======================= Ziele (Red Team) ======================= */
const OBJECTIVES = [
  { id: 'recon', pts: 1, title: 'Aufklärung: offene Ports der Klinik von außen finden', ok: () => Object.entries(loot().ports).some(([ip, p]) => !N.isPrivate(ip) && p.length) },
  { id: 'sqli', pts: 3, title: 'Datenbank der Webseite auslesen (SQL-Injection)', ok: () => loot().data.some(x => x.startsWith('Datenbank')) },
  { id: 'dos', pts: 2, title: 'Webseite lahmlegen (DoS)', ok: () => S().devices.some(d => d.sec?.dos) },
  { id: 'cred', pts: 2, title: 'Ein gültiges Domänenkonto erbeuten', ok: () => loot().creds.length > 0 },
  { id: 'foot', pts: 3, title: 'Schadsoftware auf einem Klinik-PC (Sitzung)', ok: () => loot().sessions.length > 0 },
  { id: 'mitm', pts: 2, title: 'Verkehr eines PCs mitlesen (MITM)', ok: () => S().devices.some(d => d.type === 'pc' && isMitm(d)) || S().devices.some(d => d.dhcp && attackers().some(a => ipOf(a) === d.dns)) },
  { id: 'admin', pts: 4, title: 'Domänen-Admin werden', ok: () => loot().admin },
  { id: 'ransom', pts: 4, title: 'Daten auf dem Dateiserver verschlüsseln', ok: () => loot().encrypted > 0 },
  { id: 'exfil', pts: 3, title: 'Daten aus dem Netz schleusen', ok: () => loot().data.some(x => x.startsWith('Datenabfluss')) },
];
function rvbAfter() {
  const s = st(), rv = s.rvb; if (!rv || !rv.active) return;
  OBJECTIVES.forEach(o => { if (!rv.got.includes(o.id) && o.ok()) { rv.got.push(o.id); rv.red += o.pts; rv.history.push({ round: rv.round, who: 'Red', what: `Ziel erreicht: ${o.title}`, result: `+${o.pts}` }); } });
  if (rv.phase === 'red' && rv.redUsed >= 1) { rv.phase = 'blue'; rv.ap = rv.apMax; }
}

/* ======================= Vorlage „Sicherheit“ ======================= */
function presetSec() {
  N.presetFirewall();
  const dc = byName('DC01'), dir = dc.services.adds.dir, s = N.state();
  const ub = dir.ous.find(o => o.name === 'Benutzer');
  dir.users.push({ sam: 'k.wagner', first: 'Klara', last: 'Wagner', display: 'Klara Wagner', ou: ub.id, enabled: true, desc: 'Pflege Station 2', weakPw: 'Sommer2026!' });
  dir.users.push({ sam: 'p.neumann', first: 'Paul', last: 'Neumann', display: 'Paul Neumann (Praktikant)', ou: ub.id, enabled: true, desc: 'Praktikant', weakPw: 'Klinik123' });
  N.findGroup(dir, 'Station 2').members.push('k.wagner', 'p.neumann');
  const swA = byName('SW-HAUS-A'), swB = byName('SW-HAUS-B'), swI = byName('SW-INTERNET');
  const siem = N.makeDevice('server', 170, 320, { name: 'SIEM01' }); N.setHost(siem, '192.168.10.30', '192.168.10.1', '192.168.10.10', { domain: 'seepark.local' }); siem.siem = true; siem.features = [];
  N.connect(swA, siem);
  dir.computers.push({ name: 'SIEM01', ou: dir.ous.find(o => o.name === 'Computer').id });
  const att = N.makeDevice('pc', 1040, -125, { name: 'ANGREIFER' }); N.setHost(att, '203.0.113.66', '203.0.113.2', ''); att.dhcp = false; att.role = 'attacker';
  N.connect(swI, att);
  const gast = N.makeDevice('pc', 1050, 330, { name: 'GAST-LAPTOP' }); gast.role = 'attacker'; gast.dhcp = true;
  N.connect(swB, gast);
  N.silentDhcp();
  s.sec = fresh();
  S().devices.forEach(d => hostSec(d));
  dc.sec.agent = true; dc.sec.edr = false; siem.sec.agent = true;
  byName('WEB01').sec.vulnWeb = true;
  byName('CL-IT-01').sec.adminCache = 'adm.l.schulz';
  [att, gast].forEach(a => { a.sec = { av: false, agent: false }; });
  firewalls().forEach(idsOf);
  // Mitarbeitende sind angemeldet
  [['CL-ST1-01', 'm.becker'], ['CL-SL-01', 's.yilmaz'], ['CL-IT-01', 'l.schulz'], ['CL-ST2-01', 'k.wagner']].forEach(([pc, u]) => { try { N.runCommand(new N.Sim({ showArp: false }), byName(pc), 'login ' + u); } catch { /* egal */ } });
  S().devices.forEach(d => { d.arp = {}; d.mact = {}; d.dnsCache = {}; });
  s.sec.clock = 7 * 60 + 55;
  BLUE.backup('Vortag 23:00 (automatisch)'); s.sec.backups[0].t = -60;
  s.sec.clock = 8 * 60;
  firewalls().forEach(fw => { fw.fw.log = []; fw.fw.states = []; fw.fw.natStates = []; });
}
N.PRESETS.sicherheit = presetSec;

return { st, fresh, hms, tick, hostSec, idsOf, siemDev, attackers, firewalls, dcDev, dirOf, log, after, correlate, harvestFw, parseRule, inspect,
  BLUE, vulnScan, isClinic, egressOpen, segOpen, hardening, OBJECTIVES, isMitm, lockoutThreshold, macroBlocked, WORDLIST, RED_HELP, DEFAULT_IDS, DEFAULT_RULES, SEV_RANK, userOfHost, loot, presetSec };
})();
if (typeof window !== 'undefined') window.SEC = SEC;
