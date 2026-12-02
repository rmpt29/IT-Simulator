'use strict';
/* Klinik am Seepark – ISMS: BSI IT-Grundschutz (Schutzbedarf, Modellierung, Grundschutz-Check, Risikoanalyse nach 200-3)
   und ISO/IEC 27001 (Erklärung zur Anwendbarkeit). Reine Logik ohne Oberfläche – testbar mit gjs. */
const ISMS = (() => {
const N = NET;
const S = () => N.state();
const byName = n => N.byName(n);

function st() {
  const s = SEC.st();
  if (!s.isms) s.isms = { schutz: {}, check: {}, risk: {}, soa: {} };
  return s.isms;
}

/* ======================= Schutzbedarf ======================= */
const LV = ['normal', 'hoch', 'sehr hoch'];
const LV_TXT = {
  normal: 'Schadensauswirkungen sind begrenzt und überschaubar.',
  hoch: 'Schadensauswirkungen können beträchtlich sein.',
  'sehr hoch': 'Schadensauswirkungen können ein existenziell bedrohliches, katastrophales Ausmaß erreichen (z. B. Gefahr für Leib und Leben).',
};
const ZIELE = [['v', 'Vertraulichkeit'], ['i', 'Integrität'], ['a', 'Verfügbarkeit']];
/* Anwendungen (Geschäftsprozesse) der Klinik mit Musterlösung: ok = akzeptierte Stufen, why = Begründung */
const APPS = [
  { id: 'A1', name: 'Krankenhausinformationssystem (KIS) mit Patientenakte', sys: ['INTRA01', 'Clients'],
    ref: { v: { ok: ['hoch', 'sehr hoch'], why: 'Gesundheitsdaten (DSGVO Art. 9). Eine Veröffentlichung schadet den Patientinnen und Patienten und dem Ruf der Klinik erheblich.' },
      i: { ok: ['sehr hoch'], why: 'Falsche Medikation oder Allergien in der Akte können Leib und Leben gefährden.' },
      a: { ok: ['sehr hoch'], why: 'Ohne Patientenakte stehen Notaufnahme und Stationen still. Papier-Notbetrieb hält nur Stunden durch.' } } },
  { id: 'A2', name: 'Anmeldung und Benutzerverwaltung (Active Directory)', sys: ['DC01'],
    ref: { v: { ok: ['hoch', 'sehr hoch'], why: 'Kennwort-Hashes und Admin-Konten – wer sie hat, beherrscht das ganze Netz.' },
      i: { ok: ['hoch', 'sehr hoch'], why: 'Manipulierte Gruppen oder GPOs geben Angreifern Rechte auf allen Rechnern.' },
      a: { ok: ['hoch', 'sehr hoch'], why: 'Fällt der DC aus, kann sich niemand anmelden – auch nicht am KIS.' } } },
  { id: 'A3', name: 'Dateiablage der Stationen und Verwaltung (Freigaben)', sys: ['DC01', 'Clients'],
    ref: { v: { ok: ['hoch'], why: 'Arztbriefe, Dienstpläne, Personalunterlagen.' },
      i: { ok: ['hoch'], why: 'Veränderte Dokumente (z. B. Dienstplan) führen zu Fehlern, sind aber meist erkennbar.' },
      a: { ok: ['normal', 'hoch'], why: 'Ein Ausfall stört, die Patientenversorgung läuft über das KIS weiter.' } } },
  { id: 'A4', name: 'Öffentliche Webseite der Klinik', sys: ['WEB01'],
    ref: { v: { ok: ['normal'], why: 'Enthält nur öffentliche Informationen – solange keine Datenbank mit Patientendaten angebunden ist.' },
      i: { ok: ['hoch'], why: 'Eine manipulierte Seite (falsche Notrufnummern, Schadcode) schadet Ruf und Besuchern.' },
      a: { ok: ['normal'], why: 'Ein Ausfall ist ärgerlich, aber für die Versorgung unkritisch.' } } },
  { id: 'A5', name: 'Drucken auf den Stationen', sys: ['Drucker', 'Clients'],
    ref: { v: { ok: ['normal', 'hoch'], why: 'In der Druckerablage liegen Befunde und Arztbriefe offen.' },
      i: { ok: ['normal'], why: 'Fehldrucke fallen sofort auf.' },
      a: { ok: ['normal'], why: 'Andere Drucker können einspringen.' } } },
  { id: 'A6', name: 'Protokollierung und Überwachung (SIEM)', sys: ['SIEM01'],
    ref: { v: { ok: ['hoch'], why: 'Protokolle enthalten Benutzernamen, IP-Adressen und Zugriffe auf Patientenakten.' },
      i: { ok: ['hoch', 'sehr hoch'], why: 'Protokolle sind Beweismittel – Angreifer löschen gern ihre Spuren.' },
      a: { ok: ['normal', 'hoch'], why: 'Ein kurzer Ausfall gefährdet die Versorgung nicht, aber Angriffe bleiben in der Zeit unbemerkt.' } } },
];
/* Zielobjekte der Strukturanalyse (IT-Systeme, Netz). Der Schutzbedarf wird nach dem Maximumprinzip von den Anwendungen geerbt. */
const SYSTEMS = [
  { id: 'S1', name: 'DC01', what: 'Domänencontroller (Windows Server)', bs: ['SYS.1.1', 'SYS.1.2.3', 'APP.2.2'] },
  { id: 'S2', name: 'INTRA01', what: 'Server für KIS und Intranet', bs: ['SYS.1.1', 'SYS.1.2.3'] },
  { id: 'S3', name: 'WEB01', what: 'Webserver in der DMZ', bs: ['SYS.1.1', 'APP.3.1', 'APP.3.2'] },
  { id: 'S4', name: 'SIEM01', what: 'Protokollserver', bs: ['SYS.1.1', 'OPS.1.1.5', 'DER.1'] },
  { id: 'S5', name: 'Clients', what: 'Arbeitsplätze CL-… (Gruppe)', bs: ['SYS.2.1', 'SYS.2.2.3', 'APP.1.1'], note: 'Verteilungseffekt: Fällt ein einzelner Arbeitsplatz aus, kann man an einen anderen wechseln. Die Verfügbarkeit eines einzelnen Clients darf deshalb niedriger eingestuft werden – mit Begründung.' },
  { id: 'S6', name: 'Drucker', what: 'Stationsdrucker (Gruppe)', bs: ['SYS.4.1'] },
  { id: 'S7', name: 'FW-01', what: 'Firewall zwischen Internet, LAN, Haus B und DMZ', bs: ['NET.3.2'], all: true, note: 'Über die Firewall laufen alle Anwendungen, die das Netz nutzen. Sie erbt deshalb das Maximum.' },
  { id: 'S8', name: 'Switches', what: 'SW-HAUS-A, SW-HAUS-B, SW-DMZ', bs: ['NET.3.1'], all: true },
  { id: 'S9', name: 'Netz', what: 'Gesamtes Kliniknetz', bs: ['NET.1.1'], all: true },
];
const rank = l => LV.indexOf(l);
function inherit(sys, which = 'own') {
  const sb = st().schutz, out = {};
  ZIELE.forEach(([z]) => {
    let best = -1, from = [];
    APPS.filter(a => sys.all || a.sys.includes(sys.name)).forEach(a => {
      const v = which === 'ref' ? a.ref[z].ok[a.ref[z].ok.length - 1] : sb[a.id + z];
      const r = rank(v); if (r < 0) return;
      if (r > best) { best = r; from = [a.id]; } else if (r === best) from.push(a.id);
    });
    out[z] = { lv: best < 0 ? '' : LV[best], from };
  });
  return out;
}
function schutzCheck() {
  const sb = st().schutz, res = [];
  APPS.forEach(a => ZIELE.forEach(([z, zn]) => { const v = sb[a.id + z]; res.push({ app: a, z, zn, v, ok: !!v && a.ref[z].ok.includes(v), set: !!v }); }));
  return res;
}

/* ======================= Modellierung und IT-Grundschutz-Check ======================= */
/* Bausteine aus dem IT-Grundschutz-Kompendium (Auswahl). Die Anforderungen sind gekürzt und vereinfacht;
   Stufe B = Basis-Anforderung, S = Standard-Anforderung, H = Anforderung bei erhöhtem Schutzbedarf. */
const SCHICHTEN = [
  ['ISMS', 'Sicherheitsmanagement'], ['ORP', 'Organisation und Personal'], ['CON', 'Konzepte und Vorgehensweisen'], ['OPS', 'Betrieb'],
  ['DER', 'Detektion und Reaktion'], ['APP', 'Anwendungen'], ['SYS', 'IT-Systeme'], ['IND', 'Industrielle IT'], ['NET', 'Netze und Kommunikation'], ['INF', 'Infrastruktur'],
];
const clinicHosts = () => S().devices.filter(d => (d.type === 'pc' || d.type === 'server') && SEC.isClinic(d));
const share = (list, f) => { const n = list.filter(f).length; return { st: !list.length ? 'nein' : n === list.length ? 'ja' : n ? 'teilweise' : 'nein', info: `${n} von ${list.length}` }; };
const yes = (b, info) => ({ st: b ? 'ja' : 'nein', info: info || '' });
const fw0 = () => SEC.firewalls()[0];
const ids0 = () => (fw0() ? SEC.idsOf(fw0()) : null) || {};
const dcS = () => SEC.hostSec(SEC.dcDev());

const BAUSTEINE = [
  { id: 'ISMS.1', name: 'Sicherheitsmanagement', obj: 'Gesamte Klinik', req: [
    { k: 'ISMS.1.a', lv: 'B', t: 'Die Leitung übernimmt die Gesamtverantwortung für die Informationssicherheit.' },
    { k: 'ISMS.1.b', lv: 'B', t: 'Eine oder ein Informationssicherheitsbeauftragte/r (ISB) ist benannt.' },
    { k: 'ISMS.1.c', lv: 'S', t: 'Eine Leitlinie zur Informationssicherheit ist geschrieben und bekannt gemacht.' },
  ] },
  { id: 'ORP.3', name: 'Sensibilisierung und Schulung zur Informationssicherheit', obj: 'Gesamte Klinik', req: [
    { k: 'ORP.3.a', lv: 'B', t: 'Alle Mitarbeitenden werden regelmäßig zu Phishing, Kennwörtern und Meldewegen geschult.' },
  ] },
  { id: 'ORP.4', name: 'Identitäts- und Berechtigungsmanagement', obj: 'Gesamte Klinik', req: [
    { k: 'ORP.4.a', lv: 'B', t: 'Keine schwachen oder bekannten Kennwörter.', auto: () => { const w = (SEC.dirOf()?.users || []).filter(u => u.weakPw); return yes(!w.length, w.length ? 'schwach: ' + w.map(u => u.sam).join(', ') : 'alle Kennwörter stark'); }, tab: 'endpunkte' },
    { k: 'ORP.4.b', lv: 'B', t: 'Fehlanmeldungen sind begrenzt (Kontosperrung per Richtlinie).', auto: () => { const t = SEC.lockoutThreshold(); return yes(t > 0 && t <= 10, t ? `Sperre nach ${t} Versuchen` : 'keine Kontosperrung'); }, tab: 'netz' },
    { k: 'ORP.4.c', lv: 'S', t: 'Mehr-Faktor-Authentisierung für Admins und Fernzugriff.', auto: () => yes(!!dcS().mfa), tab: 'netz' },
  ] },
  { id: 'CON.3', name: 'Datensicherungskonzept', obj: 'DC01, INTRA01', req: [
    { k: 'CON.3.a', lv: 'B', t: 'Daten werden regelmäßig (mindestens täglich) gesichert.', auto: () => { const s = SEC.st(), b = s.backups[s.backups.length - 1]; if (!b) return { st: 'nein', info: 'keine Sicherung' }; return s.clock - b.t <= 24 * 60 ? { st: 'ja', info: 'letzte: ' + b.label } : { st: 'teilweise', info: 'älter als 24 h' }; }, tab: 'netz' },
    { k: 'CON.3.b', lv: 'S', t: 'Die Wiederherstellung wird regelmäßig getestet.', auto: () => yes(SEC.st().restoreTest != null, SEC.st().restoreTest != null ? 'Wiederherstellung durchgeführt' : 'noch nie wiederhergestellt'), tab: 'netz' },
    { k: 'CON.3.c', lv: 'S', t: 'Eine Kopie der Sicherung liegt offline bzw. an einem anderen Ort (3-2-1-Regel).' },
  ] },
  { id: 'OPS.1.1.3', name: 'Patch- und Änderungsmanagement', obj: 'Alle IT-Systeme', req: [
    { k: 'OPS.1.1.3.a', lv: 'B', t: 'Sicherheitsupdates werden zeitnah eingespielt.', auto: () => { const v = clinicHosts().filter(d => d.sec?.vulnWeb); return yes(!v.length, v.length ? 'veraltet: ' + v.map(d => d.name).join(', ') : 'keine bekannte Lücke'); }, tab: 'netz' },
  ] },
  { id: 'OPS.1.1.4', name: 'Schutz vor Schadprogrammen', obj: 'Clients, Server', req: [
    { k: 'OPS.1.1.4.a', lv: 'B', t: 'Auf allen Clients und Servern läuft ein aktueller Virenschutz.', auto: () => share(clinicHosts(), d => SEC.hostSec(d).av), tab: 'endpunkte' },
    { k: 'OPS.1.1.4.b', lv: 'S', t: 'Verhaltensbasierte Erkennung (EDR) auf Arbeitsplätzen.', auto: () => share(clinicHosts().filter(d => d.type === 'pc'), d => SEC.hostSec(d).edr), tab: 'endpunkte' },
    { k: 'OPS.1.1.4.c', lv: 'B', t: 'Kein System ist mit Schadsoftware befallen (sonst: Vorfallbehandlung).', auto: () => { const i = clinicHosts().filter(d => d.sec?.infected); return yes(!i.length, i.length ? 'befallen: ' + i.map(d => d.name).join(', ') : 'nichts gefunden'); }, tab: 'endpunkte' },
  ] },
  { id: 'OPS.1.1.5', name: 'Protokollierung', obj: 'Server, Firewall, SIEM01', req: [
    { k: 'OPS.1.1.5.a', lv: 'B', t: 'Server und Firewall protokollieren sicherheitsrelevante Ereignisse zentral.', auto: () => { const srv = clinicHosts().filter(d => d.type === 'server' && d !== SEC.siemDev()); const a = srv.filter(d => SEC.hostSec(d).agent).length, f = !!fw0()?.fw.syslog; const ok = SEC.siemDev() && f && a === srv.length; return { st: ok ? 'ja' : (a || f) && SEC.siemDev() ? 'teilweise' : 'nein', info: `Server ${a}/${srv.length}, Firewall ${f ? 'ja' : 'nein'}` }; }, tab: 'siem' },
    { k: 'OPS.1.1.5.b', lv: 'S', t: 'Auch die Arbeitsplätze liefern Protokolle an das SIEM.', auto: () => share(clinicHosts().filter(d => d.type === 'pc'), d => SEC.hostSec(d).agent), tab: 'endpunkte' },
  ] },
  { id: 'DER.1', name: 'Detektion von sicherheitsrelevanten Ereignissen', obj: 'FW-01, SIEM01', req: [
    { k: 'DER.1.a', lv: 'B', t: 'Ereignisse werden ausgewertet: IDS am Übergang zum Internet ist aktiv.', auto: () => { const I = ids0(); return yes(!!I.on && !!I.ifaces?.[0], I.on ? 'IDS an' : 'IDS aus'); }, tab: 'ids' },
    { k: 'DER.1.b', lv: 'S', t: 'Auch interne Netze (LAN, Haus B, DMZ) werden überwacht.', auto: () => { const I = ids0(); const n = (I.ifaces || []).slice(1).filter(Boolean).length; return { st: I.on && n >= 3 ? 'ja' : I.on && n ? 'teilweise' : 'nein', info: `${I.on ? n : 0} interne Schnittstellen` }; }, tab: 'ids' },
    { k: 'DER.1.c', lv: 'H', t: 'Automatische Reaktion: kritische Angriffe werden verworfen (IPS).', auto: () => yes(!!ids0().on && ids0().mode === 'ips'), tab: 'ids' },
  ] },
  { id: 'DER.2.1', name: 'Behandlung von Sicherheitsvorfällen', obj: 'Gesamte Klinik', req: [
    { k: 'DER.2.1.a', lv: 'B', t: 'Ein Vorgehen bei Sicherheitsvorfällen ist festgelegt (Wer meldet wem? Wer entscheidet?).' },
    { k: 'DER.2.1.b', lv: 'B', t: 'Alarme werden zeitnah bewertet (keine unbearbeiteten Alarme).', auto: () => { const n = SEC.st().alerts.filter(a => a.status === 'neu').length; return yes(!n, n ? `${n} unbearbeitet` : 'alle bewertet'); }, tab: 'siem' },
    { k: 'DER.2.1.c', lv: 'S', t: 'Vorfälle werden dokumentiert und nachbereitet (Lessons Learned).', auto: () => { const r = SEC.st().report; const n = ['titel', 'wie', 'eind', 'lessons'].filter(k => String(r[k] || '').trim()).length; return { st: n === 4 ? 'ja' : n ? 'teilweise' : 'nein', info: `Vorfallbericht ${n}/4 Kernfelder` }; }, tab: 'bericht' },
  ] },
  { id: 'DER.4', name: 'Notfallmanagement (BSI-Standard 200-4)', obj: 'Gesamte Klinik', req: [
    { k: 'DER.4.a', lv: 'S', t: 'Es gibt ein Notfallhandbuch mit Wiederanlaufplänen und Papier-Notbetrieb für das KIS.' },
  ] },
  { id: 'APP.1.1', name: 'Office-Produkte', obj: 'Clients', req: [
    { k: 'APP.1.1.a', lv: 'S', t: 'Makros aus dem Internet sind per Richtlinie blockiert.', auto: () => { const dir = SEC.dirOf(); return yes(!!dir && dir.gpos.some(g => g.enabled && g.set.macroBlock?.on)); }, tab: 'netz' },
  ] },
  { id: 'APP.2.2', name: 'Active Directory Domain Services', obj: 'DC01', req: [
    { k: 'APP.2.2.a', lv: 'B', t: 'Admin-Konten werden nur auf Servern bzw. Admin-Arbeitsplätzen verwendet (Tiering).', auto: () => { const c = clinicHosts().filter(d => d.sec?.adminCache); return yes(!c.length || !!dcS().tiering, c.length && !dcS().tiering ? 'Admin-Anmeldung an ' + c.map(d => d.name).join(', ') : 'ok'); }, tab: 'netz' },
  ] },
  { id: 'APP.3.1', name: 'Webanwendungen und Webservices', obj: 'WEB01', req: [
    { k: 'APP.3.1.a', lv: 'B', t: 'Eingaben werden geprüft – keine SQL-Injection möglich.', auto: () => yes(!clinicHosts().some(d => d.sec?.vulnWeb)), tab: 'netz' },
    { k: 'APP.3.1.b', lv: 'H', t: 'Zusätzlicher Schutz vor Webangriffen (IPS-/WAF-Regel gegen SQL-Injection).', auto: () => { const I = ids0(); const r = (I.rules || []).find(x => x.on && /sid:\s*2000004/.test(x.text)); return yes(!!I.on && I.mode === 'ips' && !!r && /^drop/.test(r.text.trim())); }, tab: 'ids' },
  ] },
  { id: 'NET.1.1', name: 'Netzarchitektur und -design', obj: 'Netz', req: [
    { k: 'NET.1.1.a', lv: 'B', t: 'Aus dem Internet erreichbare Dienste stehen in einer eigenen Zone (DMZ).', auto: () => { const w = byName('WEB01'), dc = SEC.dcDev(); const ok = !!w && !!dc && String(N.firstIP(w)).split('.').slice(0, 3).join('.') !== String(N.firstIP(dc)).split('.').slice(0, 3).join('.'); return yes(ok, ok ? 'WEB01 getrennt vom LAN' : 'Webserver im LAN'); } },
    { k: 'NET.1.1.b', lv: 'S', t: 'Interne Segmente sind voneinander getrennt (Haus B darf nicht überallhin).', auto: () => { const fw = fw0(); const o = fw ? SEC.segOpen(fw) : []; return yes(!!fw && !o.length, o.length ? o.length + ' offene Segment-Regel(n)' : ''); }, tab: 'netz' },
    { k: 'NET.1.1.c', lv: 'S', t: 'Ausgehender Verkehr ist auf nötige Dienste beschränkt (Egress-Filter).', auto: () => { const fw = fw0(); return yes(!!fw && !SEC.egressOpen(fw)); }, tab: 'netz' },
  ] },
  { id: 'NET.3.1', name: 'Router und Switches', obj: 'Switches', req: [
    { k: 'NET.3.1.a', lv: 'B', t: 'Ungenutzte Netzwerkdosen und Switch-Ports sind deaktiviert.' },
    { k: 'NET.3.1.b', lv: 'S', t: 'DHCP Snooping und Dynamic ARP Inspection an den Access-Switches.', auto: () => share(S().devices.filter(d => d.type === 'switch' && SEC.isClinic(d)), d => { const h = SEC.hostSec(d); return h.dhcpSnoop && h.dai; }), tab: 'netz' },
  ] },
  { id: 'NET.3.2', name: 'Firewall', obj: 'FW-01', req: [
    { k: 'NET.3.2.a', lv: 'B', t: 'Von außen sind nur ausdrücklich benötigte Dienste erlaubt.', auto: () => { const fw = fw0(); const bad = fw ? fw.fw.rules.filter(r => r.iface === 0 && !r.disabled && r.action === 'pass' && r.proto === 'any' && (!r.dst || r.dst.type === 'any')) : []; return yes(!!fw && !bad.length, bad.length ? 'WAN: „alles erlauben“-Regel' : ''); } },
    { k: 'NET.3.2.b', lv: 'S', t: 'Die Protokolle der Firewall werden zentral ausgewertet.', auto: () => yes(!!fw0()?.fw.syslog && !!SEC.siemDev()), tab: 'ids' },
  ] },
  { id: 'INF.1', name: 'Allgemeines Gebäude', obj: 'Haus A, Haus B', req: [
    { k: 'INF.1.a', lv: 'B', t: 'Serverraum und Technikräume sind verschlossen, der Zutritt ist geregelt.' },
  ] },
];
const ALLREQ = BAUSTEINE.flatMap(b => b.req.map(r => ({ ...r, b })));
const STATUS = ['ja', 'teilweise', 'nein', 'entbehrlich'];
function reqStatus(r) {
  if (r.auto) { try { return { ...r.auto(), auto: true }; } catch (e) { return { st: 'nein', info: 'Fehler: ' + e.message, auto: true }; } }
  const c = st().check[r.k] || {};
  return { st: c.st || '', info: c.why || '', auto: false };
}
function quote(lv) {
  const list = ALLREQ.filter(r => !lv || lv.includes(r.lv)).map(r => reqStatus(r).st).filter(s => s !== 'entbehrlich');
  const pts = list.reduce((m, s) => m + (s === 'ja' ? 1 : s === 'teilweise' ? 0.5 : 0), 0);
  return { pct: list.length ? Math.round(pts / list.length * 100) : 0, ja: list.filter(s => s === 'ja').length, n: list.length, offen: list.filter(s => !s).length };
}

/* ======================= Risikoanalyse (BSI-Standard 200-3) ======================= */
const HAEUF = ['selten', 'mittel', 'häufig', 'sehr häufig'];
const SCHADEN = ['vernachlässigbar', 'begrenzt', 'beträchtlich', 'existenzbedrohend'];
const KAT = ['gering', 'mittel', 'hoch', 'sehr hoch'];
/* Beispiel-Risikomatrix nach BSI-Standard 200-3: MATRIX[schaden][häufigkeit] → Risikokategorie (Index in KAT) */
const MATRIX = [[0, 0, 0, 0], [0, 0, 1, 2], [0, 1, 2, 3], [1, 2, 3, 3]];
const OPTIONEN = [['', '– wählen –'], ['vermeiden', 'Vermeiden (Ursache beseitigen)'], ['reduzieren', 'Reduzieren (zusätzliche Maßnahmen)'], ['uebertragen', 'Übertragen (Versicherung, Dienstleister)'], ['akzeptieren', 'Akzeptieren (Leitung entscheidet)']];
const ok = k => reqStatus(ALLREQ.find(r => r.k === k)).st === 'ja';
const part = k => reqStatus(ALLREQ.find(r => r.k === k)).st === 'teilweise';
const lvl = (...good) => { const n = good.filter(Boolean).length, all = good.length; return n === all ? 0 : n >= all / 2 ? 1 : n ? 2 : 3; };
/* Elementare Gefährdungen (G 0.x) aus dem IT-Grundschutz-Kompendium mit Schätzung der Häufigkeit aus dem Zustand des Simulators */
const GEF = [
  { g: 'G 0.39', name: 'Schadprogramme (z. B. Ransomware)', obj: 'Clients, DC01, INTRA01', dmg: 3,
    freq: () => lvl(ok('OPS.1.1.4.a'), ok('OPS.1.1.4.b'), ok('APP.1.1.a'), ok('NET.1.1.c')), why: 'Virenschutz, EDR, Makro-Sperre, Egress-Filter' },
  { g: 'G 0.42', name: 'Social Engineering (Phishing)', obj: 'Mitarbeitende', dmg: 2,
    freq: () => Math.max(1, lvl(ok('ORP.3.a'), ok('APP.1.1.a'))), why: 'Schulung, Makro-Sperre (Phishing kommt immer wieder vor)' },
  { g: 'G 0.36', name: 'Identitätsdiebstahl (erbeutete Kennwörter)', obj: 'Active Directory', dmg: 3,
    freq: () => lvl(ok('ORP.4.a'), ok('ORP.4.b'), ok('ORP.4.c')), why: 'starke Kennwörter, Kontosperrung, MFA' },
  { g: 'G 0.30', name: 'Unberechtigte Nutzung oder Administration von Geräten und Systemen', obj: 'DC01, Clients', dmg: 3,
    freq: () => lvl(ok('APP.2.2.a'), ok('ORP.4.c'), ok('OPS.1.1.4.b')), why: 'Admin-Tiering, MFA, EDR' },
  { g: 'G 0.23', name: 'Unbefugtes Eindringen in IT-Systeme (Webangriff)', obj: 'WEB01', dmg: 2,
    freq: () => lvl(ok('OPS.1.1.3.a'), ok('APP.3.1.b') || ok('APP.3.1.a')), why: 'Updates, IPS-Regel' },
  { g: 'G 0.40', name: 'Verhinderung von Diensten (Denial of Service)', obj: 'WEB01, FW-01', dmg: 1,
    freq: () => ids0().on ? 1 : 2, why: 'IDS/IPS (gegen große Angriffe hilft nur der Provider)' },
  { g: 'G 0.43', name: 'Einspielen von Nachrichten (ARP-/DHCP-Spoofing)', obj: 'Switches, Clients', dmg: 2,
    freq: () => lvl(ok('NET.3.1.b'), ok('NET.3.1.a')), why: 'DHCP Snooping, DAI, Dosen abschalten' },
  { g: 'G 0.19', name: 'Offenlegung schützenswerter Informationen (Datenabfluss)', obj: 'KIS, Dateiablage', dmg: 3,
    freq: () => lvl(ok('NET.1.1.c'), ok('DER.1.b'), ok('OPS.1.1.5.b')), why: 'Egress-Filter, internes IDS, Protokolle' },
  { g: 'G 0.45', name: 'Datenverlust', obj: 'Dateiablage, KIS', dmg: 3,
    freq: () => 1, dmgLive: () => ok('CON.3.a') && ok('CON.3.b') ? 1 : ok('CON.3.a') || part('CON.3.a') ? 2 : 3, why: 'Datensicherung senkt die Schadenshöhe, nicht die Häufigkeit' },
];
function riskOf(g) {
  const r = st().risk[g.g] || {};
  const fSug = g.freq(), dSug = g.dmgLive ? g.dmgLive() : g.dmg;
  const f = r.f != null && r.f !== '' ? +r.f : fSug, d = r.d != null && r.d !== '' ? +r.d : dSug;
  return { f, d, fSug, dSug, kat: MATRIX[d][f], opt: r.opt || '', note: r.note || '' };
}

/* ======================= ISO/IEC 27001:2022 – Erklärung zur Anwendbarkeit (SoA) ======================= */
const ISO_KAP = [
  ['4', 'Kontext der Organisation', 'Wer hat welche Erwartungen (Patienten, Krankenkassen, Gesetzgeber)? Was gehört zum Geltungsbereich des ISMS?'],
  ['5', 'Führung', 'Die Leitung verantwortet das ISMS, gibt die Sicherheitspolitik vor und verteilt Rollen.'],
  ['6', 'Planung', 'Risiken beurteilen und behandeln, Sicherheitsziele festlegen, Erklärung zur Anwendbarkeit erstellen.'],
  ['7', 'Unterstützung', 'Ressourcen, Kompetenz, Bewusstsein, Kommunikation, dokumentierte Information.'],
  ['8', 'Betrieb', 'Maßnahmen umsetzen, Risikobeurteilung regelmäßig wiederholen.'],
  ['9', 'Bewertung der Leistung', 'Messen und überwachen, interne Audits, Managementbewertung.'],
  ['10', 'Verbesserung', 'Abweichungen korrigieren, ständige Verbesserung.'],
];
const ISO_THEMEN = [['5', 'Organisatorische Maßnahmen', 37], ['6', 'Personenbezogene Maßnahmen', 8], ['7', 'Physische Maßnahmen', 14], ['8', 'Technologische Maßnahmen', 34]];
/* Auswahl von Maßnahmen (Controls) aus Anhang A mit Bezug zu den Grundschutz-Anforderungen oben */
const CONTROLS = [
  { a: '5.1', t: 'Informationssicherheitsrichtlinien', gs: ['ISMS.1.a', 'ISMS.1.c'] },
  { a: '5.15', t: 'Zugangssteuerung', gs: ['ORP.4.b'] },
  { a: '5.17', t: 'Authentisierungsinformationen', gs: ['ORP.4.a'] },
  { a: '5.24', t: 'Planung und Vorbereitung des Managements von Informationssicherheitsvorfällen', gs: ['DER.2.1.a'] },
  { a: '5.26', t: 'Reaktion auf Informationssicherheitsvorfälle', gs: ['DER.2.1.b', 'OPS.1.1.4.c'] },
  { a: '5.27', t: 'Erkenntnisse aus Informationssicherheitsvorfällen', gs: ['DER.2.1.c'] },
  { a: '5.30', t: 'IKT-Bereitschaft für Business Continuity', gs: ['DER.4.a'] },
  { a: '6.3', t: 'Informationssicherheitsbewusstsein, -ausbildung und -schulung', gs: ['ORP.3.a'] },
  { a: '7.1', t: 'Physische Sicherheitsperimeter', gs: ['INF.1.a'] },
  { a: '8.2', t: 'Privilegierte Zugangsrechte', gs: ['APP.2.2.a'] },
  { a: '8.5', t: 'Sichere Authentisierung', gs: ['ORP.4.b', 'ORP.4.c'] },
  { a: '8.7', t: 'Schutz gegen Schadsoftware', gs: ['OPS.1.1.4.a', 'OPS.1.1.4.b', 'APP.1.1.a'] },
  { a: '8.8', t: 'Handhabung von technischen Schwachstellen', gs: ['OPS.1.1.3.a'] },
  { a: '8.13', t: 'Sicherung von Information', gs: ['CON.3.a', 'CON.3.b', 'CON.3.c'] },
  { a: '8.15', t: 'Protokollierung', gs: ['OPS.1.1.5.a', 'OPS.1.1.5.b'] },
  { a: '8.16', t: 'Überwachung von Aktivitäten', gs: ['DER.1.a', 'DER.1.b', 'NET.3.2.b'] },
  { a: '8.20', t: 'Netzwerksicherheit', gs: ['NET.3.1.a', 'NET.3.1.b', 'NET.3.2.a'] },
  { a: '8.22', t: 'Trennung von Netzwerken', gs: ['NET.1.1.a', 'NET.1.1.b', 'NET.1.1.c'] },
  { a: '8.28', t: 'Sichere Codierung', gs: ['APP.3.1.a'] },
];
function controlStatus(c) {
  const s = c.gs.map(k => reqStatus(ALLREQ.find(r => r.k === k)).st).filter(x => x !== 'entbehrlich');
  if (!s.length) return 'entbehrlich';
  if (s.some(x => !x)) return s.every(x => !x) ? '' : s.some(x => x === 'ja' || x === 'teilweise') ? 'teilweise' : '';
  return s.every(x => x === 'ja') ? 'ja' : s.some(x => x === 'ja' || x === 'teilweise') ? 'teilweise' : 'nein';
}

return { st, LV, LV_TXT, ZIELE, APPS, SYSTEMS, inherit, schutzCheck, SCHICHTEN, BAUSTEINE, ALLREQ, STATUS, reqStatus, quote,
  HAEUF, SCHADEN, KAT, MATRIX, OPTIONEN, GEF, riskOf, ISO_KAP, ISO_THEMEN, CONTROLS, controlStatus };
})();
if (typeof window !== 'undefined') window.ISMS = ISMS;
