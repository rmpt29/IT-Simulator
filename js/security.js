'use strict';
/* Klinik am Seepark – IT-Sicherheit: Oberfläche (Red Team, SIEM, IDS/IPS, Endpunkte, Netz, Schwachstellen, Übungen, Red gegen Blue, Vorfallbericht, ISMS nach BSI IT-Grundschutz und ISO 27001) */
(() => {
const X = window.SEEPARK;
const { el, toast } = X;
const $ = (s, r = document) => r.querySelector(s);
const N = NET;
const st = () => SEC.st();
const byName = n => N.byName(n);
const ipOf = d => N.firstIP(d);
const KEY_TAB = 'seepark-sec-tab';
const U = { tab: (() => { try { return localStorage.getItem(KEY_TAB) || 'lage'; } catch { return 'lage'; } })(), siemTab: 'alarme', q: '', alert: null, term: [], att: null, ex: null, evDev: null, scan: null, fw: null, editRule: null };

/* ======================= Hilfen ======================= */
const SEV_CLS = { kritisch: 'crit', hoch: 'high', mittel: 'mid', niedrig: 'low' };
const sev = s => el('span', { class: 'sev ' + (SEV_CLS[s] || 'low') }, s);
const tbl = (head, rows, o = {}) => el('div', { class: 'sec-tw' }, el('table', { class: 'sec-table' + (o.cls ? ' ' + o.cls : '') }, el('thead', {}, el('tr', {}, head.map(h => el('th', {}, h)))), el('tbody', {}, rows.length ? rows : el('tr', {}, el('td', { colspan: head.length, class: 'muted small' }, o.empty || 'Keine Einträge.')))));
const sw = (label, on, fn, o = {}) => el('label', { class: 'sw' + (o.small ? ' small' : ''), title: o.title || '' }, el('input', { type: 'checkbox', checked: !!on, disabled: !!o.disabled, onchange: e => fn(e.target.checked, e) }), el('span', { class: 'sw-k' }), label ? el('span', {}, label) : null);
const sel = (opts, val, fn) => { const s = el('select', { onchange: e => fn(e.target.value) }, opts.map(([v, t]) => el('option', { value: v, selected: String(v) === String(val) }, t))); return s; };
const card = (title, ...kids) => el('section', { class: 'card sec-card' }, title ? el('h3', {}, title) : null, ...kids);
const p = (t, cls) => el('p', { class: cls || 'small' }, t);
const hms = SEC.hms;
function refresh() { X.changed(false); renderSec(); }
const active = () => SEC.attackers().length > 0 && !!N.state().sec;

/* Blue-Team-Aktion: im Modus „Red gegen Blue“ kostet sie einen Aktionspunkt */
function blueAct(label, fn, free = false) {
  const rv = st().rvb;
  if (rv?.active && !free) {
    if (rv.phase !== 'blue') { toast('Red gegen Blue: Jetzt ist das Red Team dran.', true); renderSec(); return; }
    if (rv.ap <= 0) { toast('Keine Aktionspunkte mehr – Runde beenden.', true); renderSec(); return; }
    rv.ap--; rv.history.push({ round: rv.round, who: 'Blue', what: label, result: '' });
  }
  try { fn(); } catch (e) { console.error(e); toast('Fehler: ' + e.message, true); }
  refresh();
}
const bbtn = (label, fn, o = {}) => el('button', { class: o.primary ? 'primary' : o.danger ? 'danger' : '', title: o.title || '', disabled: !!o.disabled, onclick: () => blueAct(o.act || label, fn, o.free) }, label);

function loadScenario(setup) {
  try { localStorage.setItem('seepark-labor-backup-v2', N.serialize()); } catch { /* egal */ }
  const keep = N.state().sec?.isms; // Schutzbedarf, Check und Risiken bleiben beim Neuladen erhalten
  N.PRESETS.sicherheit();
  if (keep) st().isms = keep;
  if (setup) setup();
  U.term = []; U.alert = null; U.scan = null;
  X.ui.consoles = {}; X.ui.sel = null; X.ui.fitted = false;
  refresh();
}
function runSilent(dev, cmd) {
  const sim = new N.Sim({ showArp: false });
  N.runCommand(sim, dev, cmd);
  U.term.push({ cmd: `${dev.name}$ ${cmd}` }, ...sim.out.map(t => ({ t })));
  if (U.term.length > 400) U.term.splice(0, U.term.length - 400);
  return sim;
}
function runInLab(dev, cmd) {
  X.ui.sel = dev.id; X.ui.tab = 'console';
  location.hash = '#labor';
  setTimeout(() => { X.runOnDevice(dev, cmd); X.renderInspector(); }, 60);
}

/* ======================= Kopf und Reiter ======================= */
const TABS = [['lage', 'Lagebild'], ['red', 'Red Team'], ['siem', 'SIEM'], ['ids', 'IDS/IPS'], ['endpunkte', 'Endpunkte & Konten'], ['netz', 'Netz & Domäne'], ['scan', 'Schwachstellen'], ['uebungen', 'Übungen'], ['rvb', 'Red gegen Blue'], ['bericht', 'Vorfallbericht'], ['isms', 'ISMS & Grundschutz'], ['wissen', 'Wissen']];
function renderSec() {
  const root = $('#sec-root'); if (!root || $('#page-sicherheit').hidden) return;
  root.innerHTML = '';
  root.append(el('h1', {}, 'IT-Sicherheit: Red Team und Blue Team'));
  if (!active()) {
    root.append(el('p', { class: 'lead' }, 'Angriffe nachstellen, erkennen und abwehren – mit IDS/IPS, SIEM, EDR und Härtung. Alles läuft nur im Simulator: Es entsteht kein echter Angriffscode, und es verlässt nichts den Browser.'),
      card('Sicherheits-Szenario starten',
        p('Das Szenario baut auf der Vorlage „Klinik mit Firewall und DMZ“ auf und ergänzt:'),
        el('ul', { class: 'small' }, el('li', {}, el('b', {}, 'ANGREIFER'), ' im Internet (203.0.113.66) und ', el('b', {}, 'GAST-LAPTOP'), ' an einer offenen Netzwerkdose in Haus B'), el('li', {}, el('b', {}, 'SIEM01'), ' (192.168.10.30) – sammelt Protokolle, korreliert und alarmiert'), el('li', {}, 'IDS/IPS (angelehnt an Suricata) als Paket auf der Firewall FW-01'), el('li', {}, 'Mitarbeitende sind angemeldet, zwei Konten haben schwache Kennwörter, eine nächtliche Datensicherung existiert')),
        el('button', { class: 'primary', onclick: () => loadScenario() }, 'Sicherheits-Szenario laden'),
        p('Dein aktuelles Netz wird vorher als Sicherung gespeichert („Mein Netz zurück“ in den Lernpfaden).', 'small muted')));
    U.tab = 'wissen'; root.append(wissen());
    return;
  }
  const s = st(), h = SEC.hardening();
  const openAlerts = s.alerts.filter(a => a.status === 'neu' || a.status === 'in Bearbeitung').length;
  const inf = N.state().devices.filter(d => d.sec?.infected && SEC.isClinic(d)).length;
  const rv = s.rvb;
  root.append(el('div', { class: 'sec-status' },
    el('span', { class: 'chip-k' }, '🕗 ', hms(s.clock)),
    el('span', { class: 'chip-k' + (openAlerts ? ' warn' : '') }, '🔔 ', `${openAlerts} offene Alarme`),
    el('span', { class: 'chip-k' + (inf ? ' bad' : '') }, '☣ ', `${inf} kompromittierte Geräte`),
    el('span', { class: 'chip-k' }, '🛡 Härtungsgrad ', el('b', {}, h.score + ' %')),
    rv?.active ? el('span', { class: 'chip-k rvb' }, `Red gegen Blue · Runde ${rv.round}/${rv.max} · ${rv.phase === 'red' ? 'Red ist dran' : `Blue ist dran (${rv.ap} AP)`} · ${rv.red}:${rv.blue}`) : null,
    el('span', { style: 'flex:1' }),
    el('button', { onclick: () => { location.hash = '#labor'; } }, 'Im Labor ansehen'),
    el('button', { onclick: () => { if (confirm('Szenario neu laden? Alle Änderungen gehen verloren.')) loadScenario(); } }, 'Szenario neu laden')));
  if (U.ex) root.append(exBox());
  const tabs = el('div', { class: 'tabs sec-tabs' }, TABS.map(([k, t]) => el('button', { class: U.tab === k ? 'active' : '', onclick: () => { U.tab = k; try { localStorage.setItem(KEY_TAB, k); } catch { /* egal */ } renderSec(); } }, t)));
  root.append(tabs);
  const body = el('div', { class: 'sec-body' });
  root.append(body);
  const f = { lage, red, siem, ids, endpunkte, netz, scan, uebungen, rvb, bericht, isms, wissen }[U.tab] || lage;
  body.append(f());
}

/* ======================= Lagebild ======================= */
const CHAIN = [
  ['Aufklärung', 'Scans, Informationen sammeln', l => l.hosts.length || Object.keys(l.ports).length],
  ['Zugang', 'Phishing, Kennwörter, Webangriff', l => l.creds.length || l.sessions.length || l.data.some(x => x.startsWith('Datenbank'))],
  ['Ausführung & Persistenz', 'Schadsoftware läuft', l => l.sessions.length],
  ['Command & Control', 'Fernsteuerung von außen', l => l.sessions.some(s => !byName(s)?.sec?.isolated)],
  ['Rechteausweitung & Ausbreitung', 'Admin-Daten, weitere Rechner', l => l.admin],
  ['Ziele', 'Verschlüsseln, Daten stehlen, Störung', l => l.encrypted || l.data.length || N.state().devices.some(d => d.sec?.dos)],
];
function lage() {
  const s = st(), l = s.loot;
  const chain = el('div', { class: 'killchain' }, CHAIN.map(([t, d, f], i) => el('div', { class: 'kc' + (f(l) ? ' hit' : '') }, el('b', {}, `${i + 1}. ${t}`), el('span', {}, d))));
  const last = s.alerts.slice(-8).reverse();
  return el('div', { class: 'sec-grid' },
    card('Cyber Kill Chain (Sicht der Lehrkraft)', p('Rot markiert: Diese Phase hat der Angreifer schon erreicht. Das Blue Team sieht das nicht direkt – nur über Alarme, Protokolle und Spuren.'), chain),
    card('Neueste Alarme im SIEM', last.length ? el('ul', { class: 'alist' }, last.map(a => el('li', {}, sev(a.sev), ' ', el('span', { class: 'muted' }, hms(a.t)), ' ', a.name, el('span', { class: 'muted' }, ` · ${a.key} · ${a.status}`)))) : p(SEC.siemDev() ? 'Noch keine Alarme. Sind die Log-Quellen angebunden und das IDS eingeschaltet?' : 'Kein SIEM vorhanden.', 'small muted'),
      el('button', { onclick: () => { U.tab = 'siem'; U.siemTab = 'alarme'; renderSec(); } }, 'Zum SIEM')),
    card('So geht’s los',
      el('ol', { class: 'small' },
        el('li', {}, el('b', {}, 'Red Team: '), 'Im Reiter „Red Team“ Angriffe auswählen und ausführen – oder im Labor die Konsole von ANGREIFER/GAST-LAPTOP öffnen (help).'),
        el('li', {}, el('b', {}, 'Blue Team: '), 'Im SIEM Alarme sichten, im IDS Signaturen schärfen, Endpunkte isolieren, Netz und Domäne härten.'),
        el('li', {}, el('b', {}, 'Schwachstellenscan: '), 'zeigt, was noch offen ist, und berechnet den Härtungsgrad.'),
        el('li', {}, el('b', {}, 'Übungen: '), 'neun Blue-Team-Szenarien (Stufe 1–5) mit automatischer Prüfung, dazu zwei Red-Team-Aufträge.'),
        el('li', {}, el('b', {}, 'Vorfallbericht: '), 'am Ende dokumentieren – inklusive DSGVO-Meldepflicht.'))),
    card('Beute des Angreifers (Trainer-Sicht)', lootView()));
}
function lootView() {
  const l = st().loot;
  return el('ul', { class: 'small loot' },
    el('li', {}, el('b', {}, 'Gefundene Geräte: '), l.hosts.join(', ') || '–'),
    el('li', {}, el('b', {}, 'Offene Ports: '), Object.entries(l.ports).map(([k, v]) => `${k}: ${v.join(', ') || '–'}`).join(' · ') || '–'),
    el('li', {}, el('b', {}, 'Zugangsdaten: '), l.creds.map(c => `${c.user}${c.admin ? ' (ADMIN)' : ''}`).join(', ') || '–'),
    el('li', {}, el('b', {}, 'Sitzungen: '), l.sessions.join(', ') || '–'),
    el('li', {}, el('b', {}, 'Daten: '), l.data.join('; ') || '–'),
    el('li', {}, el('b', {}, 'Verschlüsselte Dateien: '), String(l.encrypted)));
}

/* ======================= Red Team ======================= */
const ATTACKS = [
  { ph: 'Aufklärung', tech: 'T1046', name: 'Portscan', src: 'ANGREIFER', f: [['ziel', '203.0.113.2']], cmd: v => `nmap ${v.ziel}`, d: 'Welche Dienste sind von außen erreichbar? Ein SYN-Scan klopft an typische Ports.', def: 'Firewall: nur nötige Ports freigeben · IDS-Signatur 2000001 · SIEM-Regel „Viele Firewall-Sperren“' },
  { ph: 'Aufklärung', tech: 'T1018', name: 'Ping-Sweep', src: 'GAST-LAPTOP', f: [['netz', '192.168.20.0/24']], cmd: v => `nmap -sn ${v.netz}`, d: 'Welche Geräte gibt es im Netz? Funktioniert vor allem von innen.', def: 'Gastnetz vom Klinik-Netz trennen · Port Security · IDS auf internen Schnittstellen' },
  { ph: 'Zugang', tech: 'T1110.003', name: 'Password Spraying', src: 'GAST-LAPTOP', f: [['dc', 'DC01'], ['kennwort', 'Sommer2026!']], cmd: v => `spray ${v.dc} ${v.kennwort}`, d: 'Ein häufiges Kennwort bei allen Konten ausprobieren – unter der Sperrschwelle.', def: 'Starke Kennwörter · Kontosperrung · MFA · Gastnetz trennen · SIEM-Regel „Brute Force“' },
  { ph: 'Zugang', tech: 'T1566.002', name: 'Phishing mit Makro', src: 'ANGREIFER', f: [['benutzer', 'm.becker'], ['variante', 'bekannt', [['bekannt', 'bekannte Schadsoftware'], ['neu', 'neue Variante (--neu)']]]], cmd: v => `phish ${v.benutzer}${v.variante === 'neu' ? ' --neu' : ''}`, d: 'Mail mit „Rechnung.docm“. Öffnet das Opfer die Datei, startet ein Makro den Trojaner.', def: 'Schulung · GPO „Makros blockieren“ · Virenschutz · EDR · Egress-Filter gegen C2' },
  { ph: 'Zugang', tech: 'T1190', name: 'SQL-Injection', src: 'ANGREIFER', f: [['url', 'http://203.0.113.2/login.php']], cmd: v => `sqlmap ${v.url}`, d: 'SQL-Befehle in ein Eingabefeld der Webseite schreiben, um die Datenbank auszulesen.', def: 'Webanwendung patchen (vorbereitete Abfragen) · IPS-Drop-Regel 2000004 · DMZ' },
  { ph: 'Im LAN', tech: 'T1557.002', name: 'ARP-Spoofing (MITM)', src: 'GAST-LAPTOP', f: [['opfer', 'CL-ST2-01'], ['gateway', '192.168.20.1']], cmd: v => `arpspoof ${v.opfer} ${v.gateway}`, d: 'Sich per gefälschtem ARP zwischen Opfer und Gateway schalten.', def: 'Dynamic ARP Inspection am Switch · Verschlüsselung (HTTPS) · Port Security' },
  { ph: 'Im LAN', tech: 'T1557.003', name: 'Fremder DHCP-Server', src: 'GAST-LAPTOP', f: [], cmd: () => 'dhcp-rogue', d: 'Eigener DHCP-Server verteilt sich selbst als Gateway und DNS.', def: 'DHCP Snooping am Switch · Port Security' },
  { ph: 'Nach dem Einbruch', tech: 'T1003.001', name: 'Anmeldedaten abgreifen', src: 'ANGREIFER', f: [['host', 'CL-ST1-01']], cmd: v => `session ${v.host} dump`, d: 'Über eine Sitzung Anmeldedaten aus dem Speicher (LSASS) lesen.', def: 'Admin-Tiering · EDR (Blockiermodus) · Credential Guard · Isolieren' },
  { ph: 'Nach dem Einbruch', tech: 'T1021.002', name: 'Lateral Movement (PsExec)', src: 'ANGREIFER', f: [['host', 'CL-IT-01'], ['ziel', 'DC01']], cmd: v => `session ${v.host} psexec ${v.ziel}`, d: 'Mit gestohlenen Admin-Daten auf einen Server springen.', def: 'Admin-Tiering · Kennwort-Reset · EDR · SIEM-Regel „Admin-Anmeldung über Netz“' },
  { ph: 'Ziele', tech: 'T1486', name: 'Ransomware', src: 'ANGREIFER', f: [['host', 'CL-ST1-01']], cmd: v => `session ${v.host} ransom`, d: 'Dateien auf dem Dateiserver verschlüsseln, auf die das Konto Schreibrechte hat.', def: 'Knappe NTFS-Rechte · EDR · Isolieren · Backup (3-2-1, offline)' },
  { ph: 'Ziele', tech: 'T1048.003', name: 'Datenabfluss über DNS', src: 'ANGREIFER', f: [['host', 'CL-ST1-01']], cmd: v => `session ${v.host} exfil`, d: 'Daten in langen DNS-Anfragen nach außen schmuggeln.', def: 'DNS nur über den DC · IDS-Signatur 2000007 · Egress-Filter' },
  { ph: 'Ziele', tech: 'T1498', name: 'SYN-Flood (DoS)', src: 'ANGREIFER', f: [['ziel', '203.0.113.2'], ['port', '80']], cmd: v => `synflood ${v.ziel} ${v.port}`, d: 'Die öffentliche Webseite mit SYN-Paketen überlasten.', def: 'IPS-Drop-Regel 2000005 · Rate-Limits · DDoS-Schutz beim Provider' },
];
function red() {
  const atts = SEC.attackers();
  if (!U.att || !atts.some(a => a.name === U.att)) U.att = atts[0]?.name;
  const vals = {};
  const cards = el('div', { class: 'atk-list' });
  let ph = null;
  ATTACKS.forEach((a, i) => {
    if (a.ph !== ph) { ph = a.ph; cards.append(el('h4', { class: 'atk-ph' }, ph)); }
    const v = vals[i] = {};
    const inputs = a.f.map(([k, def, opts]) => { v[k] = def; return el('label', { class: 'atk-f' }, el('span', {}, k), opts ? sel(opts, def, x => { v[k] = x; }) : el('input', { value: def, oninput: e => { v[k] = e.target.value.trim(); } })); });
    const srcSel = sel(atts.map(d => [d.name, d.name]), byName(a.src) ? a.src : U.att, x => { v.__src = x; });
    v.__src = byName(a.src) ? a.src : U.att;
    cards.append(el('article', { class: 'atk' },
      el('div', { class: 'atk-h' }, el('b', {}, a.name), el('span', { class: 'tag' }, a.tech)),
      el('p', { class: 'small', style: 'margin:2px 0 6px' }, a.d),
      el('div', { class: 'atk-fs' }, el('label', { class: 'atk-f' }, el('span', {}, 'von'), srcSel), ...inputs),
      el('div', { class: 'atk-acts' },
        el('button', { class: 'primary', onclick: () => { const d = byName(v.__src); if (d) { runSilent(d, a.cmd(v)); refresh(); } } }, 'Ausführen'),
        el('button', { title: 'Im Netzwerk-Labor mit sichtbaren Paketen ausführen', onclick: () => { const d = byName(v.__src); if (d) runInLab(d, a.cmd(v)); } }, '▶ Im Labor'),
        el('details', { class: 'atk-def' }, el('summary', {}, 'Abwehr'), el('p', { class: 'small' }, a.def)))));
  });
  const term = el('pre', { class: 'term' }, U.term.length ? U.term.map(x => x.cmd ? el('span', { class: 'term-cmd' }, x.cmd + '\n') : x.t + '\n') : 'Noch keine Befehle. Wähle links einen Angriff oder tippe unten einen Befehl (help).');
  setTimeout(() => { term.scrollTop = term.scrollHeight; }, 0);
  const inp = el('input', { class: 'term-in', placeholder: 'Befehl, z. B. help · nmap 203.0.113.2 · loot', onkeydown: e => { if (e.key === 'Enter' && e.target.value.trim()) { const d = byName(U.att); runSilent(d, e.target.value.trim()); refresh(); setTimeout(() => $('.term-in')?.focus(), 0); } } });
  const objs = SEC.OBJECTIVES.map(o => el('li', { class: o.ok() ? 'done' : '' }, el('span', { class: 'dot ' + (o.ok() ? 'ok' : '') }), ` ${o.title} `, el('span', { class: 'muted' }, `(${o.pts} P.)`)));
  const pts = SEC.OBJECTIVES.filter(o => o.ok()).reduce((m, o) => m + o.pts, 0), tot = SEC.OBJECTIVES.reduce((m, o) => m + o.pts, 0);
  const noisy = st().alerts.filter(a => a.real).length;
  return el('div', { class: 'red-wrap' },
    el('div', { class: 'red-left' }, p('Alle Angriffe laufen nur im Simulator. „Ausführen“ zeigt das Ergebnis rechts, „▶ Im Labor“ zeigt jedes Paket im Netzwerk-Labor. Rote Pakete = Angriff.', 'small muted'), cards),
    el('div', { class: 'red-right' },
      card('Konsole', el('div', { class: 'row', style: 'gap:8px;align-items:center;margin-bottom:6px' }, el('span', { class: 'small' }, 'Gerät'), sel(atts.map(d => [d.name, `${d.name} (${ipOf(d) || 'keine IP'})`]), U.att, x => { U.att = x; renderSec(); }), el('button', { onclick: () => { U.term = []; renderSec(); } }, 'Leeren')), term, inp),
      card(`Ziele des Red Teams · ${pts}/${tot} Punkte`, el('ul', { class: 'objs' }, objs), p(`Spuren: ${noisy} Alarm${noisy === 1 ? '' : 'e'} im SIEM ausgelöst. Gute Angreifer bleiben leise.`, 'small muted')),
      card('Beute', lootView())));
}

/* ======================= SIEM ======================= */
function siem() {
  const sd = SEC.siemDev();
  if (!sd) {
    const servers = N.state().devices.filter(d => d.type === 'server' && SEC.isClinic(d));
    let pick = servers[0]?.name;
    return card('Kein SIEM vorhanden', p('Ein SIEM (Security Information and Event Management) sammelt die Protokolle aller Geräte an einer Stelle, wertet sie aus und schlägt Alarm. Installiere die Rolle auf einem Server (angelehnt an Wazuh/Splunk).'),
      el('div', { class: 'row', style: 'gap:8px' }, sel(servers.map(d => [d.name, d.name]), pick, x => { pick = x; }), bbtn('SIEM-Rolle installieren', () => { const d = byName(pick); d.siem = true; SEC.hostSec(d).agent = true; }, { primary: true })));
  }
  const sub = [['alarme', 'Alarme'], ['suche', 'Ereignissuche'], ['dash', 'Dashboard'], ['regeln', 'Korrelationsregeln'], ['quellen', 'Log-Quellen']];
  return el('div', {}, el('div', { class: 'subtabs' }, el('span', { class: 'muted small' }, `SIEM auf ${sd.name}:`), sub.map(([k, t]) => el('button', { class: U.siemTab === k ? 'active' : '', onclick: () => { U.siemTab = k; renderSec(); } }, t))),
    ({ alarme: siemAlerts, suche: siemSearch, dash: siemDash, regeln: siemRules, quellen: siemSources }[U.siemTab] || siemAlerts)());
}
const STATUS = ['neu', 'in Bearbeitung', 'bestätigt', 'Fehlalarm', 'geschlossen'];
function classify(a, v) {
  const rv = st().rvb;
  a.status = v;
  if (rv?.active && !a.scored && (v === 'bestätigt' || v === 'Fehlalarm')) {
    a.scored = true;
    const right = (v === 'bestätigt' && a.real) || (v === 'Fehlalarm' && !a.real);
    const pts = right ? (v === 'bestätigt' ? 2 : 1) : -1;
    rv.blue += pts; rv.history.push({ round: rv.round, who: 'Blue', what: `Alarm „${a.name}“ als ${v} eingestuft`, result: (pts > 0 ? '+' : '') + pts });
  }
}
function siemAlerts() {
  const s = st(), list = s.alerts.slice().reverse();
  const rows = list.map(a => el('tr', { class: (U.alert === a.n ? 'sel ' : '') + (a.status === 'neu' ? 'new' : ''), onclick: e => { if (e.target.tagName === 'SELECT') return; U.alert = U.alert === a.n ? null : a.n; renderSec(); } },
    el('td', {}, hms(a.t)), el('td', {}, sev(a.sev)), el('td', {}, a.name), el('td', {}, a.key), el('td', {}, String(a.count)), el('td', {}, a.tech ? el('span', { class: 'tag' }, a.tech) : '–'),
    el('td', {}, sel(STATUS.map(x => [x, x]), a.status, v => { classify(a, v); refresh(); }))));
  const det = U.alert && s.alerts.find(a => a.n === U.alert);
  return el('div', {},
    p('Triage wie im SOC: Jeden Alarm ansehen → zugehörige Ereignisse prüfen → einstufen: bestätigt (echter Angriff), Fehlalarm (harmlos) oder geschlossen. Im Modus „Red gegen Blue“ gibt richtiges Einstufen Punkte.', 'small muted'),
    tbl(['Zeit', 'Schwere', 'Alarm', 'Quelle/Schlüssel', 'Anzahl', 'ATT&CK', 'Status'], rows, { empty: 'Keine Alarme. Tipp: IDS einschalten, Firewall-Syslog und Agents aktivieren.' }),
    det ? card(`Details: ${det.name}`, el('p', { class: 'small' }, SEC.st().rules.find(r => r.id === det.rule)?.desc || ''),
      evTable(s.events.filter(e => det.evs.includes(e.n))),
      el('label', { class: 'fld' }, el('span', {}, 'Notiz für den Vorfallbericht'), el('textarea', { rows: 2, oninput: e => { det.note = e.target.value; X.changed(false); } }, det.note || ''))) : null);
}
function evTable(evs, o = {}) {
  return tbl(['Zeit', 'Gerät', 'ID', 'Meldung', 'Quelle', 'Benutzer'], evs.slice(-(o.max || 300)).reverse().map(e => el('tr', { class: 'lv-' + e.lvl }, el('td', {}, hms(e.t)), el('td', {}, e.dev), el('td', {}, el('code', {}, String(e.eid))), el('td', {}, e.msg), el('td', {}, e.src || ''), el('td', {}, e.user || ''))), { empty: 'Keine Ereignisse.', cls: 'evt' });
}
const QUICK_Q = [['Fehlanmeldungen', 'eid:4771 eid:4625'], ['Konto gesperrt', 'eid:4740'], ['IDS', 'eid:IDS'], ['Firewall', 'eid:FW'], ['Prozesse', 'eid:4688'], ['Dateizugriffe', 'eid:4663'], ['Virenschutz/EDR', 'eid:1116 eid:EDR'], ['Kritisch', 'lvl:crit']];
function matchQ(e, q) {
  const parts = q.trim().split(/\s+/).filter(Boolean); if (!parts.length) return true;
  const byKey = {}; const free = [];
  parts.forEach(x => { const m = x.match(/^(eid|user|src|dev|lvl|sid):(.+)$/i); if (m) (byKey[m[1].toLowerCase()] = byKey[m[1].toLowerCase()] || []).push(m[2].toLowerCase()); else free.push(x.toLowerCase()); });
  for (const [k, vs] of Object.entries(byKey)) if (!vs.some(v => String(e[k] ?? '').toLowerCase() === v || (k !== 'eid' && String(e[k] ?? '').toLowerCase().includes(v)))) return false;
  return free.every(w => `${e.msg} ${e.dev} ${e.src || ''} ${e.user || ''}`.toLowerCase().includes(w));
}
function siemSearch() {
  const evs = st().events.filter(e => e.fwd && matchQ(e, U.q));
  const inp = el('input', { class: 'q', value: U.q, placeholder: 'z. B. eid:4771 src:192.168.20.102  oder  k.wagner', onkeydown: e => { if (e.key === 'Enter') { U.q = e.target.value; renderSec(); } } });
  return el('div', {},
    el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-bottom:8px' }, inp, el('button', { class: 'primary', onclick: () => { U.q = inp.value; renderSec(); } }, 'Suchen'), QUICK_Q.map(([t, q]) => el('button', { class: 'small', onclick: () => { U.q = q; renderSec(); } }, t))),
    p(`${evs.length} Ereignisse. Felder: eid, user, src, dev, lvl, sid – mehrere Werte desselben Felds bedeuten „oder“. Nur Ereignisse von angebundenen Quellen sind hier sichtbar.`, 'small muted'),
    evTable(evs));
}
function siemDash() {
  const s = st(), evs = s.events.filter(e => e.fwd);
  const t1 = s.clock, t0 = Math.max(0, t1 - 120), B = 12, w = (t1 - t0) / B || 1;
  const buckets = Array.from({ length: B }, (_, i) => evs.filter(e => e.t >= t0 + i * w && e.t < t0 + (i + 1) * w + (i === B - 1 ? 1 : 0)));
  const max = Math.max(1, ...buckets.map(b => b.length));
  const top = (k, n = 6) => Object.entries(evs.reduce((m, e) => { if (e[k]) m[e[k]] = (m[e[k]] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, n);
  const bars = (list) => { const mx = Math.max(1, ...list.map(x => x[1])); return el('div', { class: 'hbars' }, list.map(([k, v]) => el('div', { class: 'hbar' }, el('span', { class: 'hl' }, k), el('span', { class: 'hb' }, el('i', { style: `width:${(v / mx * 100).toFixed(0)}%` })), el('span', { class: 'hv' }, String(v))))); };
  const open = s.alerts.filter(a => a.status === 'neu' || a.status === 'in Bearbeitung');
  return el('div', { class: 'sec-grid' },
    el('div', { class: 'kpis' }, [['Ereignisse', evs.length], ['Alarme gesamt', s.alerts.length], ['offen', open.length], ['kritisch offen', open.filter(a => a.sev === 'kritisch').length]].map(([t, v]) => el('div', { class: 'kpi' }, el('b', {}, String(v)), el('span', {}, t)))),
    card('Ereignisse der letzten 2 Stunden', el('div', { class: 'vbars' }, buckets.map((b, i) => el('div', { class: 'vb', title: `${hms(Math.round(t0 + i * w))}: ${b.length}` }, el('i', { style: `height:${(b.length / max * 100).toFixed(0)}%`, class: b.some(e => e.lvl === 'crit') ? 'crit' : b.some(e => e.lvl === 'warn') ? 'warn' : '' })))), el('div', { class: 'vb-ax small muted' }, el('span', {}, hms(t0)), el('span', {}, hms(t1)))),
    card('Häufigste Quellen (IP)', bars(top('src'))),
    card('Häufigste Ereignis-IDs', bars(top('eid'))),
    card('Ereignis-IDs kurz erklärt', el('ul', { class: 'small' }, [['4624', 'Anmeldung erfolgreich'], ['4625', 'Anmeldung fehlgeschlagen'], ['4771', 'Kerberos-Vorauthentifizierung fehlgeschlagen'], ['4768', 'Kerberos-Ticket (TGT) ausgestellt'], ['4740', 'Konto gesperrt'], ['4688', 'Neuer Prozess'], ['4663', 'Zugriff auf Datei'], ['7045', 'Neuer Dienst installiert'], ['1116/1117', 'Defender: erkannt / Aktion'], ['IDS, FW, EDR, DAI, WEB', 'Meldungen von IDS, Firewall, EDR, Switch, Webserver']].map(([a, b]) => el('li', {}, el('code', {}, a), ' ', b)))));
}
function siemRules() {
  const rows = st().rules.map(r => el('tr', {},
    el('td', {}, sw('', r.on, v => blueAct(`Regel „${r.name}“ ${v ? 'an' : 'aus'}`, () => { r.on = v; }), { small: true })),
    el('td', {}, el('b', {}, r.name), el('div', { class: 'small muted' }, r.desc)),
    el('td', {}, el('code', {}, r.eids.join(', '))),
    el('td', {}, el('input', { type: 'number', min: 1, value: r.count, style: 'width:60px', onchange: e => blueAct(`Schwelle „${r.name}“ = ${e.target.value}`, () => { r.count = Math.max(1, +e.target.value || 1); }) })),
    el('td', {}, el('input', { type: 'number', min: 1, value: r.window, style: 'width:60px', onchange: e => blueAct(`Zeitfenster „${r.name}“`, () => { r.window = Math.max(1, +e.target.value || 1); }) }), ' min'),
    el('td', {}, r.key), el('td', {}, r.sev === 'auto' ? 'wie Signatur' : sev(r.sev))));
  return el('div', {}, p('Eine Korrelationsregel fasst Ereignisse zusammen: „Wenn mindestens N passende Ereignisse mit gleichem Schlüssel innerhalb von X Minuten → Alarm.“ Zu niedrige Schwellen erzeugen Fehlalarme, zu hohe übersehen Angriffe.', 'small muted'),
    tbl(['An', 'Regel', 'Ereignis-IDs', 'Schwelle', 'Zeitfenster', 'Schlüssel', 'Schwere'], rows));
}
function siemSources() {
  const devs = N.state().devices.filter(d => SEC.isClinic(d) && (d.type === 'pc' || d.type === 'server' || d.type === 'firewall' || d.type === 'switch'));
  const rows = devs.map(d => {
    let ctl, how;
    if (d.type === 'firewall') { ctl = sw('Syslog', d.fw.syslog, v => blueAct(`Syslog ${d.name} ${v ? 'an' : 'aus'}`, () => { d.fw.syslog = v; })); how = 'Syslog (Firewall-Sperren, IDS-Alarme)'; }
    else if (d.type === 'switch') { ctl = el('span', { class: 'small muted' }, 'immer'); how = 'Meldungen von DHCP Snooping / DAI'; }
    else { const h = SEC.hostSec(d); ctl = sw('Agent', h.agent, v => blueAct(`Agent ${d.name} ${v ? 'an' : 'aus'}`, () => { h.agent = v; })); how = d.services?.adds?.promoted ? 'Windows-Sicherheitsprotokoll (Anmeldungen, Sperrungen)' : d.services?.web?.on ? 'Webserver- und Windows-Protokolle' : 'Windows-Ereignisse, Prozesse, Virenschutz, EDR'; }
    const n = st().events.filter(e => e.dev === d.name && e.fwd).length;
    return el('tr', {}, el('td', {}, el('b', {}, d.name)), el('td', {}, ctl), el('td', { class: 'small' }, how), el('td', {}, String(n)));
  });
  return el('div', {}, p('Ein SIEM sieht nur, was ihm geschickt wird. Ohne Agent auf den PCs bleibt z. B. ein Phishing-Makro unsichtbar. Neue Quellen wirken nur für künftige Ereignisse.', 'small muted'), tbl(['Gerät', 'Weiterleitung', 'Was kommt an', 'Ereignisse im SIEM'], rows));
}

/* ======================= IDS/IPS ======================= */
function ids() {
  const fws = SEC.firewalls(); if (!fws.length) return card('Keine Firewall', p('IDS/IPS läuft als Paket auf der Firewall. Füge im Labor eine Firewall hinzu.'));
  if (!U.fw || !byName(U.fw)) U.fw = fws[0].name;
  const fw = byName(U.fw), I = SEC.idsOf(fw);
  const ifs = fw.ifaces.map((f, i) => f.ip ? sw(N.fwIfName(fw, i), I.ifaces[i], v => blueAct(`IDS überwacht ${N.fwIfName(fw, i)}: ${v ? 'ja' : 'nein'}`, () => { I.ifaces[i] = v; }), { small: true }) : null);
  const rows = I.rules.map((r, i) => {
    const pr = SEC.parseRule(r.text);
    const editing = U.editRule === i;
    return el('tr', { class: r.on ? '' : 'off' },
      el('td', {}, sw('', r.on, v => blueAct(`Signatur ${pr.sid || ''} ${v ? 'an' : 'aus'}`, () => { r.on = v; }), { small: true })),
      el('td', {}, pr.err ? el('span', { class: 'sev crit' }, 'Fehler') : sel([['alert', 'alert (melden)'], ['drop', 'drop (verwerfen)'], ['pass', 'pass (ignorieren)']], pr.action, v => blueAct(`Signatur ${pr.sid} → ${v}`, () => { r.text = r.text.replace(/^\s*(alert|drop|pass)/i, v); }))),
      el('td', {}, String(pr.sid || '–')),
      el('td', {}, editing ? el('textarea', { rows: 3, class: 'code', style: 'width:100%', onchange: e => { const t = e.target.value.trim(); const q = SEC.parseRule(t); if (q.err) { toast(q.err, true); return; } blueAct(`Signatur ${q.sid} bearbeitet`, () => { r.text = t; U.editRule = null; }); } }, r.text) : el('div', {}, el('b', {}, pr.msg || r.text), el('div', {}, el('code', { class: 'small' }, r.text)))),
      el('td', {}, el('button', { class: 'small', onclick: () => { U.editRule = editing ? null : i; renderSec(); } }, editing ? 'Fertig' : 'Bearbeiten'), r.custom ? el('button', { class: 'small danger', onclick: () => blueAct('Signatur gelöscht', () => { I.rules.splice(i, 1); }) }, '✕') : null));
  });
  const ta = el('textarea', { rows: 2, class: 'code', placeholder: 'alert tcp $EXTERNAL_NET any -> $HOME_NET 3389 (msg:"RDP aus dem Internet"; sid:1000001;)', style: 'width:100%' });
  const recent = st().events.filter(e => e.eid === 'IDS' && e.dev === fw.name);
  return el('div', { class: 'sec-grid' },
    card(`IDS/IPS auf ${fw.name} (angelehnt an Suricata)`,
      el('div', { class: 'row', style: 'gap:16px;flex-wrap:wrap;align-items:center' },
        sw('IDS/IPS eingeschaltet', I.on, v => blueAct(`IDS ${v ? 'an' : 'aus'}`, () => { I.on = v; })),
        el('label', { class: 'small' }, 'Modus ', sel([['ids', 'IDS – nur melden'], ['ips', 'IPS – „drop“-Regeln verwerfen']], I.mode, v => blueAct(`Modus ${v.toUpperCase()}`, () => { I.mode = v; }))),
        sw('Syslog an SIEM', fw.fw.syslog, v => blueAct(`Syslog ${v ? 'an' : 'aus'}`, () => { fw.fw.syslog = v; }))),
      el('div', { class: 'row', style: 'gap:12px;flex-wrap:wrap;margin-top:8px;align-items:center' }, el('span', { class: 'small' }, 'Überwachte Schnittstellen:'), ifs),
      p('Ein IDS erkennt Angriffe an Mustern (Signaturen) im Verkehr, der durch die Firewall läuft. Verkehr innerhalb eines Netzes (z. B. PC → DC im LAN) sieht es nicht – dafür braucht es Agents, EDR und Switch-Funktionen. IDS meldet nur, IPS kann verwerfen.', 'small muted')),
    card('Letzte Meldungen dieses IDS', evTable(recent, { max: 50 })),
    el('section', { class: 'card sec-card span2' }, el('h3', {}, 'Signaturen'), tbl(['An', 'Aktion', 'sid', 'Regel', ''], rows),
      el('h4', {}, 'Eigene Regel hinzufügen'), ta,
      el('div', { class: 'row', style: 'gap:8px;margin-top:6px' }, el('button', { class: 'primary', onclick: () => { const t = ta.value.trim(); const q = SEC.parseRule(t); if (q.err) { toast(q.err, true); return; } if (I.rules.some(r => SEC.parseRule(r.text).sid === q.sid)) { toast(`sid:${q.sid} gibt es schon.`, true); return; } blueAct(`Signatur ${q.sid} hinzugefügt`, () => { I.rules.push({ text: t, on: true, custom: true }); }); } }, 'Hinzufügen'),
        el('button', { onclick: () => { ta.value = 'pass ip 192.168.10.30 any -> any any (msg:"Schwachstellenscanner SIEM01 nicht melden"; sid:1000010;)'; } }, 'Beispiel: Scanner ausnehmen'),
        el('button', { onclick: () => { ta.value = 'drop tcp $EXTERNAL_NET any -> $HOME_NET 445 (msg:"SMB aus dem Internet verwerfen"; sid:1000011;)'; } }, 'Beispiel: Drop-Regel')),
      el('details', { class: 'small', style: 'margin-top:8px' }, el('summary', {}, 'Aufbau einer Regel'),
        el('pre', { class: 'code' }, 'aktion protokoll quelle port -> ziel port (optionen;)\n\naktion:    alert (melden) · drop (verwerfen, nur im IPS-Modus) · pass (ausnehmen)\nprotokoll: ip · tcp · udp · icmp\nadressen:  any · $HOME_NET (intern) · $EXTERNAL_NET (Internet) · 192.168.10.30 · 192.168.20.0/24 · !$HOME_NET\nports:     any · 80 · 80,443 · 1:1024\noptionen:  msg:"Text"; content:"Muster"; threshold:count 5; priority:1; sid:1000001;\n\nDie Regeln werden von oben nach unten geprüft. „pass“ beendet die Prüfung.'))));
}

/* ======================= Endpunkte & Konten ======================= */
function hostState(d) {
  const h = SEC.hostSec(d), out = [];
  if (h.infected) out.push(el('span', { class: 'sev crit' }, '☣ kompromittiert'));
  if (h.isolated) out.push(el('span', { class: 'sev mid' }, 'isoliert'));
  if (SEC.isMitm(d)) out.push(el('span', { class: 'sev crit' }, 'ARP vergiftet'));
  if (d.dhcp && SEC.attackers().some(a => ipOf(a) === d.dns)) out.push(el('span', { class: 'sev crit' }, 'fremder DHCP'));
  if (h.dos) out.push(el('span', { class: 'sev high' }, 'überlastet'));
  return out.length ? out : el('span', { class: 'sev ok' }, 'unauffällig');
}
function endpunkte() {
  const hosts = N.state().devices.filter(d => (d.type === 'pc' || d.type === 'server') && SEC.isClinic(d));
  const rows = hosts.map(d => {
    const h = SEC.hostSec(d);
    return el('tr', { class: U.evDev === d.name ? 'sel' : '' },
      el('td', {}, el('b', {}, d.name), el('div', { class: 'small muted' }, ipOf(d) || '–', d.loggedIn ? ` · ${d.loggedIn}` : '')),
      el('td', {}, hostState(d)),
      el('td', {}, sw('', h.av, v => blueAct(`Virenschutz ${d.name} ${v ? 'an' : 'aus'}`, () => { h.av = v; }), { small: true })),
      el('td', {}, sw('', h.edr, v => blueAct(`EDR ${d.name} ${v ? 'an' : 'aus'}`, () => { h.edr = v; }), { small: true }), h.edr ? sel([['0', 'melden'], ['1', 'blockieren']], h.edrBlock ? '1' : '0', v => blueAct(`EDR ${d.name}: ${v === '1' ? 'blockieren' : 'melden'}`, () => { h.edrBlock = v === '1'; })) : null),
      el('td', {}, sw('', h.agent, v => blueAct(`Agent ${d.name} ${v ? 'an' : 'aus'}`, () => { h.agent = v; }), { small: true })),
      el('td', { class: 'acts' },
        bbtn(h.isolated ? 'Freigeben' : 'Isolieren', () => SEC.BLUE.isolate(d, !h.isolated), { danger: !h.isolated, title: 'EDR: Gerät vom Netz trennen (nur die Sicherheitskonsole bleibt verbunden)' }),
        bbtn('Bereinigen', () => { const was = SEC.BLUE.clean(d); toast(was ? `${d.name}: Schadsoftware entfernt.${h.isolated ? ' Jetzt wieder freigeben.' : ''}` : `${d.name}: nichts gefunden.`); }, { title: 'Schadsoftware entfernen bzw. neu aufsetzen' }),
        d.type === 'pc' ? bbtn('Netz zurücksetzen', () => { N.runCommand(new N.Sim({ showArp: false }), d, 'arp -d'); if (d.dhcp) N.runCommand(new N.Sim({ showArp: false }), d, 'ipconfig /renew'); }, { title: 'arp -d und ipconfig /renew' }) : null,
        el('button', { class: 'small', onclick: () => { U.evDev = U.evDev === d.name ? null : d.name; renderSec(); } }, 'Ereignisse')));
  });
  const dir = SEC.dirOf();
  const urows = dir ? dir.users.map(u => el('tr', { class: u.enabled ? '' : 'off' },
    el('td', {}, el('b', {}, u.sam), el('div', { class: 'small muted' }, u.display)),
    el('td', {}, u.locked ? el('span', { class: 'sev high' }, 'gesperrt') : u.enabled ? el('span', { class: 'sev ok' }, 'aktiv') : el('span', { class: 'sev low' }, 'deaktiviert'), u.badPw ? el('span', { class: 'small muted' }, ` ${u.badPw} Fehlversuche`) : null),
    el('td', {}, N.groupMembersOf(dir, u.sam).filter(g => !['Domänen-Benutzer'].includes(g)).join(', ') || '–'),
    el('td', { class: 'acts' }, u.locked ? bbtn('Entsperren', () => SEC.BLUE.unlock(u)) : null, bbtn('Kennwort zurücksetzen', () => { SEC.BLUE.resetPw(u); toast(`${u.sam}: neues, starkes Kennwort gesetzt. Alte (gestohlene) Anmeldedaten sind wertlos.`); }), bbtn(u.enabled ? 'Deaktivieren' : 'Aktivieren', () => SEC.BLUE.disable(u, u.enabled))))) : [];
  return el('div', {},
    card('Endpunkte (Virenschutz, EDR, SIEM-Agent)', p('Virenschutz erkennt bekannte Schadsoftware an Signaturen. EDR (Endpoint Detection and Response) achtet auf Verhalten und kann Prozesse stoppen oder das Gerät isolieren. Erst isolieren, dann bereinigen – sonst kann der Angreifer weiterarbeiten.', 'small muted'),
      tbl(['Gerät', 'Zustand', 'Virenschutz', 'EDR', 'SIEM-Agent', 'Aktionen'], rows)),
    U.evDev ? card(`Ereignisanzeige von ${U.evDev} (lokal, auch ohne SIEM)`, evTable(st().events.filter(e => e.dev === U.evDev), { max: 80 })) : null,
    card('Domänenkonten', p('Nach einem Einbruch alle möglicherweise betroffenen Kennwörter zurücksetzen – besonders Admin-Konten. Ein gesperrtes Konto erst entsperren, wenn die Ursache klar ist.', 'small muted'), tbl(['Konto', 'Status', 'Gruppen', 'Aktionen'], urows)));
}

/* ======================= Netz & Domäne ======================= */
function netz() {
  const s = st(), dc = SEC.dcDev(), dir = SEC.dirOf();
  const sws = N.state().devices.filter(d => d.type === 'switch' && SEC.isClinic(d));
  const swCards = sws.map(swd => {
    const h = SEC.hostSec(swd);
    const ports = swd.ifaces.map((f, i) => { const nb = N.neighbor(swd, i); return nb ? el('li', {}, el('code', {}, f.name), ` ${nb.dev.name}`, nb.dev.type === 'pc' || nb.dev.type === 'printer' ? bbtn('abschalten', () => { SEC.BLUE.shutPort(swd, i); toast(`${swd.name} ${f.name} abgeschaltet – ${nb.dev.name} ist vom Netz.`); }, { danger: true, title: 'shutdown – Port administrativ abschalten' }) : null) : null; }).filter(Boolean);
    return el('div', { class: 'swc' }, el('h4', {}, swd.name),
      sw('DHCP Snooping', h.dhcpSnoop, v => blueAct(`${swd.name}: DHCP Snooping ${v ? 'an' : 'aus'}`, () => { h.dhcpSnoop = v; }), { small: true }),
      sw('Dynamic ARP Inspection', h.dai, v => blueAct(`${swd.name}: DAI ${v ? 'an' : 'aus'}`, () => { h.dai = v; }), { small: true }),
      el('details', { class: 'small' }, el('summary', {}, `Ports (${ports.length} belegt)`), el('ul', { class: 'ports' }, ports)),
      h.shut.length ? p('Abgeschaltet: ' + h.shut.map(x => `${x.port} (${x.dev})`).join(', '), 'small muted') : null);
  });
  const fws = SEC.firewalls();
  const thr = SEC.lockoutThreshold(), macro = dir?.gpos.some(g => g.enabled && g.set.macroBlock?.on);
  const webs = N.state().devices.filter(d => d.type === 'server' && d.services?.web?.on && SEC.isClinic(d));
  return el('div', { class: 'sec-grid' },
    card('Switches (Layer-2-Schutz)', p('DHCP Snooping lässt DHCP-Angebote nur vom Uplink zu. Dynamic ARP Inspection prüft ARP-Antworten gegen die DHCP-Tabelle. Unbenutzte Dosen und fremde Geräte: Port abschalten.', 'small muted'), el('div', { class: 'swgrid' }, swCards)),
    card('Firewall', ...fws.map(fw => el('div', {},
      el('p', { class: 'small' }, el('b', {}, fw.name), ` · ${fw.fw.rules.filter(r => !r.disabled).length} aktive Regeln · Egress-Filter: `, fw.fw.rules.some(r => r.descr === 'Egress: alles andere sperren' && !r.disabled) ? el('b', { class: 'ok' }, 'ja') : el('b', { class: 'bad' }, 'nein')),
      el('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
        el('button', { onclick: () => { location.hash = '#labor'; setTimeout(() => X.openFirewall?.(fw), 80); } }, 'Firewall-Weboberfläche öffnen'),
        bbtn('Egress-Filter schnell einrichten', () => { const n = SEC.BLUE.quickEgress(fw); toast(n ? `Egress-Regeln für ${n} Schnittstelle(n) angelegt: nur HTTP und Ping nach außen, DNS nur vom DC.` : 'Schon eingerichtet.'); }, { title: 'Legt Regeln an: interne Netze, DNS nur vom DC, HTTP, Ping, Rest sperren' })),
      p('Egress-Filter: Was darf von innen nach außen? Ohne ihn erreichen Trojaner ihren Steuerserver (C2) und Daten fließen ab. Prüfe danach, ob alle Dienste noch laufen.', 'small muted')))),
    card('Domäne (Active Directory)',
      el('ul', { class: 'small kv' },
        el('li', {}, el('b', {}, 'Kontosperrung: '), thr ? `nach ${thr} Fehlversuchen` : el('span', { class: 'bad' }, 'aus'), ' ', thr ? null : bbtn('Schnell: Schwelle 5 (GPO)', () => SEC.BLUE.quickLockout(5), { title: 'Legt die GPO „Kontosperrung“ an und verknüpft sie mit der Domäne' })),
        el('li', {}, el('b', {}, 'Office-Makros aus dem Internet: '), macro ? el('span', { class: 'ok' }, 'blockiert') : el('span', { class: 'bad' }, 'erlaubt'), ' ', macro ? null : bbtn('Schnell: GPO anlegen', () => SEC.BLUE.quickMacro())),
        el('li', {}, sw('Mehr-Faktor-Authentifizierung (MFA)', SEC.hostSec(dc).mfa, v => blueAct(`MFA ${v ? 'an' : 'aus'}`, () => { SEC.hostSec(dc).mfa = v; }), { small: true })),
        el('li', {}, sw('Admin-Tiering: Domänen-Admins nur an Servern', SEC.hostSec(dc).tiering, v => blueAct(`Tiering ${v ? 'an' : 'aus'}`, () => { SEC.hostSec(dc).tiering = v; }), { small: true }))),
      el('button', { onclick: () => { location.hash = '#labor'; setTimeout(() => X.openServer?.(dc), 80); } }, 'Serververwaltung von DC01 öffnen (GPMC)'),
      p('Die Schnell-Knöpfe legen echte Gruppenrichtlinien an – du findest sie in der Gruppenrichtlinienverwaltung. Im Unterricht besser selbst in der GPMC einrichten.', 'small muted')),
    card('Webserver', ...webs.map(w => { const h = SEC.hostSec(w); return el('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px' }, el('b', {}, w.name), h.vulnWeb ? el('span', { class: 'sev crit' }, 'Webanwendung ungepatcht') : el('span', { class: 'sev ok' }, 'aktuell'), h.dos ? el('span', { class: 'sev high' }, 'überlastet') : null, h.vulnWeb ? bbtn('Update einspielen', () => SEC.BLUE.patchWeb(w)) : null, h.dos ? bbtn('Dienst neu starten', () => SEC.BLUE.restartWeb(w)) : null); })),
    card('Datensicherung', p('3-2-1-Regel: 3 Kopien, 2 verschiedene Medien, 1 außer Haus bzw. offline – sonst verschlüsselt die Ransomware das Backup gleich mit.', 'small muted'),
      tbl(['Zeit', 'Sicherung', ''], s.backups.slice().reverse().map(b => el('tr', {}, el('td', {}, b.t < 0 ? 'gestern' : hms(b.t)), el('td', {}, b.label), el('td', {}, bbtn('Wiederherstellen', () => { const n = SEC.BLUE.restore(b); toast(n ? `${n} Ordner aus „${b.label}“ wiederhergestellt.` : 'Nichts zu tun – die Daten entsprechen der Sicherung.'); })))), { empty: 'Keine Sicherung.' }),
      bbtn('Jetzt sichern', () => SEC.BLUE.backup(), { title: 'Achtung: Bereits verschlüsselte Dateien werden mitgesichert!' })));
}

/* ======================= Schwachstellen ======================= */
function scan() {
  const h = SEC.hardening();
  const list = U.scan || null;
  return el('div', {},
    card('Schwachstellenscan (angelehnt an OpenVAS/Greenbone)',
      p('Der Scanner prüft Konfiguration und Dienste aller Klinik-Geräte und bewertet die Funde. Er läuft auf SIEM01 und erzeugt selbst Netzverkehr – ein schlecht eingestelltes IDS meldet ihn womöglich als Angriff (Fehlalarm!).', 'small muted'),
      el('div', { class: 'gauge' }, el('i', { style: `width:${h.score}%`, class: h.score > 75 ? 'ok' : h.score > 45 ? 'mid' : 'bad' }), el('span', {}, `Härtungsgrad ${h.score} %`)),
      bbtn('Scan starten', () => { const sim = new N.Sim({ showArp: false }); U.scan = SEC.vulnScan(sim); SEC.tick(5); }, { primary: true, act: 'Schwachstellenscan' })),
    list ? card(`${list.length} Funde`, tbl(['Schwere', 'Gerät', 'Befund', 'Empfehlung', ''], list.map(f => el('tr', {}, el('td', {}, sev(f.sev)), el('td', {}, f.host), el('td', {}, f.title), el('td', { class: 'small' }, f.fix), el('td', {}, el('button', { class: 'small', onclick: () => { U.tab = f.tab; renderSec(); } }, '→')))), { empty: 'Keine Funde – sehr gut!' })) : null);
}

/* ======================= Übungen ======================= */
const q = (dev, cmd) => { const s = new N.Sim({ showArp: false }); N.runCommand(s, byName(dev), cmd); return s; };
const probe = fn => X.probe(fn);
const outcomeOf = (dev, cmd) => probe(() => { q(dev, cmd); return st().outcome?.kind === 'blocked'; });
const fwd = () => byName('FW-01');
const EXS = [
  { id: 'b1', lvl: 1, title: 'Wer klopft da?', story: 'Die Firewall-Leuchten flackern. Jemand aus dem Internet scheint die Klinik abzutasten.', attack: [['ANGREIFER', 'nmap 203.0.113.2']],
    tasks: ['Schalte das IDS auf FW-01 ein (mindestens WAN) und das Syslog an das SIEM.', 'Spiele den Angriff erneut ab.', 'Stufe den Alarm „ET SCAN Nmap SYN-Portscan“ im SIEM als „bestätigt“ ein.'],
    hint: 'IDS/IPS-Reiter: „IDS/IPS eingeschaltet“, Schnittstelle WAN, „Syslog an SIEM“. Danach „Angriff still ausführen“ und im SIEM-Reiter den Status ändern.',
    verify: () => { const I = SEC.idsOf(fwd()); const a = st().alerts.find(x => x.key === '2000001' && x.status === 'bestätigt'); return [[I.on && I.ifaces[0], 'IDS ist an und überwacht WAN'], [!!fwd().fw.syslog, 'Firewall sendet Syslog an das SIEM'], [!!a, 'Portscan-Alarm ist als „bestätigt“ eingestuft']]; } },
  { id: 'b2', lvl: 2, title: 'Geknackt an der offenen Dose', story: 'In Haus B steckt ein fremder Laptop in einer Patientenzimmer-Dose. Kurz danach melden sich Konten von einem unbekannten Gerät an.', attack: [['GAST-LAPTOP', 'spray DC01 Sommer2026!']],
    tasks: ['Finde im SIEM, von welcher IP die Anmeldeversuche kommen und welches Konto geknackt wurde (Ereignis 4768 von unbekanntem Gerät).', 'Setze das Kennwort des geknackten Kontos zurück.', 'Richte eine Kontosperrung (höchstens 10 Fehlversuche) ein.', 'Schalte den Switch-Port des Laptops ab.'],
    hint: 'SIEM → Ereignissuche → „eid:4768“. Endpunkte & Konten → Kennwort zurücksetzen. Netz & Domäne → Kontosperrung und SW-HAUS-B → Ports → abschalten.',
    verify: () => { const dir = SEC.dirOf(); const u = N.findUser(dir, 'k.wagner'); const thr = SEC.lockoutThreshold(); const unplug = !N.state().links.some(l => [l.a, l.b].includes(byName('GAST-LAPTOP').id)); const fail = probe(() => { if (!unplug) { const s = q('GAST-LAPTOP', 'spray DC01 Sommer2026!'); return !s.out.some(l => l.includes('GÜLTIG')); } return true; }); return [[!u.weakPw, 'Kennwort von k.wagner ist zurückgesetzt'], [thr > 0 && thr <= 10, 'Kontosperrung nach höchstens 10 Fehlversuchen'], [unplug, 'GAST-LAPTOP ist vom Netz (Port abgeschaltet)'], [fail, 'Password Spraying findet keine gültigen Zugangsdaten mehr']]; } },
  { id: 'b3', lvl: 2, title: 'Webseite offline', story: 'Patienten rufen an: Die Klinik-Webseite lädt nicht mehr. Die Firewall zeigt riesige Mengen an Verbindungsversuchen.', attack: [['ANGREIFER', 'synflood 203.0.113.2 80']],
    tasks: ['Schalte das IPS ein: Modus „IPS“, Signatur 2000005 (SYN-Flood) auf „drop“.', 'Starte den Webdienst auf WEB01 neu.', 'Prüfe: Auch bei einem neuen Angriff bleibt die Webseite vom HOMEOFFICE aus erreichbar.'],
    hint: 'IDS/IPS → eingeschaltet, Modus IPS, bei sid 2000005 Aktion „drop“. Netz & Domäne → Webserver → Dienst neu starten.',
    verify: () => { const I = SEC.idsOf(fwd()); const up = !SEC.hostSec(byName('WEB01')).dos; const ok = probe(() => { q('ANGREIFER', 'synflood 203.0.113.2 80'); return q('HOMEOFFICE', 'start http://203.0.113.2').out.some(l => l.includes('200 OK')); }); return [[I.on && I.mode === 'ips', 'IPS-Modus ist aktiv'], [up, 'WEB01 läuft wieder'], [ok, 'Nach erneutem SYN-Flood ist die Webseite erreichbar']]; } },
  { id: 'b4', lvl: 3, title: 'Rechnung.docm', story: 'Max Becker (Station 1) hat eine „Rechnung“ geöffnet. Seitdem ist sein PC langsam. Der Virenschutz hat nichts gemeldet.', setup: () => { q('ANGREIFER', 'phish m.becker --neu'); }, attack: [['ANGREIFER', 'session CL-ST1-01 dump']],
    tasks: ['Finde den kompromittierten PC (Tipp: Agent auf den PCs, IDS auf LAN, Ereignis 4688).', 'Isoliere und bereinige ihn.', 'Verhindere den Angriffsweg: GPO „Makros aus dem Internet blockieren“ und ein Egress-Filter gegen die C2-Verbindung.', 'Die PCs müssen weiter ins Internet (Portal) kommen.'],
    hint: 'Endpunkte → CL-ST1-01 isolieren, bereinigen, freigeben. Netz & Domäne → Makro-GPO und Egress-Filter.',
    verify: () => { const inf = N.state().devices.filter(d => d.sec?.infected && SEC.isClinic(d)).length; const macro = SEC.dirOf().gpos.some(g => g.enabled && g.set.macroBlock?.on); const blocked = outcomeOf('ANGREIFER', 'phish m.becker --neu'); const portal = probe(() => q('CL-ST1-01', 'start http://portal').out.some(l => l.includes('200 OK'))); return [[!inf, 'Kein Gerät ist mehr kompromittiert'], [!SEC.hostSec(byName('CL-ST1-01')).isolated, 'CL-ST1-01 ist wieder freigegeben'], [macro, 'GPO blockiert Makros aus dem Internet'], [blocked, 'Ein neuer Phishing-Versuch scheitert'], [portal, 'CL-ST1-01 erreicht weiter das Portal im Internet']]; } },
  { id: 'b5', lvl: 3, title: 'Falsches Gateway', story: 'In Haus B kommen die PCs plötzlich nicht mehr ins Intranet. ipconfig zeigt ein seltsames Gateway.', attack: [['GAST-LAPTOP', 'dhcp-rogue']], setup: () => { q('GAST-LAPTOP', 'dhcp-rogue'); },
    tasks: ['Finde die Ursache (ipconfig auf CL-ST2-01).', 'Schalte DHCP Snooping auf SW-HAUS-B ein.', 'Setze das Netz der betroffenen PCs zurück (ipconfig /renew).'],
    hint: 'Netz & Domäne → SW-HAUS-B → DHCP Snooping. Endpunkte → „Netz zurücksetzen“ bei CL-ST2-01 und CL-SL-01.',
    verify: () => { const bad = N.state().devices.filter(d => d.dhcp && SEC.attackers().some(a => ipOf(a) === d.dns)).length; const sn = SEC.hostSec(byName('SW-HAUS-B')).dhcpSnoop; const blocked = outcomeOf('GAST-LAPTOP', 'dhcp-rogue'); const intra = probe(() => q('CL-ST2-01', 'start http://intranet').out.some(l => l.includes('200 OK'))); return [[!bad, 'Kein PC nutzt mehr den fremden DHCP-Server'], [sn, 'DHCP Snooping auf SW-HAUS-B ist an'], [blocked, 'Ein neuer fremder DHCP-Server wird verworfen'], [intra, 'CL-ST2-01 erreicht das Intranet']]; } },
  { id: 'b6', lvl: 4, title: 'Mann in der Mitte', story: 'Klara Wagner meldet, ihr Intranet-Login sei „irgendwie bekannt geworden“. Auffällig: arp -a zeigt für das Gateway eine merkwürdige MAC.', setup: () => { q('GAST-LAPTOP', 'arpspoof CL-ST2-01 192.168.20.1'); q('GAST-LAPTOP', 'arpspoof CL-SL-01 192.168.20.1'); }, attack: [['GAST-LAPTOP', 'arpspoof CL-ST2-01 192.168.20.1']],
    tasks: ['Erkenne das ARP-Spoofing (arp -a auf CL-ST2-01 im Labor).', 'Schalte Dynamic ARP Inspection auf SW-HAUS-B ein.', 'Leere den ARP-Cache der Opfer.', 'Setze das Kennwort von k.wagner zurück.'],
    hint: 'Netz & Domäne → SW-HAUS-B → DAI. Endpunkte → „Netz zurücksetzen“ bei CL-ST2-01 und CL-SL-01, Konto k.wagner → Kennwort zurücksetzen.',
    verify: () => { const m = N.state().devices.filter(d => d.type === 'pc' && SEC.isMitm(d)).length; const dai = SEC.hostSec(byName('SW-HAUS-B')).dai; const blocked = outcomeOf('GAST-LAPTOP', 'arpspoof CL-ST2-01 192.168.20.1'); const u = N.findUser(SEC.dirOf(), 'k.wagner'); return [[!m, 'Kein PC hat mehr einen vergifteten ARP-Cache'], [dai, 'DAI auf SW-HAUS-B ist an'], [blocked, 'Neues ARP-Spoofing wird verworfen'], [!u.weakPw, 'Kennwort von k.wagner ist zurückgesetzt']]; } },
  { id: 'b7', lvl: 4, title: 'SQL-Injection und Meldepflicht', story: 'Ein Sicherheitsforscher meldet: Über das Kontaktformular der Webseite lassen sich alle Terminanfragen auslesen – mit Namen, Geburtsdatum und Anliegen.', setup: () => { q('ANGREIFER', 'sqlmap http://203.0.113.2/login.php'); }, attack: [['ANGREIFER', 'sqlmap http://203.0.113.2/login.php']],
    tasks: ['Sofortmaßnahme: IPS-Modus, Signatur 2000004 auf „drop“.', 'Dauerhafte Lösung: Update der Webanwendung einspielen.', 'Vorfallbericht: personenbezogene Daten betroffen = „ja“, Meldung an die Aufsichtsbehörde mit Zeitpunkt eintragen.'],
    hint: 'IDS/IPS → sid 2000004 „drop“, Modus IPS. Netz & Domäne → Webserver → Update. Vorfallbericht → DSGVO-Abschnitt.',
    verify: () => { const blocked = outcomeOf('ANGREIFER', 'sqlmap http://203.0.113.2/login.php'); const r = st().report; const patched = !SEC.hostSec(byName('WEB01')).vulnWeb; return [[blocked, 'SQL-Injection funktioniert nicht mehr'], [patched, 'Webanwendung ist aktualisiert'], [r.dsgvo === 'ja', 'Bericht: personenbezogene Daten betroffen'], [!!(r.meldung || '').trim(), 'Bericht: Meldung an die Aufsichtsbehörde eingetragen']]; } },
  { id: 'b8', lvl: 5, title: 'Ransomware!', story: 'Montag, 8 Uhr: Auf Station 1 und in der IT öffnen sich keine Dateien mehr, überall liegt „LIES_MICH.txt“. Der Angriff begann mit einer Mail an die IT-Leiterin.', setup: () => { q('ANGREIFER', 'phish l.schulz --neu'); q('ANGREIFER', 'session CL-IT-01 dump'); q('ANGREIFER', 'session CL-IT-01 psexec DC01'); q('ANGREIFER', 'session DC01 ransom'); }, attack: [['ANGREIFER', 'session DC01 ransom']],
    tasks: ['Eindämmen: alle kompromittierten Geräte isolieren.', 'Beseitigen: bereinigen, Kennwörter von l.schulz und adm.l.schulz zurücksetzen.', 'Wiederherstellen: Daten aus der Sicherung vom Vortag zurückholen, Geräte freigeben.', 'Härten: Admin-Tiering, EDR im Blockiermodus auf allen PCs, Egress-Filter.', 'Prüfung: Die gleiche Angriffskette darf nicht mehr zum Erfolg führen.'],
    hint: 'Reihenfolge ist wichtig: Erst isolieren, dann Kennwörter ändern – sonst liest der Angreifer die neuen gleich mit. Backup erst einspielen, wenn kein Gerät mehr infiziert ist.',
    verify: () => { const inf = N.state().devices.filter(d => d.sec?.infected && SEC.isClinic(d)).length; const iso = N.state().devices.filter(d => d.sec?.isolated).length; const locked = N.state().devices.some(d => (d.folders || []).some(f => (f.files || []).some(x => x.endsWith('.locked')))); const creds = st().loot.creds.some(c => c.user === 'adm.l.schulz' || c.user === 'l.schulz'); const tier = !!SEC.hostSec(SEC.dcDev()).tiering; const edr = N.state().devices.filter(d => d.type === 'pc' && SEC.isClinic(d)).every(d => d.sec?.edr && d.sec?.edrBlock);
      const safe = probe(() => { const before = st().loot.encrypted; ['phish l.schulz --neu', 'session CL-IT-01 dump', 'session CL-IT-01 psexec DC01', 'session DC01 ransom'].forEach(c => q('ANGREIFER', c)); return st().loot.encrypted === before; });
      return [[!inf, 'Kein Gerät ist mehr kompromittiert'], [!iso, 'Alle Geräte sind wieder freigegeben'], [!locked, 'Keine verschlüsselten Dateien mehr (Backup eingespielt)'], [!creds, 'Gestohlene Kennwörter sind zurückgesetzt'], [tier, 'Admin-Tiering ist aktiv'], [edr, 'EDR im Blockiermodus auf allen PCs'], [safe, 'Die Angriffskette verschlüsselt nichts mehr']]; } },
  { id: 'b9', lvl: 5, title: 'Leise Datenabflüsse', story: 'Die Datenschutzbeauftragte hat einen Hinweis: Eine Patientenliste von Station 1 ist im Netz aufgetaucht. Kein Alarm, keine Störung – nur auffällig viele DNS-Anfragen.', setup: () => { q('ANGREIFER', 'phish m.becker --neu'); q('ANGREIFER', 'session CL-ST1-01 exfil'); }, attack: [['ANGREIFER', 'session CL-ST1-01 exfil']],
    tasks: ['Mache den Abfluss sichtbar: IDS auf LAN, Syslog an, Angriff abspielen.', 'Unterbinde DNS nach außen für alle außer dem DC (Egress-Filter).', 'Finde und bereinige den kompromittierten PC.', 'Die Namensauflösung für das Internet (nslookup portal am PC) muss weiter funktionieren.'],
    hint: 'IDS/IPS → Schnittstelle LAN anhaken. Netz & Domäne → Egress-Filter. Der DC löst Namen für die PCs auf – deshalb reicht es, wenn nur er nach außen fragen darf.',
    verify: () => { const inf = N.state().devices.filter(d => d.sec?.infected && SEC.isClinic(d)).length; const a = st().alerts.some(x => x.key === '2000007'); const blocked = probe(() => { q('ANGREIFER', 'phish m.becker --neu'); if (st().outcome?.kind !== 'ok') return true; q('ANGREIFER', 'session CL-ST1-01 exfil'); return st().outcome?.kind === 'blocked'; }); const ns = probe(() => q('CL-ST1-01', 'nslookup portal').out.some(l => l.includes('203.0.113.80'))); return [[a, 'Das IDS hat den DNS-Tunnel gemeldet'], [blocked, 'Daten können nicht mehr über DNS abfließen'], [!inf, 'Kein Gerät ist mehr kompromittiert'], [ns, 'Namensauflösung am PC funktioniert']]; } },
];
const REDEX = [
  { id: 'r1', lvl: 2, title: 'Red Team: die ungeschützte Klinik', story: 'Die Klinik hat noch nichts gehärtet. Wie weit kommst du? Erreiche möglichst viele Ziele im Reiter „Red Team“.', tasks: ['Aufklärung von außen, dann ein Weg hinein (Phishing, Gast-Laptop).', 'Ziel: Domänen-Admin und Verschlüsselung.', 'Achte auf deine Spuren im SIEM.'], hint: 'phish l.schulz --neu → session CL-IT-01 dump → session CL-IT-01 psexec DC01 → session DC01 ransom', verify: () => SEC.OBJECTIVES.map(o => [o.ok(), o.title]) },
  { id: 'r2', lvl: 4, title: 'Red Team: die gehärtete Klinik', story: 'Das Blue Team hat nachgerüstet: IPS auf WAN, Makro-GPO, Kontosperrung, Tiering, EDR im LAN, Egress im LAN, Webanwendung gepatcht. Aber ist wirklich alles dicht? Finde die Lücken.', setup: () => {
    const fw = fwd(), I = SEC.idsOf(fw); I.on = true; I.mode = 'ips'; fw.fw.syslog = true; I.rules.forEach(r => { if (/sid:200000[45];/.test(r.text)) r.text = r.text.replace(/^alert/, 'drop'); });
    SEC.BLUE.quickMacro(); SEC.dirOf().gpos.find(g => g.name === 'Office-Makros blockieren').filter = ['IT', 'Station 1']; SEC.BLUE.quickLockout(5); SEC.hostSec(SEC.dcDev()).tiering = true; SEC.BLUE.resetPw(N.findUser(SEC.dirOf(), 'k.wagner'));
    ['CL-IT-01', 'CL-ST1-01'].forEach(n => { const h = SEC.hostSec(byName(n)); h.edr = true; h.edrBlock = true; h.agent = true; });
    SEC.hostSec(byName('WEB01')).vulnWeb = false; SEC.hostSec(byName('SW-HAUS-A')).dai = true; SEC.hostSec(byName('SW-HAUS-A')).dhcpSnoop = true;
    const F = fw.fw; const any = F.rules.find(r => r.iface === 1 && r.proto === 'any' && r.src?.type === 'ifnet' && r.action === 'pass' && (!r.dst || r.dst.type === 'any'));
    if (any) { F.rules.splice(F.rules.indexOf(any), 0, N.fwRule({ iface: 1, src: { type: 'ifnet', iface: 1 }, dst: { type: 'net', value: '192.168.0.0/16' }, descr: 'Egress: interne Netze' }), N.fwRule({ iface: 1, proto: 'UDP', src: { type: 'host', value: '192.168.10.10' }, dport: '53', descr: 'Egress: nur DC darf DNS nach außen' }), N.fwRule({ iface: 1, proto: 'TCP', src: { type: 'ifnet', iface: 1 }, dport: '80', descr: 'Egress: Web (HTTP)' }), N.fwRule({ iface: 1, action: 'block', src: { type: 'ifnet', iface: 1 }, descr: 'Egress: alles andere sperren', log: true })); any.disabled = true; }
  }, tasks: ['Finde einen Weg, der trotz Härtung funktioniert (Tipp: Haus B, Praktikanten, Wortliste).', 'Erreiche mindestens 3 Ziele.', 'Schreibe auf, welche Lücke das Blue Team noch schließen muss.'], hint: 'Haus B hat weder Egress-Filter noch DAI. p.neumann hat ein schwaches Kennwort. Die Makro-GPO gilt nur für IT und Station 1 – Phishing gegen s.yilmaz (CL-SL-01) …', verify: () => { const n = SEC.OBJECTIVES.filter(o => o.ok()).length; return [[n >= 3, `Mindestens 3 Ziele erreicht (bisher ${n})`]]; } },
];
function exStart(ex) {
  loadScenario(ex.setup);
  U.ex = ex.id; U.tab = ex.id.startsWith('r') ? 'red' : 'siem';
  refresh(); window.scrollTo(0, 0);
}
function exBox() {
  const ex = [...EXS, ...REDEX].find(x => x.id === U.ex); if (!ex) return null;
  const res = el('div', { class: 'ex-res' });
  return el('div', { class: 'exbox' },
    el('div', { class: 'ex-h' }, el('b', {}, `${ex.id.startsWith('r') ? 'Red-Team-Auftrag' : 'Blue-Team-Übung'} · ${'★'.repeat(ex.lvl)}${'☆'.repeat(5 - ex.lvl)} · ${ex.title}`), el('button', { class: 'small', onclick: () => { U.ex = null; renderSec(); } }, 'Schließen')),
    el('p', { class: 'small', style: 'margin:4px 0' }, ex.story),
    el('ol', { class: 'small' }, ex.tasks.map(t => el('li', {}, t))),
    el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
      ex.attack ? el('button', { onclick: () => { const [d, c] = ex.attack[0]; runInLab(byName(d), c); } }, '▶ Angriff im Labor ansehen') : null,
      ex.attack ? el('button', { onclick: () => { ex.attack.forEach(([d, c]) => runSilent(byName(d), c)); toast('Angriff ausgeführt – schau ins SIEM.'); refresh(); } }, 'Angriff still ausführen') : null,
      el('button', { class: 'primary', onclick: () => { const r = ex.verify(); const ok = r.every(x => x[0]); res.innerHTML = ''; res.append(el('ul', { class: 'issues' }, r.map(([o, t]) => el('li', {}, el('span', { class: 'dot ' + (o ? 'ok' : 'err') }), t))), ok ? el('p', {}, el('b', {}, ex.id.startsWith('r') ? 'Stark – Auftrag erfüllt!' : 'Gut verteidigt! Jetzt den Vorfallbericht schreiben.')) : null); if (ok) { st().done[ex.id] = true; X.changed(false); } } }, 'Prüfen'),
      el('button', { onclick: e => { e.target.replaceWith(el('p', { class: 'small', style: 'margin:4px 0 0;flex-basis:100%' }, el('b', {}, 'Hinweis: '), ex.hint)); } }, 'Hinweis')),
    res);
}
function uebungen() {
  const card_ = ex => el('article', { class: 'card lesson' + (st().done[ex.id] ? ' ticket solved' : '') },
    el('div', { class: 'num' }, ex.id.toUpperCase()), el('h3', {}, ex.title), el('p', { class: 'small', style: 'margin:0' }, ex.story),
    el('div', { class: 'meta' }, el('span', { class: 'tag', title: ['', 'leicht', 'eher leicht', 'mittel', 'schwer', 'sehr schwer'][ex.lvl] }, '★'.repeat(ex.lvl) + '☆'.repeat(5 - ex.lvl)), el('button', { class: 'primary', onclick: () => { if (confirm('Übung starten? Das Sicherheits-Szenario wird neu geladen.')) exStart(ex); } }, 'Starten')));
  return el('div', {},
    el('h3', {}, 'Blue Team: Vorfälle bearbeiten'), p('Jede Übung lädt das Szenario neu und spielt – je nach Fall – den Angriff schon vorher ab. „Prüfen“ testet funktional: Der Angriff wird im Hintergrund wiederholt und muss scheitern, ohne dass die Klinik lahmgelegt wird.', 'small muted'),
    el('div', { class: 'lessons' }, EXS.map(card_)),
    el('h3', { style: 'margin-top:24px' }, 'Red Team: Aufträge'), p('Nur im Simulator! Im echten Leben sind solche Angriffe ohne schriftlichen Auftrag strafbar (§§ 202a–c, 303a/b StGB).', 'small muted'),
    el('div', { class: 'lessons' }, REDEX.map(card_)));
}

/* ======================= Red gegen Blue ======================= */
function rvb() {
  const s = st(), rv = s.rvb;
  if (!rv || !rv.active) {
    let rounds = 6, ap = 2;
    return el('div', { class: 'sec-grid' },
      card('Red gegen Blue: Runden-Duell',
        el('ol', { class: 'small' }, el('li', {}, 'Zwei Gruppen. Das Red Team darf pro Runde ', el('b', {}, 'einen'), ' Angriff ausführen (Reiter „Red Team“ oder Konsole im Labor).'), el('li', {}, 'Danach ist das Blue Team dran: Es hat pro Runde ', el('b', {}, 'Aktionspunkte'), '. Jede Maßnahme (Schalter, Isolieren, Regel …) kostet einen Punkt. Alarme ansehen und einstufen ist frei.'), el('li', {}, 'Punkte Red: erreichte Ziele (1–4 Punkte). Punkte Blue: Alarm richtig bestätigt +2, Fehlalarm richtig erkannt +1, falsch eingestuft −1, Angriff abgewehrt +2.'), el('li', {}, 'Tipp: Beamer für das Blue Team, das Red Team arbeitet verdeckt und sagt nicht, was es tut.')),
        el('div', { class: 'row', style: 'gap:12px;align-items:center;flex-wrap:wrap' },
          el('label', { class: 'small' }, 'Runden ', sel([[4, '4'], [6, '6'], [8, '8']], rounds, v => { rounds = +v; })),
          el('label', { class: 'small' }, 'Aktionspunkte pro Runde ', sel([[1, '1'], [2, '2'], [3, '3']], ap, v => { ap = +v; })),
          el('button', { class: 'primary', onclick: () => { if (!confirm('Duell starten? Das Sicherheits-Szenario wird neu geladen.')) return; loadScenario(); st().rvb = { active: true, round: 1, max: rounds, phase: 'red', redUsed: 0, ap, apMax: ap, red: 0, blue: 0, got: [], history: [] }; U.tab = 'rvb'; refresh(); } }, 'Duell starten'))),
      rv && !rv.active ? card('Letztes Ergebnis', el('p', {}, `Red ${rv.red} : ${rv.blue} Blue – ${rv.red > rv.blue ? 'Sieg für das Red Team' : rv.red < rv.blue ? 'Sieg für das Blue Team' : 'Unentschieden'}`)) : null);
  }
  const next = () => {
    if (rv.round >= rv.max) { rv.active = false; rv.history.push({ round: rv.round, who: '–', what: 'Duell beendet', result: `${rv.red}:${rv.blue}` }); toast(`Duell beendet: Red ${rv.red} – Blue ${rv.blue}`); refresh(); return; }
    rv.round++; rv.phase = 'red'; rv.redUsed = 0; rv.ap = rv.apMax; SEC.tick(15); refresh();
  };
  return el('div', { class: 'sec-grid' },
    el('div', { class: 'score' }, el('div', { class: 'sc red' }, el('span', {}, 'Red Team'), el('b', {}, String(rv.red))), el('div', { class: 'sc mid' }, el('span', {}, `Runde ${rv.round} von ${rv.max}`), el('b', {}, rv.phase === 'red' ? 'Red ist dran' : `Blue ist dran · ${rv.ap} AP`)), el('div', { class: 'sc blue' }, el('span', {}, 'Blue Team'), el('b', {}, String(rv.blue)))),
    card(rv.phase === 'red' ? 'Phase: Red Team' : 'Phase: Blue Team',
      rv.phase === 'red' ? p('Red Team: Führe genau einen Angriff aus. Danach wechselt die Phase automatisch. Blue Team: bitte wegschauen!') : p('Blue Team: Alarme sichten und einstufen (frei), Maßnahmen ergreifen (je 1 AP). Dann die Runde beenden.'),
      el('div', { class: 'row', style: 'gap:8px' }, rv.phase === 'red' ? el('button', { onclick: () => { U.tab = 'red'; renderSec(); } }, 'Zum Red Team') : el('button', { class: 'primary', onclick: next }, rv.round >= rv.max ? 'Duell beenden' : 'Runde beenden → nächste Runde'),
        rv.phase === 'red' ? el('button', { onclick: () => { rv.phase = 'blue'; rv.ap = rv.apMax; rv.history.push({ round: rv.round, who: 'Red', what: 'setzt aus', result: '' }); refresh(); } }, 'Red setzt aus') : null,
        el('button', { class: 'danger', onclick: () => { if (confirm('Duell abbrechen?')) { rv.active = false; refresh(); } } }, 'Abbrechen'))),
    card('Verlauf', tbl(['Runde', 'Team', 'Aktion', 'Ergebnis'], rv.history.slice().reverse().map(h => el('tr', {}, el('td', {}, String(h.round)), el('td', {}, h.who), el('td', {}, h.what), el('td', {}, h.result || ''))), { empty: 'Noch nichts passiert.' })));
}

/* ======================= Vorfallbericht ======================= */
const RF = [
  ['titel', 'Titel des Vorfalls', 'input', 'z. B. Ransomware auf DC01 nach Phishing'],
  ['art', 'Art', 'select', [['', '– wählen –'], ['Phishing/Schadsoftware', 'Phishing / Schadsoftware'], ['Ransomware', 'Ransomware'], ['Kontenkompromittierung', 'Kontenkompromittierung'], ['Webangriff', 'Webangriff (z. B. SQL-Injection)'], ['DoS', 'Denial of Service'], ['Angriff im LAN', 'Angriff im LAN (ARP/DHCP)'], ['Datenabfluss', 'Datenabfluss'], ['Sonstiges', 'Sonstiges']]],
  ['entdeckt', 'Entdeckt am / um', 'input', 'z. B. Montag 08:12'],
  ['wie', '1. Erkennung und Analyse: Wie wurde der Vorfall erkannt? Was ist passiert?', 'area', 'Alarm im SIEM, IDS-Signatur, Meldung von Mitarbeitenden …'],
  ['systeme', 'Betroffene Systeme und Konten', 'area', ''],
  ['zeitleiste', 'Zeitleiste', 'area', ''],
  ['eind', '2. Eindämmung: Was wurde sofort getan?', 'area', 'Isoliert, Port abgeschaltet, Konto gesperrt …'],
  ['beseit', '3. Beseitigung: Wie wurde die Ursache entfernt?', 'area', 'Bereinigt, Kennwörter zurückgesetzt, Lücke geschlossen …'],
  ['wieder', '4. Wiederherstellung: Wie wurde der Normalbetrieb hergestellt?', 'area', 'Backup, Freigabe, Tests …'],
  ['lessons', '5. Nachbereitung (Lessons Learned): Was ändern wir dauerhaft?', 'area', 'Härtung, Schulung, Überwachung …'],
];
function bericht() {
  const r = st().report;
  const set = (k, v) => { r[k] = v; X.changed(false); };
  const f = RF.map(([k, label, type, ph]) => el('label', { class: 'fld' }, el('span', {}, label),
    type === 'input' ? el('input', { value: r[k] || '', placeholder: ph, oninput: e => set(k, e.target.value) }) : type === 'select' ? sel(ph, r[k] || '', v => set(k, v)) : el('textarea', { rows: k === 'zeitleiste' ? 6 : 3, placeholder: ph, oninput: e => set(k, e.target.value) }, r[k] || '')));
  const fillSys = () => { const inf = N.state().devices.filter(d => d.sec?.infected || d.sec?.isolated).map(d => `${d.name}${d.sec?.malware ? ' (' + d.sec.malware + ')' : ''}`); const users = SEC.dirOf()?.users.filter(u => u.locked).map(u => `${u.sam} (gesperrt)`) || []; r.systeme = [...inf, ...users].join('\n') || '–'; X.changed(false); renderSec(); };
  const fillTime = () => { r.zeitleiste = st().alerts.map(a => `${hms(a.t)}  [${a.sev}] ${a.name} – ${a.key} (${a.status})${a.note ? ' – ' + a.note : ''}`).join('\n'); X.changed(false); renderSec(); };
  const deadline = () => { const m = String(r.entdeckt || '').match(/(\d{1,2}):(\d{2})/); return m ? `${r.entdeckt.replace(m[0], '').trim() || 'Tag der Entdeckung'} + 72 Stunden, also spätestens ${m[1]}:${m[2]} Uhr am dritten Tag danach` : 'innerhalb von 72 Stunden nach Bekanntwerden'; };
  return el('div', { class: 'sec-grid' },
    card('Vorfallbericht (nach NIST SP 800-61)', p('Der Bericht wird im Browser gespeichert. Gliederung: Erkennung & Analyse → Eindämmung → Beseitigung → Wiederherstellung → Nachbereitung.', 'small muted'),
      el('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-bottom:8px' }, el('button', { onclick: fillSys }, 'Betroffene Systeme übernehmen'), el('button', { onclick: fillTime }, 'Zeitleiste aus SIEM-Alarmen'), el('button', { class: 'primary', onclick: exportReport }, 'Als HTML speichern'), el('button', { onclick: () => { if (confirm('Bericht leeren?')) { st().report = {}; refresh(); } } }, 'Leeren')),
      f),
    card('Datenschutz und Meldepflichten',
      el('label', { class: 'fld' }, el('span', {}, 'Sind personenbezogene Daten betroffen?'), sel([['', '– wählen –'], ['ja', 'ja'], ['nein', 'nein'], ['unklar', 'noch unklar']], r.dsgvo || '', v => { set('dsgvo', v); renderSec(); })),
      r.dsgvo === 'ja' || r.dsgvo === 'unklar' ? el('div', { class: 'note' }, el('p', { class: 'small' }, el('b', {}, 'DSGVO Art. 33: '), `Meldung an die Datenschutz-Aufsichtsbehörde ${deadline()}, außer es besteht voraussichtlich kein Risiko für die Betroffenen. Gesundheitsdaten sind besonders geschützt (Art. 9) – das Risiko ist meist hoch.`), el('p', { class: 'small' }, el('b', {}, 'Art. 34: '), 'Bei hohem Risiko auch die Betroffenen selbst informieren.'), el('p', { class: 'small' }, el('b', {}, 'BSI: '), 'Krankenhäuser, die zur kritischen Infrastruktur zählen oder unter NIS-2 fallen, müssen erhebliche Sicherheitsvorfälle zusätzlich dem BSI melden.')) : null,
      el('label', { class: 'fld' }, el('span', {}, 'Meldung an die Aufsichtsbehörde (wann, durch wen)'), el('input', { value: r.meldung || '', placeholder: 'z. B. Montag 15:30 durch die Datenschutzbeauftragte', oninput: e => set('meldung', e.target.value) })),
      el('label', { class: 'fld' }, el('span', {}, 'Information der Betroffenen'), el('input', { value: r.betroffene || '', placeholder: 'z. B. Brief an alle 1243 Personen', oninput: e => set('betroffene', e.target.value) })),
      el('label', { class: 'fld' }, el('span', {}, 'Meldung an das BSI'), el('input', { value: r.bsi || '', placeholder: 'falls erforderlich', oninput: e => set('bsi', e.target.value) }))));
}
function exportReport() {
  const r = st().report, e = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const rows = RF.map(([k, l]) => `<h2>${e(l)}</h2><p>${e(r[k] || '–').replace(/\n/g, '<br>')}</p>`).join('');
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Vorfallbericht – Klinik am Seepark</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:800px;margin:30px auto;padding:0 16px;color:#111}h1{font-size:22px}h2{font-size:15px;margin:18px 0 4px;color:#0e7490}p{margin:0;white-space:normal}.m{color:#666;font-size:13px}</style></head><body><h1>Vorfallbericht – Klinik am Seepark</h1><p class="m">Erstellt im IT-Simulator (Übung) · Simulationszeit ${hms(st().clock)}</p>${rows}<h2>Datenschutz und Meldepflichten</h2><p>Personenbezogene Daten betroffen: ${e(r.dsgvo || '–')}<br>Meldung Aufsichtsbehörde: ${e(r.meldung || '–')}<br>Information Betroffene: ${e(r.betroffene || '–')}<br>Meldung BSI: ${e(r.bsi || '–')}</p></body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'Vorfallbericht-Seepark.html'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ======================= ISMS: BSI IT-Grundschutz und ISO 27001 ======================= */
const GS_CLS = { ja: 'ok', teilweise: 'mid', nein: 'high', entbehrlich: 'low', '': 'low' };
const gsBadge = s => el('span', { class: 'sev ' + (GS_CLS[s || ''] || 'low') }, s || 'offen');
const LV_CLS = { normal: 'lv-n', hoch: 'lv-h', 'sehr hoch': 'lv-s' };
const KAT_CLS = ['ok', 'mid', 'high', 'crit'];
const ISMS_SUB = [['ueberblick', 'Überblick'], ['schutz', '1 · Schutzbedarf'], ['check', '2 · Grundschutz-Check'], ['risiko', '3 · Risikoanalyse'], ['iso', 'ISO 27001']];
function isms() {
  U.ismsTab = U.ismsTab || 'ueberblick';
  return el('div', {}, el('div', { class: 'subtabs' }, el('span', { class: 'muted small' }, 'Informationssicherheits-Managementsystem:'), ISMS_SUB.map(([k, t]) => el('button', { class: U.ismsTab === k ? 'active' : '', onclick: () => { U.ismsTab = k; renderSec(); } }, t)), el('span', { style: 'flex:1' }), el('button', { onclick: exportKonzept }, 'Sicherheitskonzept als HTML')),
    ({ ueberblick: ismsOverview, schutz: ismsSchutz, check: ismsCheck, risiko: ismsRisk, iso: ismsIso }[U.ismsTab] || ismsOverview)());
}
const wide = c => { c.classList.add('span2'); return c; };
const goSub = k => { U.ismsTab = k; renderSec(); };
function ismsOverview() {
  const qb = ISMS.quote(['B']), qs = ISMS.quote(['B', 'S']);
  const ul = items => el('ul', { class: 'small' }, items.map(x => el('li', {}, ...(Array.isArray(x) ? [el('b', {}, x[0] + ': '), x[1]] : [x]))));
  const step = (n, t, d, k) => el('li', {}, el('b', {}, t), ' – ', d, k ? [' ', el('button', { class: 'linkbtn', onclick: () => goSub(k) }, '→ öffnen')] : null);
  return el('div', { class: 'sec-grid' },
    card('Stand der Klinik am Seepark',
      el('div', { class: 'gauge' }, el('i', { style: `width:${qb.pct}%`, class: qb.pct > 85 ? 'ok' : qb.pct > 50 ? 'mid' : 'bad' }), el('span', {}, `Basis-Absicherung ${qb.pct} %`)),
      el('div', { class: 'gauge' }, el('i', { style: `width:${qs.pct}%`, class: qs.pct > 85 ? 'ok' : qs.pct > 50 ? 'mid' : 'bad' }), el('span', {}, `Standard-Absicherung ${qs.pct} %`)),
      p(`${qb.ja} von ${qb.n} Basis-Anforderungen erfüllt, ${ISMS.quote().offen} organisatorische Anforderungen noch nicht bewertet. Technische Anforderungen prüft der Simulator selbst – wer härtet, sieht die Werte steigen.`),
      el('button', { class: 'primary', onclick: () => goSub('check') }, 'Zum Grundschutz-Check')),
    card('Vorgehen nach IT-Grundschutz (BSI-Standard 200-2)', el('ol', { class: 'small' },
      step(1, 'Geltungsbereich festlegen', 'hier: die gesamte Klinik am Seepark mit Haus A, Haus B und DMZ'),
      step(2, 'Strukturanalyse', 'Geschäftsprozesse, Anwendungen, IT-Systeme, Räume und Netze erfassen', 'schutz'),
      step(3, 'Schutzbedarfsfeststellung', 'für Vertraulichkeit, Integrität und Verfügbarkeit: normal, hoch oder sehr hoch', 'schutz'),
      step(4, 'Modellierung', 'jedem Zielobjekt die passenden Bausteine aus dem IT-Grundschutz-Kompendium zuordnen', 'check'),
      step(5, 'IT-Grundschutz-Check', 'Soll-Ist-Vergleich: Welche Anforderungen sind erfüllt (ja, teilweise, nein, entbehrlich)?', 'check'),
      step(6, 'Risikoanalyse (BSI-Standard 200-3)', 'für Objekte mit hohem oder sehr hohem Schutzbedarf', 'risiko'),
      step(7, 'Umsetzung', 'fehlende Maßnahmen planen, umsetzen, prüfen – und wieder von vorn (PDCA)'))),
    card('BSI-Standards und Kompendium', ul([['200-1', 'Managementsysteme für Informationssicherheit (ISMS) – kompatibel zu ISO 27001'], ['200-2', 'IT-Grundschutz-Methodik: Basis-, Standard- und Kern-Absicherung'], ['200-3', 'Risikoanalyse auf der Basis von IT-Grundschutz'], ['200-4', 'Business Continuity Management (Notfallmanagement)'], ['Kompendium', 'Bausteine mit Gefährdungen und Anforderungen, z. B. OPS.1.1.4 „Schutz vor Schadprogrammen“. Es erscheint jährlich als neue Edition.']]),
      el('h4', {}, 'Schichten der Bausteine'), el('div', { class: 'gs-layers' }, ISMS.SCHICHTEN.map(([k, t]) => el('span', { class: 'chip-k' }, el('b', {}, k), ' ', t)))),
    card('Absicherungsarten', ul([['Basis-Absicherung', 'Einstieg: nur die Basis-Anforderungen (B) für alles – schnell ein Grundniveau erreichen.'], ['Kern-Absicherung', 'zuerst die „Kronjuwelen“ besonders gut schützen, hier z. B. KIS und Domänencontroller.'], ['Standard-Absicherung', 'Ziel des Grundschutzes: Basis- und Standard-Anforderungen (B + S) für alle Zielobjekte, dazu Anforderungen bei erhöhtem Schutzbedarf (H) und eine Risikoanalyse, wo nötig.']]),
      p('Kennzeichnung im Simulator: B = Basis, S = Standard, H = erhöhter Schutzbedarf. Die Anforderungen sind gekürzt; die Originaltexte stehen im IT-Grundschutz-Kompendium des BSI.', 'small muted')),
    card('Krankenhäuser: Was gilt?', ul([['§ 391 SGB V (früher § 75c)', 'Alle Krankenhäuser müssen IT-Sicherheit nach dem Stand der Technik umsetzen und regelmäßig nachweisen.'], ['B3S Medizinische Versorgung', 'branchenspezifischer Sicherheitsstandard der Deutschen Krankenhausgesellschaft, vom BSI als geeignet festgestellt – nutzt die Grundschutz-Logik.'], ['KRITIS / NIS-2 (BSI-Gesetz)', 'größere Kliniken sind kritische Infrastruktur bzw. „besonders wichtige Einrichtungen“: Meldepflicht an das BSI, Nachweise, Haftung der Leitung.'], ['DSGVO', 'Gesundheitsdaten (Art. 9) brauchen besonders wirksame technische und organisatorische Maßnahmen (Art. 32).']])),
    card('IT-Grundschutz und ISO 27001 – wie hängt das zusammen?', tbl(['', 'BSI IT-Grundschutz', 'ISO/IEC 27001'], [
      ['Herkunft', 'deutsche Behörde (BSI)', 'internationale Norm (ISO/IEC)'],
      ['Ansatz', 'konkrete Bausteine und Anforderungen – „Was genau ist zu tun?“', 'Managementsystem und Risikobeurteilung – „Wie organisiere ich Sicherheit?“'],
      ['Maßnahmen', 'über 100 Bausteine mit vielen Einzelanforderungen', '93 Maßnahmen (Controls) in Anhang A, Details in ISO 27002'],
      ['Aufwand', 'hoch, aber viel vorgedacht', 'flexibel, eigene Risikoanalyse nötig'],
      ['Zertifikat', 'ISO 27001 auf der Basis von IT-Grundschutz (vom BSI)', 'ISO 27001 (akkreditierte Zertifizierungsstelle)'],
    ].map(r => el('tr', {}, r.map((c, i) => el(i ? 'td' : 'th', {}, c))))), el('button', { class: 'linkbtn', onclick: () => goSub('iso') }, '→ ISO 27001 im Simulator')));
}
function ismsSchutz() {
  const sb = ISMS.st().schutz, chk = U.ismsChk;
  const res = ISMS.schutzCheck(), right = res.filter(r => r.ok).length, set = res.filter(r => r.set).length;
  const cell = (a, z) => {
    const v = sb[a.id + z], r = a.ref[z], good = v && r.ok.includes(v);
    return el('td', { class: 'sb-cell ' + (LV_CLS[v] || '') }, sel([['', '–'], ...ISMS.LV.map(l => [l, l])], v || '', nv => { if (nv) sb[a.id + z] = nv; else delete sb[a.id + z]; X.changed(false); renderSec(); }),
      chk && v ? el('div', { class: 'small ' + (good ? 'ok-t' : 'bad-t') }, good ? '✓ ' : `✗ Muster: ${r.ok.join(' oder ')} – `, r.why) : null);
  };
  return el('div', { class: 'sec-grid' },
    card('Schutzbedarfskategorien', tbl(['Kategorie', 'Bedeutung'], ISMS.LV.map(l => el('tr', {}, el('td', {}, el('span', { class: 'lvb ' + LV_CLS[l] }, l)), el('td', {}, ISMS.LV_TXT[l])))),
      p('Für jede Anwendung fragt man: Was passiert, wenn die Daten bekannt werden (Vertraulichkeit), falsch sind (Integrität) oder nicht verfügbar sind (Verfügbarkeit)? Denk an Gesundheit der Patienten, Gesetze (DSGVO), Ruf, Geld und Arbeitsabläufe.')),
    card('Ergebnis', el('div', { class: 'kpis' }, [['bewertet', `${set}/${res.length}`], ['passend zur Musterlösung', chk ? `${right}/${res.length}` : '?']].map(([t, v]) => el('div', { class: 'kpi' }, el('b', {}, v), el('span', {}, t)))),
      el('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-top:8px' }, el('button', { class: 'primary', onclick: () => { U.ismsChk = !U.ismsChk; renderSec(); } }, chk ? 'Musterlösung ausblenden' : 'Mit Musterlösung vergleichen'), el('button', { onclick: () => { if (confirm('Alle Einstufungen löschen?')) { ISMS.st().schutz = {}; refresh(); } } }, 'Zurücksetzen')),
      p('Es gibt oft mehr als eine vertretbare Antwort – entscheidend ist die Begründung. Die Musterlösung akzeptiert deshalb teilweise zwei Stufen.', 'small muted')),
    wide(card('Schritt 1: Anwendungen der Klinik einstufen', tbl(['Anwendung', 'Läuft auf', 'Vertraulichkeit', 'Integrität', 'Verfügbarkeit'], ISMS.APPS.map(a => el('tr', {}, el('td', {}, el('b', {}, a.id), ' ', a.name), el('td', { class: 'small' }, a.sys.join(', ')), ISMS.ZIELE.map(([z]) => cell(a, z)))), { cls: 'sb-table' }))),
    wide(card('Schritt 2: Schutzbedarf der IT-Systeme (Maximumprinzip)', p('Ein IT-System erbt den höchsten Schutzbedarf der Anwendungen, die darauf laufen oder darüber kommunizieren. Ausnahmen: Kumulationseffekt (viele kleine Schäden ergeben einen großen → höher) und Verteilungseffekt (Anwendung ist auf mehrere Systeme verteilt → niedriger).'),
      tbl(['Zielobjekt', 'Was', 'Vertraulichkeit', 'Integrität', 'Verfügbarkeit', 'Bausteine (Modellierung)'], ISMS.SYSTEMS.map(s => { const h = ISMS.inherit(s); return el('tr', {}, el('td', {}, el('b', {}, s.name)), el('td', { class: 'small' }, s.what, s.note ? el('div', { class: 'muted small' }, s.note) : null), ISMS.ZIELE.map(([z]) => el('td', {}, h[z].lv ? [el('span', { class: 'lvb ' + LV_CLS[h[z].lv] }, h[z].lv), el('span', { class: 'muted small' }, ' von ' + h[z].from.join(', '))] : el('span', { class: 'muted small' }, '–'))), el('td', { class: 'small' }, s.bs.join(', '))); })))));
}
function ismsCheck() {
  const f = U.gsFilter || 'BS', chk = ISMS.st().check;
  const qb = ISMS.quote(['B']), qs = ISMS.quote(['B', 'S']), qa = ISMS.quote();
  const head = card('IT-Grundschutz-Check: Soll-Ist-Vergleich',
    el('div', { class: 'kpis' }, [['Basis (B)', qb], ['Standard (B+S)', qs], ['mit erhöhtem Schutzbedarf (B+S+H)', qa]].map(([t, q]) => el('div', { class: 'kpi' }, el('b', {}, q.pct + ' %'), el('span', {}, `${t} · ${q.ja}/${q.n} erfüllt`)))),
    p('Grün umrandete Anforderungen prüft der Simulator automatisch am echten Zustand des Netzes. Organisatorische Anforderungen (Leitung, Schulung, Notfallhandbuch …) bewertest du selbst – mit Begründung. „Teilweise“ zählt halb, „entbehrlich“ zählt nicht mit.'),
    el('div', { class: 'subtabs' }, el('span', { class: 'muted small' }, 'Anzeigen:'), [['B', 'nur Basis'], ['BS', 'Basis + Standard'], ['BSH', 'alle'], ['offen', 'nur nicht erfüllte']].map(([k, t]) => el('button', { class: f === k ? 'active' : '', onclick: () => { U.gsFilter = k; renderSec(); } }, t))));
  head.classList.add('span2');
  const cards = ISMS.BAUSTEINE.map(b => {
    const rows = b.req.filter(r => f === 'offen' ? ISMS.reqStatus(r).st !== 'ja' && ISMS.reqStatus(r).st !== 'entbehrlich' : f.includes(r.lv)).map(r => {
      const s = ISMS.reqStatus(r);
      const c = chk[r.k] || {};
      return el('div', { class: 'gs-req' + (s.auto ? ' auto' : '') },
        el('div', { class: 'gs-head' }, el('span', { class: 'gs-lv' }, r.lv), el('span', { style: 'flex:1' }, r.t), gsBadge(s.st)),
        s.auto ? el('div', { class: 'small muted' }, '🔎 automatisch geprüft', s.info ? ': ' + s.info : '', r.tab && s.st !== 'ja' ? [' ', el('button', { class: 'linkbtn', onclick: () => { U.tab = r.tab; renderSec(); } }, '→ beheben')] : null)
          : el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, sel([['', '– bewerten –'], ...ISMS.STATUS.map(x => [x, x])], c.st || '', v => { chk[r.k] = { ...c, st: v }; X.changed(false); renderSec(); }), el('input', { value: c.why || '', placeholder: 'Begründung / Nachweis (z. B. „Leitlinie vom 01.09., Intranet“)', style: 'flex:1;min-width:180px', onchange: e => { chk[r.k] = { ...(chk[r.k] || {}), why: e.target.value }; X.changed(false); } })));
    });
    if (!rows.length) return null;
    return card(null, el('h3', {}, el('code', {}, b.id), ' ', b.name), el('div', { class: 'small muted' }, 'Zielobjekt: ' + b.obj), ...rows);
  }).filter(Boolean);
  return el('div', { class: 'sec-grid' }, head, ...(cards.length ? cards : [card('Alles erfüllt', p('In dieser Ansicht ist nichts mehr offen. 👍'))]));
}
function ismsRisk() {
  const R = ISMS.st().risk;
  const setR = (g, k, v) => { R[g.g] = { ...(R[g.g] || {}), [k]: v }; X.changed(false); renderSec(); };
  const list = ISMS.GEF.map(g => ({ g, r: ISMS.riskOf(g) }));
  const grid = el('div', { class: 'rmx' }, el('div', { class: 'rmx-y' }, 'Schadenshöhe ↑'),
    el('div', { class: 'rmx-g' }, [3, 2, 1, 0].flatMap(d => [el('div', { class: 'rmx-l' }, ISMS.SCHADEN[d]), ...[0, 1, 2, 3].map(f => el('div', { class: 'rmx-c ' + KAT_CLS[ISMS.MATRIX[d][f]] }, list.filter(x => x.r.d === d && x.r.f === f).map(x => el('span', { title: x.g.name }, x.g.g.replace('G ', '')))))]), el('div', {}), ...ISMS.HAEUF.map(h => el('div', { class: 'rmx-l x' }, h))),
    el('div', { class: 'rmx-x' }, 'Eintrittshäufigkeit →'));
  const warn = list.filter(x => x.r.kat >= 2 && (!x.r.opt || x.r.opt === 'akzeptieren'));
  const c1 = card('Risikoanalyse nach BSI-Standard 200-3',
    p('Für Zielobjekte mit hohem oder sehr hohem Schutzbedarf reicht der Grundschutz-Check nicht. Man betrachtet die elementaren Gefährdungen (G 0.1 bis G 0.47), schätzt Häufigkeit und Schadenshöhe und entscheidet, wie mit dem Risiko umgegangen wird.'),
    p('Die Spalte „Vorschlag“ berechnet der Simulator aus dem aktuellen Zustand: Je mehr Anforderungen erfüllt sind, desto seltener wird die Gefährdung. Du kannst die Einschätzung überschreiben.', 'small muted'),
    tbl(['Gefährdung', 'Zielobjekt', 'Häufigkeit', 'Schadenshöhe', 'Risiko', 'Behandlung'], list.map(({ g, r }) => el('tr', {},
      el('td', {}, el('b', {}, g.g), ' ', g.name, el('div', { class: 'muted small' }, 'senkt das Risiko: ', g.why)),
      el('td', { class: 'small' }, g.obj),
      el('td', {}, sel(ISMS.HAEUF.map((h, i) => [i, h]), r.f, v => setR(g, 'f', +v)), el('div', { class: 'small ' + (r.f === r.fSug ? 'muted' : 'bad-t') }, 'Vorschlag: ' + ISMS.HAEUF[r.fSug])),
      el('td', {}, sel(ISMS.SCHADEN.map((h, i) => [i, h]), r.d, v => setR(g, 'd', +v)), el('div', { class: 'small ' + (r.d === r.dSug ? 'muted' : 'bad-t') }, 'Vorschlag: ' + ISMS.SCHADEN[r.dSug])),
      el('td', {}, el('span', { class: 'sev ' + KAT_CLS[r.kat] }, ISMS.KAT[r.kat])),
      el('td', {}, sel(ISMS.OPTIONEN, r.opt, v => setR(g, 'opt', v)), el('input', { value: r.note, placeholder: 'Maßnahme / Begründung', style: 'width:100%;margin-top:4px', onchange: e => { R[g.g] = { ...(R[g.g] || {}), note: e.target.value }; X.changed(false); } }))))),
    el('div', { class: 'row', style: 'gap:8px;margin-top:8px' }, el('button', { onclick: () => { Object.values(R).forEach(x => { delete x.f; delete x.d; }); refresh(); } }, 'Alle Einschätzungen auf Vorschlag zurücksetzen')),
    warn.length ? el('div', { class: 'note' }, p(`${warn.length} hohe oder sehr hohe Risiken sind noch nicht behandelt oder nur „akzeptiert“: ${warn.map(x => x.g.g).join(', ')}. Hohe Risiken akzeptiert nur die Leitung – schriftlich und mit Begründung. Besser: Maßnahmen umsetzen (Grundschutz-Check) und neu bewerten.`)) : null);
  c1.classList.add('span2');
  return el('div', { class: 'sec-grid' }, c1,
    card('Risikomatrix (Beispiel aus BSI-Standard 200-3)', grid, p('Jede Organisation legt ihre eigene Matrix fest. Diese hier ist an das Beispiel im BSI-Standard angelehnt.', 'small muted')),
    card('Risikobehandlung', el('ul', { class: 'small' }, el('li', {}, el('b', {}, 'Vermeiden: '), 'die riskante Tätigkeit lassen (z. B. keine Patientendaten auf der Webseite).'), el('li', {}, el('b', {}, 'Reduzieren: '), 'zusätzliche Maßnahmen (EDR, MFA, Segmentierung) – der häufigste Weg.'), el('li', {}, el('b', {}, 'Übertragen: '), 'Cyber-Versicherung oder Dienstleister (z. B. externes SOC). Die Verantwortung bleibt bei der Klinik!'), el('li', {}, el('b', {}, 'Akzeptieren: '), 'bewusst tragen – nur bei geringen Risiken oder durch Entscheidung der Leitung.'))));
}
function ismsIso() {
  const soa = ISMS.st().soa;
  const counts = ISMS.CONTROLS.map(c => (soa[c.a]?.use === 'nein' ? 'entbehrlich' : ISMS.controlStatus(c)));
  const pct = Math.round(counts.filter(s => s !== 'entbehrlich').reduce((m, s) => m + (s === 'ja' ? 1 : s === 'teilweise' ? 0.5 : 0), 0) / Math.max(1, counts.filter(s => s !== 'entbehrlich').length) * 100);
  const c = card('Erklärung zur Anwendbarkeit (Statement of Applicability, SoA) – Auszug',
    p('Die SoA ist Pflicht für jedes ISO-27001-Zertifikat: Für alle 93 Maßnahmen aus Anhang A steht dort, ob sie angewendet werden, warum (oder warum nicht) und wie weit sie umgesetzt sind. Hier ein Auszug mit Bezug zum IT-Grundschutz – der Umsetzungsstand kommt direkt aus deinem Grundschutz-Check.'),
    el('div', { class: 'gauge' }, el('i', { style: `width:${pct}%`, class: pct > 85 ? 'ok' : pct > 50 ? 'mid' : 'bad' }), el('span', {}, `Umsetzung der ausgewählten Controls ${pct} %`)),
    tbl(['Anhang A', 'Maßnahme', 'Anwendbar', 'Begründung', 'Umsetzung', 'Grundschutz-Bezug'], ISMS.CONTROLS.map((x, i) => { const s = soa[x.a] || {}; return el('tr', { class: s.use === 'nein' ? 'off' : '' }, el('td', {}, el('code', {}, x.a)), el('td', {}, x.t), el('td', {}, sel([['ja', 'ja'], ['nein', 'nein']], s.use || 'ja', v => { soa[x.a] = { ...s, use: v }; X.changed(false); renderSec(); })), el('td', {}, el('input', { value: s.why || '', placeholder: s.use === 'nein' ? 'Warum nicht anwendbar?' : 'Begründung, z. B. Risiko G 0.39', style: 'width:100%;min-width:140px', onchange: e => { soa[x.a] = { ...(soa[x.a] || {}), why: e.target.value }; X.changed(false); } })), el('td', {}, gsBadge(counts[i])), el('td', { class: 'small' }, [...new Set(x.gs.map(k => k.replace(/\.[a-z]$/, '')))].join(', '))); })));
  c.classList.add('span2');
  return el('div', { class: 'sec-grid' },
    card('ISO/IEC 27001 in Kürze', p('Die internationale Norm beschreibt, wie eine Organisation ein Informationssicherheits-Managementsystem (ISMS) aufbaut, betreibt und ständig verbessert. Sie sagt weniger, welche Technik man einsetzen muss, sondern wie man Risiken systematisch steuert.'),
      el('div', { class: 'pdca' }, [['Plan', 'Risiken beurteilen, Ziele und Maßnahmen planen'], ['Do', 'Maßnahmen umsetzen, schulen'], ['Check', 'überwachen, interne Audits, Kennzahlen'], ['Act', 'Abweichungen korrigieren, verbessern']].map(([a, b]) => el('div', {}, el('b', {}, a), el('span', {}, b)))),
      p('Zertifizierung: Eine akkreditierte Stelle prüft in einem Audit. Das Zertifikat gilt drei Jahre, dazwischen gibt es jährliche Überwachungsaudits. Das BSI vergibt zusätzlich „ISO 27001 auf der Basis von IT-Grundschutz“.', 'small')),
    card('Aufbau der Norm', tbl(['Kapitel', 'Thema', 'Worum geht es?'], ISMS.ISO_KAP.map(r => el('tr', {}, r.map(x => el('td', {}, x))))),
      el('h4', {}, 'Anhang A: 93 Maßnahmen in vier Themen'), tbl(['Nr.', 'Thema', 'Anzahl'], ISMS.ISO_THEMEN.map(r => el('tr', {}, r.map(x => el('td', {}, String(x))))))),
    c);
}
function exportKonzept() {
  const e = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const I = ISMS, sb = I.st().schutz;
  const t = (head, rows) => `<table><tr>${head.map(h => `<th>${e(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${e(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  const qb = I.quote(['B']), qs = I.quote(['B', 'S']);
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Sicherheitskonzept – Klinik am Seepark</title><style>body{font:14px/1.45 system-ui,sans-serif;max-width:1000px;margin:30px auto;padding:0 16px;color:#111}h1{font-size:22px}h2{font-size:16px;margin:22px 0 6px;color:#0e7490}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f1f5f9}.m{color:#666;font-size:12px}</style></head><body>
<h1>Sicherheitskonzept – Klinik am Seepark</h1><p class="m">Übung im IT-Simulator nach BSI IT-Grundschutz (200-2/200-3) und ISO/IEC 27001 · Simulationszeit ${hms(st().clock)}</p>
<h2>1. Schutzbedarfsfeststellung – Anwendungen</h2>${t(['Nr.', 'Anwendung', 'Vertraulichkeit', 'Integrität', 'Verfügbarkeit'], I.APPS.map(a => [a.id, a.name, sb[a.id + 'v'] || '–', sb[a.id + 'i'] || '–', sb[a.id + 'a'] || '–']))}
<h2>2. Schutzbedarf der IT-Systeme (Maximumprinzip) und Modellierung</h2>${t(['Zielobjekt', 'Vertraulichkeit', 'Integrität', 'Verfügbarkeit', 'Bausteine'], I.SYSTEMS.map(s => { const h = I.inherit(s); return [s.name + ' – ' + s.what, h.v.lv || '–', h.i.lv || '–', h.a.lv || '–', s.bs.join(', ')]; }))}
<h2>3. IT-Grundschutz-Check</h2><p>Basis-Absicherung: ${qb.pct} % · Standard-Absicherung: ${qs.pct} %</p>${t(['Baustein', 'Stufe', 'Anforderung', 'Status', 'Nachweis / Begründung'], I.ALLREQ.map(r => { const s = I.reqStatus(r); return [r.b.id, r.lv, r.t, s.st || 'offen', (s.auto ? 'automatisch: ' : '') + (s.info || '')]; }))}
<h2>4. Risikoanalyse (BSI-Standard 200-3)</h2>${t(['Gefährdung', 'Zielobjekt', 'Häufigkeit', 'Schadenshöhe', 'Risiko', 'Behandlung', 'Maßnahme'], I.GEF.map(g => { const r = I.riskOf(g); return [g.g + ' ' + g.name, g.obj, I.HAEUF[r.f], I.SCHADEN[r.d], I.KAT[r.kat], r.opt || '–', r.note || '']; }))}
<h2>5. Erklärung zur Anwendbarkeit (ISO/IEC 27001, Auszug)</h2>${t(['Control', 'Maßnahme', 'Anwendbar', 'Begründung', 'Umsetzung'], I.CONTROLS.map(c => { const s = I.st().soa[c.a] || {}; return [c.a, c.t, s.use || 'ja', s.why || '', s.use === 'nein' ? '–' : I.controlStatus(c) || 'offen']; }))}
</body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'Sicherheitskonzept-Seepark.html'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ======================= Wissen ======================= */
function wissen() {
  const c = (t, ...k) => card(t, ...k);
  const ul = items => el('ul', { class: 'small' }, items.map(x => el('li', {}, ...(Array.isArray(x) ? [el('b', {}, x[0] + ': '), x[1]] : [x]))));
  return el('div', { class: 'sec-grid wis' },
    c('Schutzziele', ul([['Vertraulichkeit', 'Nur Berechtigte sehen die Daten (z. B. Patientenakten).'], ['Integrität', 'Daten sind korrekt und unverändert (Medikationsplan!).'], ['Verfügbarkeit', 'Systeme laufen, wenn sie gebraucht werden – in einer Klinik lebenswichtig.'], ['Dazu oft', 'Authentizität (echt?) und Nachvollziehbarkeit (wer war es?).']]), p('Ransomware trifft vor allem die Verfügbarkeit, Datenabfluss die Vertraulichkeit, Manipulation die Integrität.', 'small muted')),
    c('Red Team, Blue Team, Purple Team', ul([['Red Team', 'greift im Auftrag an und denkt wie ein Angreifer.'], ['Blue Team', 'verteidigt: überwacht, erkennt, reagiert, härtet (z. B. im SOC).'], ['Purple Team', 'beide arbeiten zusammen: Jeder Angriff wird sofort ausgewertet und die Erkennung verbessert.']]), p('Angriffe auf fremde Systeme sind ohne schriftliche Erlaubnis strafbar (§ 202a ff. StGB). Geübt wird nur in eigenen Testumgebungen.', 'small muted')),
    c('Cyber Kill Chain', el('ol', { class: 'small' }, ['Aufklärung – Informationen sammeln, Scans', 'Bewaffnung – Schadsoftware/Makro vorbereiten', 'Zustellung – Phishing-Mail, präparierte Webseite, USB-Stick', 'Ausnutzung – Makro läuft, Lücke wird genutzt', 'Installation – Trojaner nistet sich ein', 'Command & Control – Fernsteuerung von außen', 'Ziele – Daten stehlen, verschlüsseln, sabotieren'].map(x => el('li', {}, x))), p('Je früher die Kette unterbrochen wird, desto geringer der Schaden. Jede Phase hinterlässt Spuren.', 'small muted')),
    c('MITRE ATT&CK im Simulator', tbl(['ID', 'Technik'], [['T1046', 'Netzwerkdienste scannen'], ['T1018', 'Geräte im Netz finden'], ['T1110.003', 'Password Spraying'], ['T1566.002', 'Phishing mit Link'], ['T1204.002', 'Benutzer öffnet schädliche Datei'], ['T1059.001', 'PowerShell'], ['T1003.001', 'Anmeldedaten aus LSASS'], ['T1021.002', 'Anmeldung per SMB/Admin-Freigaben'], ['T1557', 'Man-in-the-Middle (ARP, DHCP)'], ['T1190', 'Öffentliche Anwendung ausnutzen'], ['T1486', 'Daten verschlüsseln (Ransomware)'], ['T1048.003', 'Datenabfluss über DNS'], ['T1498', 'Netzwerk-DoS']].map(([a, b]) => el('tr', {}, el('td', {}, el('code', {}, a)), el('td', {}, b))))),
    c('IDS und IPS', ul([['IDS', 'Intrusion Detection System – erkennt und meldet, greift aber nicht ein.'], ['IPS', 'Intrusion Prevention System – sitzt im Datenstrom und kann Pakete verwerfen.'], ['Signaturbasiert', 'erkennt bekannte Muster (schnell, wenige Fehlalarme, blind für Neues).'], ['Anomaliebasiert', 'erkennt Abweichungen vom Normalverhalten (findet Neues, mehr Fehlalarme).'], ['Fehlalarm (False Positive)', 'harmloser Verkehr wird gemeldet – z. B. der eigene Schwachstellenscanner.'], ['Übersehen (False Negative)', 'ein Angriff wird nicht erkannt – gefährlicher!'], ['Platzierung', 'Ein IDS sieht nur Verkehr, der an ihm vorbeikommt. Für das LAN braucht es weitere Sensoren oder Agents.']])),
    c('SIEM und SOC', ul([['Log-Quellen', 'Server, Clients (Agent), Firewall (Syslog), Switches, IDS, EDR.'], ['Normalisieren', 'unterschiedliche Formate in eine einheitliche Form bringen.'], ['Korrelieren', 'Ereignisse verknüpfen: „5 Fehlanmeldungen in 10 Minuten von einer IP“.'], ['Alarmieren und Triage', 'Alarme sichten, einstufen, Vorfall eröffnen.'], ['SOC', 'Security Operations Center – das Team, das rund um die Uhr überwacht.'], ['Kennzahlen', 'MTTD (Zeit bis zur Erkennung) und MTTR (Zeit bis zur Behebung).']])),
    c('Virenschutz, EDR, XDR', ul([['Virenschutz', 'vergleicht Dateien mit bekannten Signaturen.'], ['EDR', 'beobachtet Verhalten (Word startet PowerShell, Zugriff auf LSASS, Massenverschlüsselung), kann Prozesse beenden und Geräte isolieren.'], ['XDR', 'verbindet EDR, Netz, E-Mail und Cloud zu einem Gesamtbild.']])),
    c('Härtung (Auswahl)', ul(['Nur nötige Dienste und Ports, Updates zeitnah einspielen', 'Starke Kennwörter, Kontosperrung, MFA – vor allem für Admins und Fernzugriff', 'Admin-Tiering: Domänen-Admins nur an Servern/Admin-PCs, LAPS für lokale Admins', 'Netzsegmentierung (Gäste, Medizingeräte, Verwaltung, DMZ), Egress-Filter', 'Switch-Schutz: Port Security, DHCP Snooping, Dynamic ARP Inspection, 802.1X', 'Office-Makros aus dem Internet blockieren, Schulung gegen Phishing', 'Knappe NTFS-Rechte (Prinzip der minimalen Rechte)', 'Backups nach 3-2-1, regelmäßig Wiederherstellung testen'])),
    c('Incident Response (NIST SP 800-61)', el('ol', { class: 'small' }, ['Vorbereitung – Notfallplan, Kontakte, Werkzeuge, Übungen', 'Erkennung und Analyse – Alarme bewerten, Umfang feststellen', 'Eindämmung – isolieren, Ports abschalten, Konten sperren', 'Beseitigung – Schadsoftware entfernen, Lücke schließen, Kennwörter ändern', 'Wiederherstellung – Backup, Systeme prüfen und freigeben', 'Nachbereitung – Lessons Learned, Bericht, Maßnahmen'].map(x => el('li', {}, x))), p('Beweise sichern, bevor man aufräumt (Protokolle, Speicherabbild) – sonst lässt sich der Weg des Angreifers nicht mehr nachvollziehen.', 'small muted')),
    c('BSI IT-Grundschutz und ISO 27001', ul([['IT-Grundschutz', 'Methode des BSI: Schutzbedarf feststellen, Bausteine zuordnen, Anforderungen prüfen (Grundschutz-Check), bei hohem Schutzbedarf Risikoanalyse.'], ['ISO/IEC 27001', 'internationale Norm für ein ISMS: Risiken steuern, Maßnahmen aus Anhang A auswählen (Erklärung zur Anwendbarkeit), ständig verbessern (PDCA).'], ['Zusammenhang', 'Wer IT-Grundschutz umsetzt, erfüllt die ISO 27001 weitgehend – das BSI zertifiziert „ISO 27001 auf der Basis von IT-Grundschutz“.']]), el('button', { class: 'linkbtn', onclick: () => { U.tab = active() ? 'isms' : 'wissen'; if (!active()) toast('Erst das Sicherheits-Szenario laden.'); renderSec(); } }, '→ Reiter ISMS & Grundschutz')),
    c('Recht und Meldepflichten', ul([['DSGVO Art. 33', 'Datenpanne binnen 72 Stunden an die Aufsichtsbehörde melden.'], ['DSGVO Art. 34', 'bei hohem Risiko die Betroffenen informieren.'], ['DSGVO Art. 9', 'Gesundheitsdaten sind besonders schützenswert.'], ['BSI-Gesetz / NIS-2', 'Krankenhäuser ab einer bestimmten Größe müssen erhebliche Vorfälle dem BSI melden und Sicherheitsmaßnahmen nachweisen.'], ['StGB §§ 202a–c, 303a/b', 'Ausspähen von Daten, Datenveränderung, Computersabotage sind strafbar.']])));
}

X.renderSec = renderSec;
X.SEC_EX = { EXS, REDEX, exStart, U };
window.addEventListener('hashchange', () => { if (location.hash === '#sicherheit') setTimeout(renderSec, 0); });
if (location.hash === '#sicherheit') setTimeout(renderSec, 0);
})();
