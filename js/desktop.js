'use strict';
/* Klinik am Seepark – simulierte Windows-Server-Verwaltung (Server-Manager, AD, GPO, DNS, DHCP, Datenträger, Freigaben, Druck) */
(() => {
const X = window.SEEPARK;
const { el, toast } = X;
const $ = (s, r = document) => r.querySelector(s);

/* ---------- kleine Symbole ---------- */
const IC = {
  domain: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="#0e7490" stroke-width="1.5"/><path d="M2 8h12M8 2c2.2 2 2.2 10 0 12M8 2c-2.2 2-2.2 10 0 12" fill="none" stroke="#0e7490" stroke-width="1.1"/></svg>',
  ou: '<svg viewBox="0 0 16 16"><path d="M1.5 3.5h5l1.5 1.5h6.5v8.5h-13z" fill="#f6c768" stroke="#b7862a"/><rect x="8.5" y="8" width="5.5" height="4.5" rx="1" fill="#0e7490"/></svg>',
  folder: '<svg viewBox="0 0 16 16"><path d="M1.5 3.5h5l1.5 1.5h6.5v8.5h-13z" fill="#f6c768" stroke="#b7862a"/></svg>',
  user: '<svg viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#3b82f6"/><path d="M2.5 14.5c0-3.2 2.5-5.3 5.5-5.3s5.5 2.1 5.5 5.3z" fill="#3b82f6"/></svg>',
  userOff: '<svg viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#94a3b8"/><path d="M2.5 14.5c0-3.2 2.5-5.3 5.5-5.3s5.5 2.1 5.5 5.3z" fill="#94a3b8"/><path d="M10 10l5 5M15 10l-5 5" stroke="#dc2626" stroke-width="1.8"/></svg>',
  group: '<svg viewBox="0 0 16 16"><circle cx="5.5" cy="5.5" r="2.5" fill="#16a34a"/><circle cx="11" cy="5" r="2.3" fill="#22c55e"/><path d="M0.8 14c0-2.8 2.1-4.6 4.7-4.6s4.7 1.8 4.7 4.6z" fill="#16a34a"/><path d="M9 13.6c.2-2.2 1.2-4.2 3.5-4.2 2 0 3.3 1.6 3.3 4.2z" fill="#22c55e"/></svg>',
  computer: '<svg viewBox="0 0 16 16"><rect x="1.5" y="2" width="13" height="9" rx="1" fill="#e2e8f0" stroke="#475569"/><path d="M6 14h4M8 11v3" stroke="#475569" stroke-width="1.5"/></svg>',
  gpo: '<svg viewBox="0 0 16 16"><rect x="2.5" y="1.5" width="11" height="13" rx="1.5" fill="#fff" stroke="#64748b"/><path d="M5 5h6M5 8h6M5 11h4" stroke="#0e7490" stroke-width="1.3"/></svg>',
  link: '<svg viewBox="0 0 16 16"><rect x="2.5" y="1.5" width="11" height="13" rx="1.5" fill="#fff" stroke="#64748b"/><path d="M5 5h6M5 8h4" stroke="#0e7490" stroke-width="1.3"/><path d="M8 13.5l3-3m0 0h-2.5m2.5 0V13" stroke="#ea580c" stroke-width="1.5" fill="none"/></svg>',
  server: '<svg viewBox="0 0 16 16"><rect x="4" y="1.5" width="8" height="13" rx="1" fill="#475569"/><path d="M5.5 4h5M5.5 6.5h5" stroke="#fff"/><circle cx="8" cy="11" r="1" fill="#fff"/></svg>',
  zone: '<svg viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="#ccfbf1" stroke="#0d9488"/><path d="M4 6h8M4 9h8" stroke="#0d9488"/></svg>',
  record: '<svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" rx="1.5" fill="#fff" stroke="#0d9488"/><path d="M4.5 8h7" stroke="#0d9488" stroke-width="1.5"/></svg>',
  scope: '<svg viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="#fef3c7" stroke="#d97706"/><path d="M4 8h8" stroke="#d97706" stroke-width="1.5"/></svg>',
  printer: '<svg viewBox="0 0 16 16"><rect x="4" y="1.5" width="8" height="4" fill="#fff" stroke="#7c3aed"/><rect x="1.5" y="5.5" width="13" height="6" rx="1" fill="#ddd6fe" stroke="#7c3aed"/><rect x="4" y="9.5" width="8" height="5" fill="#fff" stroke="#7c3aed"/></svg>',
  disk: '<svg viewBox="0 0 16 16"><rect x="1.5" y="4" width="13" height="8" rx="1.5" fill="#e2e8f0" stroke="#475569"/><circle cx="12" cy="8" r="1" fill="#16a34a"/></svg>',
  share: '<svg viewBox="0 0 16 16"><path d="M1.5 3.5h5l1.5 1.5h6.5v8.5h-13z" fill="#f6c768" stroke="#b7862a"/><circle cx="5" cy="12" r="2.6" fill="#2563eb"/><path d="M4 12h2M5 11v2" stroke="#fff"/></svg>',
  gear: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.5" fill="none" stroke="#64748b" stroke-width="1.6"/><path d="M8 1.5v2.5M8 12v2.5M1.5 8H4M12 8h2.5M3.4 3.4l1.8 1.8M10.8 10.8l1.8 1.8M3.4 12.6l1.8-1.8M10.8 5.2l1.8-1.8" stroke="#64748b" stroke-width="1.6"/></svg>',
  flag: '<svg viewBox="0 0 16 16"><path d="M3 15V2" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 2.5h9l-2 3 2 3h-9z" fill="currentColor"/></svg>',
};
const ico = k => el('span', { class: 'ico', html: IC[k] || '' });

/* ---------- Grundbausteine ---------- */
let W = null; // Zustand des offenen Server-Fensters
const S = () => NET.state();
const dev = () => W && NET.byId(W.id);
function commit(msg) { X.changed(false); renderTool(); if (msg) toast(msg); }
function btn(label, onclick, o = {}) { return el('button', { class: (o.primary ? 'primary ' : '') + (o.danger ? 'danger ' : '') + (o.cls || ''), disabled: !!o.disabled, title: o.title || false, onclick: o.disabled ? null : onclick }, label); }
function toolbar(...b) { return el('div', { class: 'mmc-tb' }, ...b.filter(Boolean)); }
function head(title, sub) { return el('div', { class: 'mmc-head' }, el('h3', {}, title), sub ? el('span', { class: 'muted small' }, sub) : null); }
function tree(nodes, sel, onSel) {
  const mk = list => el('ul', {}, list.map(n => el('li', {},
    el('div', { class: 'tn' + (n.id === sel ? ' sel' : ''), onclick: () => onSel(n.id) }, ico(n.icon), el('span', {}, n.label), n.badge ? el('span', { class: 'tbadge ' + (n.badgeCls || '') }, n.badge) : null),
    n.children && n.children.length ? mk(n.children) : null)));
  return el('div', { class: 'mmc-treebox' }, mk(nodes));
}
function table(cols, rows, o = {}) {
  if (!rows.length) return el('p', { class: 'muted small pad' }, o.empty || 'Keine Einträge.');
  return el('div', { class: 'mmc-tablewrap' }, el('table', { class: 'mmc-table' },
    el('thead', {}, el('tr', {}, cols.map(c => el('th', {}, c)))),
    el('tbody', {}, rows.map(r => el('tr', { class: (o.sel && o.sel === r.id ? 'sel ' : '') + (r.cls || ''), onclick: () => o.onSelect && o.onSelect(r.id), ondblclick: () => o.onOpen && o.onOpen(r.id) },
      r.cells.map((c, i) => el('td', {}, i === 0 && r.icon ? ico(r.icon) : null, c)))))));
}
function split(left, right) { return el('div', { class: 'mmc' }, el('div', { class: 'mmc-tree' }, left), el('div', { class: 'mmc-main' }, right)); }
function tabs(list, cur, onSel) { return el('div', { class: 'tabs' }, list.map(([k, l]) => el('button', { class: cur === k ? 'active' : '', onclick: () => onSel(k) }, l))); }

/* Dialoge */
const stack = [];
function dialog(title, body, buttons, o = {}) {
  const back = el('div', { class: 'dlg-back' });
  const box = el('div', { class: 'dlg' + (o.wide ? ' wide' : '') + (o.xwide ? ' xwide' : '') });
  const close = () => { back.remove(); stack.splice(stack.indexOf(close), 1); if (o.onClose) o.onClose(); };
  const foot = el('div', { class: 'dlg-foot' });
  const setButtons = bs => { foot.innerHTML = ''; bs.forEach(b => foot.append(btn(b.label, () => { if (b.action && b.action() === false) return; close(); }, b))); };
  setButtons(buttons || [{ label: 'OK', primary: true }]);
  box.append(el('div', { class: 'dlg-head' }, el('b', {}, title), el('button', { class: 'x', title: 'Schließen', onclick: close }, '✕')), el('div', { class: 'dlg-body' }, body), foot);
  back.append(box); document.body.append(back); stack.push(close);
  const first = box.querySelector('input:not([type=checkbox]):not([type=radio]), select'); if (first) setTimeout(() => first.focus(), 0);
  return { close, box, setButtons, body: box.querySelector('.dlg-body') };
}
const alertBox = (title, text) => dialog(title, el('p', {}, text), [{ label: 'OK', primary: true }]);
function confirmBox(title, text, yes, label = 'Ja') { dialog(title, el('p', {}, text), [{ label, primary: true, danger: true, action: yes }, { label: 'Nein' }]); }

/* Formularfelder, an ein Zustandsobjekt gebunden */
const F = {
  text(label, st, key, o = {}) {
    const i = el('input', { type: o.pw ? 'password' : 'text', value: st[key] ?? '', placeholder: o.placeholder || '', disabled: !!o.disabled, autocomplete: 'off', spellcheck: 'false' });
    i.addEventListener('input', () => { st[key] = i.value; o.onInput && o.onInput(i.value); });
    return el('label', { class: 'fld' }, el('span', {}, label), i, o.hint ? el('small', { class: 'muted tiny' }, o.hint) : null);
  },
  check(label, st, key, o = {}) {
    const c = el('input', { type: 'checkbox', checked: !!st[key], disabled: !!o.disabled });
    c.addEventListener('change', () => { st[key] = c.checked; o.onChange && o.onChange(c.checked); });
    return el('label', { class: 'chk' }, c, label);
  },
  radio(st, key, opts, o = {}) {
    const name = 'r' + Math.random().toString(36).slice(2);
    return el('div', { class: 'radios' }, opts.map(([v, l, dis]) => {
      const r = el('input', { type: 'radio', name, checked: st[key] === v, disabled: !!dis });
      r.addEventListener('change', () => { st[key] = v; o.onChange && o.onChange(v); });
      return el('label', { class: 'chk' + (dis ? ' muted' : '') }, r, l);
    }));
  },
  select(label, st, key, opts, o = {}) {
    const s = el('select', {}, opts.map(([v, l]) => el('option', { value: v, selected: st[key] === v }, l)));
    s.addEventListener('change', () => { st[key] = s.value; o.onChange && o.onChange(s.value); });
    return el('label', { class: 'fld' }, el('span', {}, label), s);
  },
};

/* Assistent */
function wizard(title, steps, finish, o = {}) {
  const st = o.state || {};
  let i = 0;
  const side = el('ol', { class: 'wiz-steps' }), content = el('div', { class: 'wiz-content' }), err = el('div', { class: 'wiz-err' });
  const d = dialog(title, el('div', { class: 'wiz' }, side, el('div', {}, content, err)), [], { wide: true });
  const active = () => steps.filter(s => !s.skip || !s.skip(st));
  const show = () => {
    const list = active(); const s = list[i];
    side.innerHTML = ''; list.forEach((x, k) => side.append(el('li', { class: k === i ? 'cur' : k < i ? 'done' : '' }, x.name)));
    content.innerHTML = ''; err.textContent = '';
    content.append(el('h4', {}, s.title || s.name)); s.render(content, st);
    const last = i === list.length - 1;
    d.setButtons([
      { label: '< Zurück', disabled: i === 0, action: () => { i--; show(); return false; } },
      { label: last ? (o.finishLabel || 'Fertig stellen') : 'Weiter >', primary: true, action: () => {
        const e = s.check && s.check(st); if (e) { err.textContent = e; return false; }
        if (!last) { i++; show(); return false; }
        content.innerHTML = ''; side.querySelectorAll('li').forEach(li => li.className = 'done');
        finish(st, content, d);
        return false;
      } },
      { label: 'Abbrechen' },
    ]);
  };
  show();
  return d;
}
function progress(box, text, done, ms = 1400) {
  const bar = el('div', { class: 'pbar' }, el('div'));
  box.append(el('p', {}, text), bar);
  requestAnimationFrame(() => { bar.firstChild.style.transition = `width ${ms}ms ease`; bar.firstChild.style.width = '100%'; });
  setTimeout(done, ms + 80);
}

/* Benutzer- oder Gruppenauswahl */
function pickPrincipal(dir, onPick, o = {}) {
  const st = { q: '' };
  const items = [];
  if (o.specials !== false) NET.SPECIALS.forEach(n => items.push({ n, k: 'special', icon: 'group' }));
  if (dir) {
    dir.groups.filter(g => o.implicit !== false || !g.implicit).forEach(g => items.push({ n: g.name, k: 'Gruppe', icon: 'group' }));
    if (o.users !== false) dir.users.forEach(u => items.push({ n: u.sam, k: `Benutzer · ${u.display}`, icon: 'user' }));
  }
  let sel = null;
  const list = el('div', { class: 'pick-list' });
  const draw = () => {
    list.innerHTML = '';
    items.filter(x => (x.n + x.k).toLowerCase().includes(st.q.toLowerCase())).filter(x => !(o.exclude || []).includes(x.n)).forEach(x => list.append(
      el('div', { class: 'pick' + (sel === x.n ? ' sel' : ''), onclick: () => { sel = x.n; draw(); }, ondblclick: () => { onPick(x.n); d.close(); } }, ico(x.icon), el('b', {}, x.n), el('span', { class: 'muted tiny' }, x.k === 'special' ? 'integrierte Gruppe' : x.k))));
  };
  const d = dialog(o.title || 'Benutzer oder Gruppen auswählen', el('div', {}, F.text('Namen eingeben (Suche)', st, 'q', { onInput: draw }), list), [
    { label: 'OK', primary: true, action: () => { if (!sel) { toast('Bitte einen Eintrag auswählen.', true); return false; } onPick(sel); } }, { label: 'Abbrechen' }]);
  draw();
}

/* ---------- Fenster ---------- */
const TOOLS = [
  { id: 'sm', name: 'Server-Manager', icon: 'gear' },
  { id: 'aduc', name: 'AD-Benutzer und -Computer', icon: 'user', need: 'tools-adds' },
  { id: 'gpmc', name: 'Gruppenrichtlinien­verwaltung', icon: 'gpo', need: 'gpmc' },
  { id: 'dns', name: 'DNS-Manager', icon: 'zone', need: 'tools-dns' },
  { id: 'dhcp', name: 'DHCP', icon: 'scope', need: 'tools-dhcp' },
  { id: 'disk', name: 'Datenträger­verwaltung', icon: 'disk' },
  { id: 'files', name: 'Explorer: Ordner, Freigaben, Rechte', icon: 'share' },
  { id: 'print', name: 'Druckverwaltung', icon: 'printer', need: 'tools-print' },
  { id: 'iis', name: 'IIS-Manager', icon: 'server', role: 'web' },
];
const toolAvail = (d, t) => (!t.need || d.features.includes(t.need)) && (!t.role || d.services[t.role].on);
function openServer(d, tool) {
  if (!d || d.type !== 'server') return;
  W = { id: d.id, tool: tool || 'sm', sm: 'dash' };
  let ov = $('#srv-overlay');
  if (!ov) {
    ov = el('div', { id: 'srv-overlay', class: 'srv-overlay' });
    document.body.append(ov);
  }
  ov.hidden = false; $('#srv-mini')?.remove();
  renderWin();
}
function closeServer() { $('#srv-overlay')?.remove(); $('#srv-mini')?.remove(); W = null; X.renderInspector(); }
function minimize() {
  const d = dev(); $('#srv-overlay').hidden = true;
  $('#srv-mini')?.remove();
  document.body.append(el('button', { id: 'srv-mini', class: 'srv-mini primary', onclick: () => { $('#srv-overlay').hidden = false; $('#srv-mini').remove(); renderWin(); } }, ico('server'), ` ${d.name} – Serververwaltung öffnen`));
}
function adminLabel(d) { return d.services.adds.promoted ? `${d.services.adds.netbios}\\Administrator` : d.domain ? `${NET.netbiosOf(d.domain)}\\adm.l.schulz` : `${d.name}\\Administrator`; }
function renderWin() {
  const d = dev(); if (!d) { closeServer(); return; }
  const ov = $('#srv-overlay'); ov.innerHTML = '';
  const nav = el('nav', { class: 'srv-nav' });
  TOOLS.forEach(t => {
    const ok = toolAvail(d, t);
    nav.append(el('button', { class: (W.tool === t.id ? 'active ' : '') + (ok ? '' : 'off'), title: ok ? t.name : `${t.name} – nicht installiert (Rollen und Features hinzufügen)`, onclick: () => { if (!ok) { toast(`${t.name.replace('\u00ad', '')} ist nicht installiert. Installiere die Rolle bzw. die Verwaltungstools über den Server-Manager.`, true); return; } W.tool = t.id; renderWin(); } }, ico(t.icon), el('span', {}, t.name)));
  });
  nav.append(el('div', { class: 'srv-nav-foot muted tiny' }, 'Tipp: Die Konsole des Servers (rechts im Labor) kennt icacls, net share, dcdiag.'));
  const main = el('section', { class: 'srv-main', id: 'srv-main' });
  ov.append(el('div', { class: 'srv-win' },
    el('header', { class: 'srv-title' }, ico('server'), el('b', {}, d.name), el('span', { class: 'muted small' }, `${NET.firstIP(d) || 'keine IP'} · angemeldet als ${adminLabel(d)}`),
      el('span', { style: 'flex:1' }), btn('Minimieren', minimize, { title: 'Fenster verkleinern, um die Pakete im Labor zu sehen' }), btn('✕', closeServer, { title: 'Schließen', cls: 'x' })),
    el('div', { class: 'srv-body' }, nav, main)));
  renderTool();
}
function renderTool() {
  const d = dev(), main = $('#srv-main'); if (!d || !main) return;
  const t = TOOLS.find(x => x.id === W.tool);
  if (!toolAvail(d, t)) W.tool = 'sm';
  const scroll = main.querySelector('.mmc-main')?.scrollTop || 0;
  main.innerHTML = '';
  ({ sm: toolSM, aduc: toolADUC, gpmc: toolGPMC, dns: toolDNS, dhcp: toolDHCP, disk: toolDisk, files: toolFiles, print: toolPrint, iis: toolIIS })[W.tool](main, d);
  const m = main.querySelector('.mmc-main'); if (m) m.scrollTop = scroll;
  $$('.srv-nav button').forEach((b, i) => { b.classList.toggle('active', TOOLS[i].id === W.tool); b.classList.toggle('off', !toolAvail(d, TOOLS[i])); });
}
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ======================= SERVER-MANAGER ======================= */
const ROLE_LIST = [
  { k: 'adcs', other: true, name: 'Active Directory-Zertifikatdienste', desc: 'Stellt eine Zertifizierungsstelle (PKI) bereit. Für die Aufgabe nicht nötig.' },
  { k: 'adds', name: 'Active Directory-Domänendienste', tools: ['gpmc', 'tools-adds'], toolNames: ['Gruppenrichtlinienverwaltung', 'Remoteserver-Verwaltungstools › AD DS- und AD LDS-Tools'], desc: 'Speichert Benutzer, Gruppen und Computer zentral und ermöglicht die Anmeldung an der Domäne. Nach der Installation muss der Server noch zum Domänencontroller heraufgestuft werden.' },
  { k: 'dhcp', name: 'DHCP-Server', tools: ['tools-dhcp'], toolNames: ['Remoteserver-Verwaltungstools › DHCP-Server-Tools'], desc: 'Verteilt IP-Adressen, Gateway und DNS-Server automatisch an die Clients. In einer Domäne muss der DHCP-Server autorisiert werden.', static: true },
  { k: 'dns', name: 'DNS-Server', tools: ['tools-dns'], toolNames: ['Remoteserver-Verwaltungstools › DNS-Server-Tools'], desc: 'Übersetzt Namen in IP-Adressen. Active Directory braucht DNS. Beim Heraufstufen zum ersten Domänencontroller wird DNS automatisch mitinstalliert.', static: true },
  { k: 'file', name: 'Datei-/Speicherdienste › Dateiserver', desc: 'Stellt freigegebene Ordner bereit (SMB). Wird spätestens beim ersten Freigeben eines Ordners automatisch installiert.' },
  { k: 'fsrm', name: 'Datei-/Speicherdienste › Ressourcen-Manager für Dateiserver', tools: [], toolNames: ['Ressourcen-Manager-Tools für Dateiserver'], desc: 'Kontingente, Dateiprüfungen und Speicherberichte (optional an Tag 3).' },
  { k: 'print', name: 'Druck- und Dokumentdienste › Druckserver', tools: ['tools-print'], toolNames: ['Remoteserver-Verwaltungstools › Druckverwaltung'], desc: 'Verwaltet Drucker zentral und gibt sie im Netzwerk frei.' },
  { k: 'hyperv', other: true, name: 'Hyper-V', desc: 'Virtualisierung. Für die Aufgabe nicht nötig.' },
  { k: 'rds', other: true, name: 'Remotedesktopdienste', desc: 'Remotedesktop-Sitzungen für viele Benutzer. Für die Aufgabe nicht nötig.' },
  { k: 'web', name: 'Webserver (IIS)', tools: [], toolNames: ['IIS-Verwaltungskonsole'], desc: 'Stellt Webseiten bereit, z. B. das Intranet.' },
  { k: 'wsus', other: true, name: 'Windows Server Update Services', desc: 'Verteilt Updates zentral. Für die Aufgabe nicht nötig.' },
];
const FEATURE_LIST = [
  ['gpmc', 'Gruppenrichtlinienverwaltung'], ['tools-adds', 'Remoteserver-Verwaltungstools › AD DS- und AD LDS-Tools'], ['tools-dhcp', 'Remoteserver-Verwaltungstools › DHCP-Server-Tools'],
  ['tools-dns', 'Remoteserver-Verwaltungstools › DNS-Server-Tools'], ['tools-print', 'Remoteserver-Verwaltungstools › Druckverwaltung'], ['netfx', '.NET Framework 4.8-Features'], ['backup', 'Windows Server-Sicherung'], ['telnet', 'Telnet-Client'],
];
const roleOn = (d, k) => k === 'fsrm' ? d.services.file.fsrm : d.services[k] ? d.services[k].on : d.services.other.includes(k);
function setRole(d, k, v) {
  if (k === 'fsrm') { d.services.file.fsrm = v; if (v) d.services.file.on = true; return; }
  if (d.services[k]) { d.services[k].on = v; return; }
  d.services.other = d.services.other.filter(x => x !== k); if (v) d.services.other.push(k);
}
function tasks(d) {
  const t = [], s = d.services;
  if (s.adds.on && !s.adds.promoted) t.push({ role: 'AD DS', text: 'Für Active Directory-Domänendienste ist eine Konfiguration erforderlich.', action: 'Server zu einem Domänencontroller heraufstufen', run: () => promoteWizard(d) });
  if (s.dhcp.on && !s.dhcp.authorized) t.push({ role: 'DHCP', text: 'Für den DHCP-Server ist eine Konfiguration erforderlich.', action: 'DHCP-Konfiguration abschließen', run: () => dhcpPostWizard(d) });
  return t;
}
function toolSM(main, d) {
  const t = tasks(d), s = d.services;
  const flag = el('button', { class: 'flag' + (t.length ? ' warn' : ''), title: 'Benachrichtigungen', onclick: () => {
    const body = t.length ? el('div', {}, t.map(x => el('div', { class: 'task' }, el('b', {}, `Konfiguration nach der Bereitstellung (${x.role})`), el('p', { class: 'small' }, x.text), el('a', { href: '#', onclick: e => { e.preventDefault(); dl.close(); x.run(); } }, x.action)))) : el('p', {}, 'Keine Benachrichtigungen.');
    const dl = dialog('Benachrichtigungen', body, [{ label: 'Schließen' }]);
  } }, ico('flag'), t.length ? el('span', { class: 'fbadge' }, t.length) : null);
  const roles = ROLE_LIST.filter(r => roleOn(d, r.k));
  const sub = [['dash', 'Dashboard'], ['local', 'Lokaler Server'], ...(s.adds.on ? [['r-adds', 'AD DS']] : []), ...(s.dns.on ? [['r-dns', 'DNS']] : []), ...(s.dhcp.on ? [['r-dhcp', 'DHCP']] : []), ['r-file', 'Datei-/Speicherdienste'], ...(s.print.on ? [['r-print', 'Druckdienste']] : []), ...(s.web.on ? [['r-web', 'IIS']] : [])];
  if (!sub.some(x => x[0] === W.sm)) W.sm = 'dash';
  const left = el('div', { class: 'sm-sub' }, sub.map(([k, l]) => el('div', { class: 'tn' + (W.sm === k ? ' sel' : ''), onclick: () => { W.sm = k; renderTool(); } }, l)));
  const right = el('div');
  main.append(el('div', { class: 'sm-top' }, el('h3', {}, 'Server-Manager › ', sub.find(x => x[0] === W.sm)[1]), el('span', { style: 'flex:1' }), flag,
    btn('Rollen und Features hinzufügen', () => addRolesWizard(d), { primary: true }), btn('Entfernen…', () => removeRolesDialog(d))), split(left, right));
  if (W.sm === 'dash') {
    right.append(el('div', { class: 'sm-welcome' }, el('h4', {}, 'Willkommen beim Server-Manager'),
      el('ol', { class: 'sm-steps' },
        el('li', {}, el('a', { href: '#', onclick: e => { e.preventDefault(); W.sm = 'local'; renderTool(); } }, 'Diesen lokalen Server konfigurieren'), el('span', { class: 'muted small' }, ' – Name, feste IP-Adresse, Domäne')),
        el('li', {}, el('a', { href: '#', onclick: e => { e.preventDefault(); addRolesWizard(d); } }, 'Rollen und Features hinzufügen')),
        el('li', { class: 'muted' }, 'Weitere zu verwaltende Server hinzufügen (in der Simulation nicht nötig)'),
        el('li', { class: 'muted' }, 'Servergruppe erstellen (in der Simulation nicht nötig)'))));
    right.append(el('h4', {}, 'Rollen und Servergruppen'));
    const tiles = el('div', { class: 'tiles' });
    tiles.append(el('div', { class: 'tile' }, el('b', {}, 'Lokaler Server'), el('span', { class: 'ok' }, '● Verwaltbarkeit'), el('span', { class: 'small muted' }, `${d.name} · ${NET.firstIP(d) || 'keine IP'}`)));
    roles.forEach(r => {
      const need = t.find(x => (r.k === 'adds' && x.role === 'AD DS') || (r.k === 'dhcp' && x.role === 'DHCP'));
      tiles.append(el('div', { class: 'tile' + (need ? ' need' : '') }, el('b', {}, r.name.split(' › ').pop()), el('span', { class: need ? 'warn' : 'ok' }, need ? '● Konfiguration erforderlich' : '● Verwaltbarkeit'), need ? el('a', { href: '#', onclick: e => { e.preventDefault(); need.run(); } }, need.action) : null));
    });
    right.append(tiles);
    if (!roles.length) right.append(el('p', { class: 'muted small' }, 'Noch keine Rollen installiert.'));
  } else if (W.sm === 'local') {
    const f = d.ifaces[0], dom = d.domain;
    const link = (v, fn, dis) => dis ? el('span', {}, v) : el('a', { href: '#', onclick: e => { e.preventDefault(); fn(); } }, v);
    right.append(el('table', { class: 'tbl props' },
      el('tr', {}, el('th', {}, 'Computername'), el('td', {}, link(d.name, () => renameDialog(d)))),
      el('tr', {}, el('th', {}, dom ? 'Domäne' : 'Arbeitsgruppe'), el('td', {}, link(dom || 'WORKGROUP', () => joinDialog(d), s.adds.promoted))),
      el('tr', {}, el('th', {}, 'Ethernet'), el('td', {}, link(d.dhcp ? `Von DHCP zugewiesene IPv4-Adresse${f.ip ? ' (' + f.ip + ')' : ''}` : f.ip ? `${f.ip}, IPv6 aktiviert` : 'Keine IP-Adresse', () => ipDialog(d)))),
      el('tr', {}, el('th', {}, 'Remotedesktop'), el('td', {}, link(d.rdp ? 'Aktiviert' : 'Deaktiviert', () => { d.rdp = !d.rdp; commit(); }))),
      el('tr', {}, el('th', {}, 'Zeitzone'), el('td', {}, link(d.tz, () => tzDialog(d)))),
      el('tr', {}, el('th', {}, 'Windows Update'), el('td', {}, 'Zuletzt nach Updates gesucht: Heute')),
      el('tr', {}, el('th', {}, 'Betriebssystem'), el('td', {}, 'Windows Server 2025 Standard (Desktopdarstellung), Evaluierung')),
      el('tr', {}, el('th', {}, 'Hardware'), el('td', {}, `2 vCPUs · 4 GB RAM · ${d.disks.length} Datenträger`))));
    right.append(el('h4', {}, 'Installierte Rollen und Features'),
      table(['Name', 'Typ'], [...roles.map(r => ({ id: r.k, cells: [r.name, 'Rolle'] })), { id: 'stor', cells: ['Datei-/Speicherdienste › Speicherdienste', 'Rolle (vorinstalliert)'] }, ...d.features.map(k => ({ id: k, cells: [(FEATURE_LIST.find(x => x[0] === k) || [0, k])[1], 'Feature'] }))]));
  } else {
    const k = W.sm.slice(2), r = ROLE_LIST.find(x => x.k === k);
    const go = { adds: 'aduc', dns: 'dns', dhcp: 'dhcp', file: 'files', print: 'print', web: 'iis' }[k];
    right.append(el('h4', {}, r ? r.name : 'Datei-/Speicherdienste'), el('p', { class: 'small' }, r ? r.desc : 'Speicherdienste sind immer installiert. Für Freigaben kommt der Rollendienst Dateiserver dazu.'));
    t.filter(x => (k === 'adds' && x.role === 'AD DS') || (k === 'dhcp' && x.role === 'DHCP')).forEach(x => right.append(el('div', { class: 'task' }, el('p', { class: 'small' }, x.text), btn(x.action, x.run, { primary: true }))));
    if (k === 'adds' && s.adds.promoted) right.append(el('p', {}, `Domäne ${s.adds.domain} (NetBIOS ${s.adds.netbios}), Funktionsebene ${s.adds.level}.`));
    if (k === 'file') right.append(el('p', { class: 'small' }, `Freigaben: ${s.file.shares.map(x => x.name).join(', ') || 'keine'}`));
    if (go && toolAvail(d, TOOLS.find(x => x.id === go))) right.append(btn('Konsole öffnen', () => { W.tool = go; renderWin(); }));
    else if (go) right.append(el('p', { class: 'muted small' }, 'Die Verwaltungstools für diese Rolle sind nicht installiert. Füge sie über „Rollen und Features hinzufügen“ → Features hinzu.'));
  }
}
function renameDialog(d) {
  if (d.services.adds.promoted) { alertBox('Computername', 'Der Name eines Domänencontrollers lässt sich in dieser Simulation nicht mehr ändern. Benenne Server deshalb vor dem Heraufstufen um.'); return; }
  const st = { name: d.name };
  dialog('Computername ändern', el('div', {}, el('p', { class: 'small' }, 'Höchstens 15 Zeichen: Buchstaben, Ziffern und Bindestrich.'), F.text('Computername', st, 'name')), [
    { label: 'OK', primary: true, action: () => {
      const n = st.name.trim().toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9-]{0,14}$/.test(n)) { toast('Ungültiger Computername.', true); return false; }
      if (S().devices.some(x => x !== d && x.name.toUpperCase() === n)) { toast('Diesen Namen gibt es schon im Netz.', true); return false; }
      const dir = NET.dirOf(d.domain); const c = dir && NET.findComputer(dir, d.name); if (c) c.name = n;
      d.name = n; X.changed(); renderWin(); toast('Name geändert. Der Neustart wurde simuliert.');
    } }, { label: 'Abbrechen' }]);
}
function ipDialog(d) {
  const f = d.ifaces[0];
  const st = { mode: d.dhcp ? 'auto' : 'static', ip: f.ip && !d.dhcp ? f.ip : '', mask: d.dhcp || !f.ip ? '255.255.255.0' : NET.maskStr(f.prefix), gw: d.dhcp ? '' : d.gw, dns: d.dhcp ? '' : d.dns };
  const box = el('div');
  const draw = () => {
    box.innerHTML = '';
    box.append(el('p', { class: 'small muted' }, 'Eigenschaften von Internetprotokoll, Version 4 (TCP/IPv4)'), F.radio(st, 'mode', [['auto', 'IP-Adresse automatisch beziehen'], ['static', 'Folgende IP-Adresse verwenden:']], { onChange: draw }));
    if (st.mode === 'static') box.append(el('div', { class: 'two' }, F.text('IP-Adresse', st, 'ip', { placeholder: '192.168.10.10' }), F.text('Subnetzmaske', st, 'mask')), el('div', { class: 'two' }, F.text('Standardgateway', st, 'gw', { placeholder: '192.168.10.1' }), F.text('Bevorzugter DNS-Server', st, 'dns', { placeholder: '192.168.10.10' })));
    else box.append(el('p', { class: 'small' }, 'Server mit Rollen wie AD DS, DNS oder DHCP brauchen eine feste Adresse.'));
  };
  draw();
  dialog('Ethernet – IPv4-Einstellungen', box, [{ label: 'OK', primary: true, action: () => {
    if (st.mode === 'auto') { d.dhcp = true; NET.release(d); X.changed(); renderWin(); toast('DHCP aktiviert. Adresse holen: Konsole → ipconfig /renew'); return; }
    const pf = NET.parsePrefix(st.mask);
    if (NET.ip2n(st.ip) === null || pf === null || (st.gw && NET.ip2n(st.gw) === null) || (st.dns && NET.ip2n(st.dns) === null)) { toast('Bitte gültige Adressen eintragen.', true); return false; }
    NET.release(d); d.dhcp = false; f.ip = st.ip.trim(); f.prefix = pf; d.gw = st.gw.trim(); d.dns = st.dns.trim(); d.arp = {};
    X.changed(); renderWin(); toast('IP-Einstellungen übernommen');
  } }, { label: 'Abbrechen' }]);
}
function tzDialog(d) {
  const st = { tz: d.tz };
  dialog('Zeitzone', F.select('Zeitzone', st, 'tz', [['(UTC+01:00) Amsterdam, Berlin, Bern, Rom, Stockholm, Wien', '(UTC+01:00) Amsterdam, Berlin, Bern, Rom, Stockholm, Wien'], ['(UTC) Koordinierte Weltzeit', '(UTC) Koordinierte Weltzeit'], ['(UTC-08:00) Pacific Time (USA und Kanada)', '(UTC-08:00) Pacific Time (USA und Kanada)']]),
    [{ label: 'OK', primary: true, action: () => { d.tz = st.tz; commit(st.tz.startsWith('(UTC+01') ? 'Zeitzone gesetzt' : 'Achtung: Weicht die Uhrzeit vom DC ab, scheitert die Kerberos-Anmeldung.'); } }, { label: 'Abbrechen' }]);
}
/* Domäne beitreten – auch für PCs */
function joinDialog(d) {
  const st = { mode: d.domain ? 'dom' : 'wg', dom: d.domain || 'seepark.local', user: '', pw: '' };
  const box = el('div');
  const draw = () => { box.innerHTML = ''; box.append(el('p', { class: 'small muted' }, `Computername: ${d.name}`), el('b', { class: 'small' }, 'Mitglied von'), F.radio(st, 'mode', [['dom', 'Domäne:'], ['wg', 'Arbeitsgruppe: WORKGROUP']], { onChange: draw })); if (st.mode === 'dom') box.append(F.text('Domäne', st, 'dom')); };
  draw();
  dialog('Ändern des Computernamens bzw. der Domäne', box, [{ label: 'OK', primary: true, action: () => {
    if (st.mode === 'wg') { if (!d.domain) return; X.runOnDevice(d, 'Remove-Computer'); if (W) renderWin(); return; }
    if (d.domain && d.domain === st.dom.toLowerCase()) return;
    setTimeout(() => credDialog(d, st.dom.trim()), 0);
  } }, { label: 'Abbrechen' }]);
}
function credDialog(d, dom) {
  const st = { user: '', pw: '' };
  dialog('Windows-Sicherheit', el('div', {}, el('p', { class: 'small' }, `Geben Sie den Namen und das Kennwort eines Kontos mit der Berechtigung zum Beitritt zur Domäne „${dom}“ ein.`), F.text('Benutzername', st, 'user', { placeholder: 'adm.l.schulz' }), F.text('Kennwort', st, 'pw', { pw: true, hint: 'Kennwörter werden in der Simulation weder geprüft noch gespeichert.' })), [
    { label: 'OK', primary: true, action: () => {
      if (!st.user.trim()) { toast('Bitte einen Benutzernamen eingeben.', true); return false; }
      if (W) minimize();
      X.runOnDevice(d, `Add-Computer -DomainName ${dom} -Credential ${NET.netbiosOf(dom)}\\${st.user.trim().replace(/^.*\\/, '')}`);
    } }, { label: 'Abbrechen' }]);
}

/* Rollen hinzufügen */
function addRolesWizard(d) {
  const st = { type: 'role', roles: new Set(), feats: new Set(), restart: false, focus: 'adds' };
  const toolsDialog = (r, cb) => {
    const o = { inc: true };
    const warn = r.static && d.dhcp ? el('p', { class: 'warnbox small' }, 'Validierung: Mindestens ein Netzwerkadapter verwendet eine dynamisch zugewiesene IP-Adresse. Für diese Rolle wird eine statische IP-Adresse empfohlen.') : null;
    dialog('Assistent zum Hinzufügen von Rollen und Features', el('div', {}, el('p', {}, `Features hinzufügen, die für „${r.name.split(' › ').pop()}“ erforderlich sind?`), el('ul', { class: 'small' }, (r.toolNames || []).map(n => el('li', {}, '[Tools] ' + n))), F.check('Verwaltungstools einschließen (falls vorhanden)', o, 'inc'), warn), [
      { label: 'Features hinzufügen', primary: true, action: () => cb(true, o.inc) }, { label: 'Abbrechen', action: () => cb(false) }]);
  };
  wizard('Assistent zum Hinzufügen von Rollen und Features', [
    { name: 'Vorbemerkungen', title: 'Vorbemerkungen', render: c => c.append(el('p', {}, 'Mit diesem Assistenten installierst du Rollen, Rollendienste und Features.'), el('p', { class: 'small' }, 'Bevor du fortfährst, prüfe:'), el('ul', { class: 'small' }, el('li', {}, 'Das Administratorkonto hat ein sicheres Kennwort.'), el('li', {}, `Netzwerkeinstellungen sind konfiguriert, z. B. eine statische IP-Adresse${d.dhcp ? ' – ACHTUNG: dieser Server nutzt noch DHCP!' : ' ✓'}.`), el('li', {}, 'Die neuesten Updates sind installiert.'))) },
    { name: 'Installationstyp', render: (c, s) => c.append(F.radio(s, 'type', [['role', 'Rollenbasierte oder featurebasierte Installation'], ['rds', 'Installation von Remotedesktopdiensten (nicht nötig)', true]])) },
    { name: 'Serverauswahl', render: c => c.append(el('p', { class: 'small' }, 'Server aus dem Serverpool auswählen:'), table(['Name', 'IP-Adresse', 'Betriebssystem'], [{ id: 'x', cls: 'sel', cells: [d.name + (d.domain ? '.' + d.domain : ''), NET.firstIP(d) || '–', 'Windows Server 2025 Standard'] }])) },
    { name: 'Serverrollen', render: (c, s) => {
      const desc = el('div', { class: 'wiz-desc small' });
      const showDesc = r => { desc.innerHTML = ''; desc.append(el('b', {}, r.name), el('p', {}, r.desc)); };
      const list = el('div', { class: 'rolelist' });
      ROLE_LIST.forEach(r => {
        const inst = roleOn(d, r.k);
        const cb = el('input', { type: 'checkbox', checked: inst || s.roles.has(r.k), disabled: inst });
        cb.addEventListener('change', () => {
          if (!cb.checked) { s.roles.delete(r.k); return; }
          if (r.toolNames && r.toolNames.length) toolsDialog(r, (ok, inc) => { if (!ok) { cb.checked = false; return; } s.roles.add(r.k); if (inc) r.tools.forEach(t => s.feats.add(t)); });
          else s.roles.add(r.k);
        });
        list.append(el('label', { class: 'chk', onmouseenter: () => showDesc(r) }, cb, r.name, inst ? el('span', { class: 'muted tiny' }, ' (Installiert)') : null));
      });
      showDesc(ROLE_LIST[1]);
      c.append(el('div', { class: 'two-pane' }, list, desc));
    }, check: s => s.roles.size ? null : 'Bitte mindestens eine Rolle auswählen (oder abbrechen).' },
    { name: 'Features', render: (c, s) => c.append(el('div', { class: 'rolelist' }, FEATURE_LIST.map(([k, n]) => {
      const inst = d.features.includes(k);
      const cb = el('input', { type: 'checkbox', checked: inst || s.feats.has(k), disabled: inst });
      cb.addEventListener('change', () => cb.checked ? s.feats.add(k) : s.feats.delete(k));
      return el('label', { class: 'chk' }, cb, n, inst ? el('span', { class: 'muted tiny' }, ' (Installiert)') : null);
    }))) },
    { name: 'Hinweise', skip: s => ![...s.roles].some(k => ['adds', 'dhcp', 'dns', 'print'].includes(k)), render: (c, s) => {
      const tips = { adds: 'AD DS: Nach der Installation erscheint im Server-Manager eine Fahne mit „Server zu einem Domänencontroller heraufstufen“. DNS wird dabei mitinstalliert.', dhcp: 'DHCP: Nach der Installation „DHCP-Konfiguration abschließen“, damit der Server in Active Directory autorisiert wird. Bereiche legst du in der DHCP-Konsole an.', dns: 'DNS: Auf Domänencontrollern werden die Zonen beim Heraufstufen automatisch angelegt.', print: 'Druckdienste: Drucker richtest du anschließend in der Druckverwaltung ein.' };
      c.append(el('ul', {}, [...s.roles].filter(k => tips[k]).map(k => el('li', { class: 'small' }, tips[k]))));
    } },
    { name: 'Bestätigung', render: (c, s) => c.append(el('p', {}, 'Folgende Rollen und Features werden installiert:'), el('ul', {}, [...s.roles].map(k => el('li', {}, ROLE_LIST.find(r => r.k === k).name)), [...s.feats].filter(k => !d.features.includes(k)).map(k => el('li', { class: 'muted' }, FEATURE_LIST.find(f => f[0] === k)[1]))), F.check('Zielserver bei Bedarf automatisch neu starten', s, 'restart')) },
  ], (s, box, dlg) => {
    dlg.setButtons([]);
    progress(box, 'Installation wird ausgeführt…', () => {
      s.roles.forEach(k => setRole(d, k, true));
      s.feats.forEach(k => { if (!d.features.includes(k)) d.features.push(k); });
      X.changed(false); renderWin();
      box.innerHTML = '';
      box.append(el('h4', {}, 'Installationsstatus'), el('p', { class: 'okbox' }, `Die Installation auf ${d.name} war erfolgreich.`));
      tasks(d).forEach(t => box.append(el('div', { class: 'task' }, el('p', { class: 'small' }, t.text), el('a', { href: '#', onclick: e => { e.preventDefault(); dlg.close(); t.run(); } }, t.action))));
      if ([...s.roles].some(k => ROLE_LIST.find(r => r.k === k).other)) box.append(el('p', { class: 'small muted' }, 'Hinweis: Einige der gewählten Rollen werden für die Wochenaufgabe nicht gebraucht. Weniger Rollen = weniger Angriffsfläche.'));
      dlg.setButtons([{ label: 'Schließen', primary: true }]);
    });
  }, { state: st, finishLabel: 'Installieren' });
}
function removeRolesDialog(d) {
  const st = {};
  const inst = ROLE_LIST.filter(r => roleOn(d, r.k));
  if (!inst.length && !d.features.length) { alertBox('Rollen entfernen', 'Es sind keine Rollen installiert.'); return; }
  dialog('Rollen und Features entfernen', el('div', {}, inst.map(r => F.check(r.name, st, r.k)), d.features.map(k => F.check((FEATURE_LIST.find(f => f[0] === k) || [0, k])[1], st, 'f:' + k))), [
    { label: 'Entfernen', danger: true, primary: true, action: () => {
      if (st.adds && d.services.adds.promoted) { alertBox('Überprüfung fehlgeschlagen', 'Der Server ist ein Domänencontroller. AD DS kann erst nach dem Herabstufen entfernt werden (in dieser Simulation nicht vorgesehen).'); return false; }
      Object.entries(st).forEach(([k, v]) => { if (!v) return; if (k.startsWith('f:')) d.features = d.features.filter(x => x !== k.slice(2)); else setRole(d, k, false); });
      X.changed(false); renderWin(); toast('Entfernt. Neustart wurde simuliert.');
    } }, { label: 'Abbrechen' }]);
}
/* Heraufstufen zum Domänencontroller */
function promoteWizard(d) {
  const st = { mode: 'forest', domain: '', level: 'Windows Server 2025', dns: true, pw1: '', pw2: '', netbios: '' };
  wizard('Konfiguration der Active Directory-Domänendienste', [
    { name: 'Bereitstellungskonfiguration', render: (c, s) => c.append(el('p', { class: 'small' }, 'Bereitstellungsvorgang auswählen'), F.radio(s, 'mode', [['dc', 'Domänencontroller zu einer vorhandenen Domäne hinzufügen (in der Simulation nicht verfügbar)', true], ['child', 'Neue Domäne zu einer vorhandenen Gesamtstruktur hinzufügen (nicht verfügbar)', true], ['forest', 'Neue Gesamtstruktur hinzufügen']]), F.text('Name der Stammdomäne', s, 'domain', { placeholder: 'seepark.local', hint: 'In echten Firmen nimmt man eine Subdomain der eigenen Internetdomäne, z. B. ad.firma.de.' })),
      check: s => {
        const v = s.domain.trim().toLowerCase();
        if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v)) return 'Bitte einen vollständigen Domänennamen mit Punkt angeben, z. B. seepark.local.';
        if (NET.domainDC(v)) return `Die Domäne ${v} gibt es im Netz schon.`;
        s.netbios = v.split('.')[0].toUpperCase().slice(0, 15); return null;
      } },
    { name: 'Domänencontrolleroptionen', render: (c, s) => c.append(
      F.select('Funktionsebene der Gesamtstruktur und Domäne', s, 'level', [['Windows Server 2016', 'Windows Server 2016'], ['Windows Server 2025', 'Windows Server 2025']]),
      F.check('DNS-Server (Domain Name System)', s, 'dns'), F.check('Globaler Katalog (GC)', { gc: true }, 'gc', { disabled: true }), F.check('Schreibgeschützter Domänencontroller (RODC)', {}, 'x', { disabled: true }),
      el('b', { class: 'small' }, 'Kennwort für den Verzeichnisdienst-Wiederherstellungsmodus (DSRM)'), el('div', { class: 'two' }, F.text('Kennwort', s, 'pw1', { pw: true }), F.text('Kennwort bestätigen', s, 'pw2', { pw: true })),
      el('p', { class: 'tiny muted' }, 'Das Kennwort wird nicht gespeichert. Notiere es im echten Leben sicher – aber nicht in deiner Anleitung.')),
      check: s => !s.pw1 ? 'Bitte ein DSRM-Kennwort eingeben.' : s.pw1 !== s.pw2 ? 'Die Kennwörter stimmen nicht überein.' : (s.pw1.length < 7 || [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(s.pw1)).length < 3) ? 'Das Kennwort erfüllt die Komplexitätsanforderungen nicht (mind. 7 Zeichen, 3 von 4 Zeichenarten).' : null },
    { name: 'DNS-Optionen', skip: s => !s.dns, render: c => c.append(el('p', { class: 'warnbox small' }, 'Eine Delegierung für diesen DNS-Server kann nicht erstellt werden, da die autorisierende übergeordnete Zone nicht gefunden wurde. – Diese Meldung ist bei einer neuen Gesamtstruktur normal und kann ignoriert werden.')) },
    { name: 'Zusätzliche Optionen', render: (c, s) => c.append(F.text('NetBIOS-Domänenname', s, 'netbios', { hint: 'Wird aus dem Domänennamen vorgeschlagen (höchstens 15 Zeichen).' })), check: s => /^[A-Z0-9-]{1,15}$/.test(s.netbios = s.netbios.trim().toUpperCase()) ? null : 'Ungültiger NetBIOS-Name.' },
    { name: 'Pfade', render: c => c.append(el('table', { class: 'tbl props' }, el('tr', {}, el('th', {}, 'Datenbankordner'), el('td', {}, 'C:\\Windows\\NTDS')), el('tr', {}, el('th', {}, 'Protokolldateien'), el('td', {}, 'C:\\Windows\\NTDS')), el('tr', {}, el('th', {}, 'SYSVOL-Ordner'), el('td', {}, 'C:\\Windows\\SYSVOL')))) },
    { name: 'Optionen prüfen', render: (c, s) => c.append(el('ul', {}, el('li', {}, `Neue Gesamtstruktur: ${s.domain.toLowerCase()}`), el('li', {}, `NetBIOS-Name: ${s.netbios}`), el('li', {}, `Funktionsebene: ${s.level}`), el('li', {}, `DNS-Server: ${s.dns ? 'ja' : 'nein'}`), el('li', {}, 'Globaler Katalog: ja'))) },
    { name: 'Voraussetzungsprüfung', render: (c, s) => {
      const w = [];
      if (d.dhcp) w.push('Mindestens ein physischer Netzwerkadapter hat keine statische IP-Adresse. Ein Domänencontroller sollte eine feste IP-Adresse haben.');
      if (/^WIN-/i.test(d.name)) w.push(`Der Computername „${d.name}“ wurde automatisch vergeben. Nach dem Heraufstufen kann er nicht mehr einfach geändert werden.`);
      if (!s.dns) w.push('Ohne DNS-Server finden die Clients den Domänencontroller nicht.');
      if (d.tz && !d.tz.startsWith('(UTC+01')) w.push('Die Zeitzone weicht ab. Kerberos braucht passende Uhrzeiten.');
      c.append(el('p', { class: 'okbox small' }, 'Alle Voraussetzungsprüfungen wurden erfolgreich bestanden.'), w.length ? el('div', {}, el('b', { class: 'small' }, 'Warnungen:'), el('ul', { class: 'small' }, w.map(x => el('li', {}, x)))) : null);
    } },
  ], (s, box, dlg) => {
    dlg.setButtons([]);
    progress(box, 'Active Directory wird installiert… Der Server wird anschließend neu gestartet.', () => {
      const a = d.services.adds, dom = s.domain.trim().toLowerCase();
      a.promoted = true; a.domain = dom; a.netbios = s.netbios; a.level = s.level; a.dir = NET.newDir(d.name); d.domain = dom;
      if (s.dns) { setRole(d, 'dns', true); if (!d.features.includes('tools-dns')) d.features.push('tools-dns'); if (!d.services.dns.zones.some(z => z.name.toLowerCase() === dom)) d.services.dns.zones.push({ name: dom, dynamic: true, records: [] }); }
      let dnsNote = '';
      if (s.dns && NET.firstIP(d) && d.dns !== NET.firstIP(d)) { d.dns = NET.firstIP(d); dnsNote = ` Der bevorzugte DNS-Server wurde auf die eigene Adresse ${d.dns} gesetzt.`; }
      X.changed(false); renderWin();
      box.innerHTML = '';
      box.append(el('h4', {}, 'Ergebnisse'), el('p', { class: 'okbox' }, `${d.name} wurde erfolgreich zum Domänencontroller der neuen Gesamtstruktur ${dom} heraufgestuft. Der Neustart wurde simuliert.${dnsNote}`),
        el('p', { class: 'small' }, 'Du bist jetzt als ' + s.netbios + '\\Administrator angemeldet. Nächste Schritte: DHCP autorisieren, OUs, Benutzer und Gruppen anlegen.'));
      dlg.setButtons([{ label: 'Schließen', primary: true }]);
    }, 2200);
  }, { state: st, finishLabel: 'Installieren' });
}
function dhcpPostWizard(d) {
  const st = { how: 'user' };
  wizard('Konfiguration nach der DHCP-Installation', [
    { name: 'Beschreibung', render: c => c.append(el('p', {}, 'Folgende Schritte werden ausgeführt:'), el('ul', { class: 'small' }, el('li', {}, 'Sicherheitsgruppen „DHCP-Administratoren“ und „DHCP-Benutzer“ erstellen'), el('li', {}, 'DHCP-Server in Active Directory autorisieren'))) },
    { name: 'Autorisierung', render: (c, s) => {
      if (!d.domain) { c.append(el('p', { class: 'warnbox small' }, `${d.name} ist nicht Mitglied einer Domäne. Autorisieren geht erst, wenn der Server Domänencontroller oder Mitglied ist.`)); return; }
      c.append(F.radio(s, 'how', [['user', `Anmeldeinformationen des folgenden Benutzers verwenden: ${NET.netbiosOf(d.domain)}\\Administrator`], ['skip', 'AD-Autorisierung überspringen']]));
    } },
  ], (s, box, dlg) => {
    if (d.domain && NET.domainDC(d.domain) && s.how === 'user') { d.services.dhcp.authorized = true; box.append(el('p', { class: 'okbox' }, 'Sicherheitsgruppen erstellt: Fertig. Autorisierung des DHCP-Servers: Fertig.')); }
    else box.append(el('p', { class: 'warnbox' }, 'Die Autorisierung wurde nicht durchgeführt. Ohne Autorisierung verteilt der Server in einer Domänenumgebung keine Adressen.'));
    X.changed(false); renderWin();
    dlg.setButtons([{ label: 'Schließen', primary: true }]);
  }, { state: st, finishLabel: 'Commit ausführen' });
}

/* ======================= AD-BENUTZER UND -COMPUTER ======================= */
const dirFor = d => NET.dirOf(d.domain || (d.services.adds.promoted && d.services.adds.domain));
function noDomain(main, d, what) { main.append(head(what), el('div', { class: 'pad' }, el('p', {}, d.services.adds.on && !d.services.adds.promoted ? 'Die Rolle ist installiert, aber der Server ist noch kein Domänencontroller. Stufe ihn zuerst über die Fahne im Server-Manager herauf.' : 'Keine Verbindung zu einer Domäne: Dieser Server ist weder Domänencontroller noch Mitglied einer Domäne.'))); }
const objKey = o => o.sam ? 'u:' + o.sam : o.members ? 'g:' + o.name : o.parent !== undefined ? 'o:' + o.id : 'c:' + o.name;
function ouTree(dir, rootLabel, opts = {}) {
  const kids = pid => dir.ous.filter(o => o.parent === pid && (!opts.noContainers || !o.container)).sort((a, b) => (a.container === b.container ? a.name.localeCompare(b.name) : a.container ? -1 : 1));
  const mk = pid => kids(pid).map(o => ({ id: o.id, label: o.name, icon: o.container ? 'folder' : 'ou', children: [...(opts.extra ? opts.extra(o.id) : []), ...mk(o.id)] }));
  return [{ id: 'domain', label: rootLabel, icon: 'domain', children: [...(opts.extra ? opts.extra('domain') : []), ...mk(null)] }];
}
function findObj(dir, key) {
  const [t, v] = [key.slice(0, 1), key.slice(2)];
  return t === 'u' ? NET.findUser(dir, v) : t === 'g' ? NET.findGroup(dir, v) : t === 'c' ? NET.findComputer(dir, v) : dir.ous.find(o => o.id === v);
}
function toolADUC(main, d) {
  const dir = dirFor(d); if (!dir) return noDomain(main, d, 'Active Directory-Benutzer und -Computer');
  const dom = d.domain;
  W.aduc = W.aduc || { node: 'domain', obj: null };
  const A = W.aduc;
  if (A.node !== 'domain' && !dir.ous.some(o => o.id === A.node)) A.node = 'domain';
  const node = A.node === 'domain' ? null : A.node;
  const nodeOU = dir.ous.find(o => o.id === node);
  const objs = [
    ...dir.ous.filter(o => o.parent === node).map(o => ({ o, icon: o.container ? 'folder' : 'ou', type: o.container ? 'Container' : 'Organisationseinheit', name: o.name, desc: o.desc || '' })),
    ...(node ? dir.users.filter(u => u.ou === node).map(u => ({ o: u, icon: u.enabled ? 'user' : 'userOff', type: 'Benutzer', name: u.display, desc: u.desc || (u.enabled ? '' : 'deaktiviert') })) : []),
    ...(node ? dir.groups.filter(g => g.ou === node).map(g => ({ o: g, icon: 'group', type: `Sicherheitsgruppe – ${g.scope}`, name: g.name, desc: g.desc || '' })) : []),
    ...(node ? dir.computers.filter(c => c.ou === node).map(c => ({ o: c, icon: 'computer', type: 'Computer', name: c.name, desc: c.dc ? 'Domänencontroller' : '' })) : []),
  ];
  const selObj = A.obj && findObj(dir, A.obj);
  const isCont = nodeOU?.container;
  const tb = toolbar(
    btn('Neue OU', () => newOU(dir, node), { disabled: isCont, title: isCont ? 'In Containern wie „Users“ können keine OUs angelegt werden' : 'Organisationseinheit anlegen' }),
    btn('Neuer Benutzer', () => newUser(dir, dom, node), { disabled: !node }),
    btn('Neue Gruppe', () => newGroup(dir, node), { disabled: !node }),
    el('span', { class: 'sep' }),
    btn('Eigenschaften', () => props(dir, selObj), { disabled: !selObj }),
    btn('Verschieben…', () => moveObj(dir, selObj), { disabled: !selObj || selObj.container || selObj.builtin && !selObj.sam }),
    selObj?.sam ? btn(selObj.enabled ? 'Konto deaktivieren' : 'Konto aktivieren', () => { if (selObj.builtin) { toast('Das vordefinierte Administratorkonto bleibt aktiv.', true); return; } selObj.enabled = !selObj.enabled; commit(selObj.enabled ? 'Konto aktiviert' : 'Konto deaktiviert'); }) : null,
    selObj?.sam ? btn('Kennwort zurücksetzen…', () => resetPw(dir, selObj)) : null,
    btn('Löschen', () => delObj(dir, selObj), { danger: true, disabled: !selObj }));
  const rows = objs.map(x => ({ id: objKey(x.o), icon: x.icon, cells: [x.name, x.type, x.desc] }));
  main.append(head('Active Directory-Benutzer und -Computer', `${dom} · ${nodeOU ? NET.ouLabel(dir, node) : 'Domäne'}`), tb,
    split(tree(ouTree(dir, dom), A.node, id => { A.node = id; A.obj = null; renderTool(); }),
      el('div', {}, table(['Name', 'Typ', 'Beschreibung'], rows, { sel: A.obj, onSelect: k => { A.obj = k; renderTool(); }, onOpen: k => { const o = findObj(dir, k); if (o && o.parent !== undefined) { A.node = o.id; A.obj = null; renderTool(); } else props(dir, o); }, empty: node ? 'Dieser Container ist leer.' : '' }),
        !node ? el('p', { class: 'muted small pad' }, 'Tipp: Lege eine eigene OU-Struktur an (z. B. Klinik → Benutzer, Gruppen, Computer). In die Container „Users“ und „Computers“ lassen sich keine GPOs verknüpfen.') : null)));
}
function newOU(dir, parent) {
  const st = { name: '', protect: true };
  dialog('Neues Objekt – Organisationseinheit', el('div', {}, el('p', { class: 'small muted' }, `Erstellen in: ${parent ? NET.ouLabel(dir, parent) : 'Domäne'}`), F.text('Name', st, 'name'), F.check('Container vor zufälligem Löschen schützen', st, 'protect')), [
    { label: 'OK', primary: true, action: () => {
      const n = st.name.trim(); if (!n) { toast('Bitte einen Namen eingeben.', true); return false; }
      if (dir.ous.some(o => o.parent === parent && o.name.toLowerCase() === n.toLowerCase())) { toast('Ein Objekt mit diesem Namen gibt es hier schon.', true); return false; }
      NET.addOU(dir, n, parent, st.protect); commit(`OU „${n}“ angelegt`);
    } }, { label: 'Abbrechen' }]);
}
function pwPolicy(dir) { const r = {}; (dir.links.domain || []).forEach(id => { const g = dir.gpos.find(x => x.id === id); if (g && g.enabled) Object.assign(r, g.set); }); return { min: r.pwMin?.on ? +r.pwMin.value || 0 : 0, complex: !!r.pwComplex?.on }; }
function pwCheck(dir, pw) {
  const p = pwPolicy(dir);
  if (pw.length < p.min) return `Das Kennwort ist zu kurz. Die Kennwortrichtlinie der Domäne verlangt mindestens ${p.min} Zeichen.`;
  if (p.complex && [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(pw)).length < 3) return 'Das Kennwort erfüllt die Komplexitätsanforderungen nicht (3 von 4: Groß-, Kleinbuchstaben, Ziffern, Sonderzeichen).';
  return null;
}
function newUser(dir, dom, ou) {
  wizard('Neues Objekt – Benutzer', [
    { name: 'Name', render: (c, s) => {
      const full = F.text('Vollständiger Name', s, 'display');
      const upd = () => { s.display = `${s.first || ''} ${s.last || ''}`.trim(); full.querySelector('input').value = s.display; };
      c.append(el('p', { class: 'small muted' }, `Erstellen in: ${dom}/${NET.ouLabel(dir, ou)}`), el('div', { class: 'two' }, F.text('Vorname', s, 'first', { onInput: upd }), F.text('Nachname', s, 'last', { onInput: upd })), full,
        F.text(`Benutzeranmeldename (…@${dom})`, s, 'sam', { placeholder: 'm.becker' }), el('p', { class: 'tiny muted' }, `Benutzeranmeldename (Prä-Windows 2000): ${NET.netbiosOf(dom)}\\<Anmeldename>`));
    }, check: s => {
      s.sam = (s.sam || '').trim(); s.display = (s.display || '').trim();
      if (!s.display) return 'Bitte einen vollständigen Namen angeben.';
      if (!/^[A-Za-z0-9._-]{1,20}$/.test(s.sam)) return 'Anmeldename: 1–20 Zeichen, Buchstaben, Ziffern, Punkt, Bindestrich.';
      if (NET.findUser(dir, s.sam) || NET.findGroup(dir, s.sam)) return 'Diesen Anmeldenamen gibt es schon.';
      return null;
    } },
    { name: 'Kennwort', render: (c, s) => c.append(el('div', { class: 'two' }, F.text('Kennwort', s, 'pw1', { pw: true }), F.text('Kennwort bestätigen', s, 'pw2', { pw: true })),
      F.check('Benutzer muss Kennwort bei der nächsten Anmeldung ändern', s, 'must'), F.check('Benutzer kann Kennwort nicht ändern', s, 'cant'), F.check('Kennwort läuft nie ab', s, 'never'), F.check('Konto ist deaktiviert', s, 'off'),
      el('p', { class: 'tiny muted' }, 'Kennwörter werden in der Simulation nur gegen die Kennwortrichtlinie geprüft und nicht gespeichert.')),
      check: s => !s.pw1 ? 'Bitte ein Kennwort eingeben.' : s.pw1 !== s.pw2 ? 'Die Kennwörter stimmen nicht überein.' : pwCheck(dir, s.pw1) },
    { name: 'Zusammenfassung', render: (c, s) => c.append(el('p', {}, 'Folgendes Objekt wird erstellt:'), el('ul', {}, el('li', {}, `Vollständiger Name: ${s.display}`), el('li', {}, `Anmeldename: ${s.sam}@${dom}`), s.must ? el('li', {}, 'Kennwort muss bei der nächsten Anmeldung geändert werden') : null, s.off ? el('li', {}, 'Konto ist deaktiviert') : null)) },
  ], (s, box, dlg) => {
    dir.users.push({ sam: s.sam, first: (s.first || '').trim(), last: (s.last || '').trim(), display: s.display, ou, enabled: !s.off, mustChange: !!s.must, desc: '' });
    W.aduc.obj = 'u:' + s.sam; dlg.close(); commit(`Benutzer ${s.sam} angelegt`);
  }, { state: { must: true }, finishLabel: 'Fertig stellen' });
}
function newGroup(dir, ou) {
  const st = { name: '', scope: 'Global', type: 'Sicherheit' };
  dialog('Neues Objekt – Gruppe', el('div', {}, F.text('Gruppenname', st, 'name'), el('div', { class: 'two' },
    el('div', {}, el('b', { class: 'small' }, 'Gruppenbereich'), F.radio(st, 'scope', [['Lokal (in Domäne)', 'Lokal (in Domäne)'], ['Global', 'Global'], ['Universal', 'Universal']])),
    el('div', {}, el('b', { class: 'small' }, 'Gruppentyp'), F.radio(st, 'type', [['Sicherheit', 'Sicherheit'], ['Verteilung', 'Verteilung']]))),
    el('p', { class: 'tiny muted' }, 'Für Berechtigungen braucht man Sicherheitsgruppen. Verteilergruppen sind nur für E-Mail-Verteiler.')), [
    { label: 'OK', primary: true, action: () => {
      const n = st.name.trim(); if (!n) { toast('Bitte einen Namen eingeben.', true); return false; }
      if (NET.findGroup(dir, n) || NET.findUser(dir, n) || NET.SPECIALS.some(x => x.toLowerCase() === n.toLowerCase())) { toast('Diesen Namen gibt es schon.', true); return false; }
      dir.groups.push({ name: n, ou, scope: st.scope, type: st.type, members: [], desc: '' }); W.aduc.obj = 'g:' + n; commit(`Gruppe „${n}“ angelegt`);
    } }, { label: 'Abbrechen' }]);
}
function resetPw(dir, u) {
  const st = { pw1: '', pw2: '', must: true };
  dialog(`Kennwort zurücksetzen – ${u.sam}`, el('div', {}, F.text('Neues Kennwort', st, 'pw1', { pw: true }), F.text('Kennwort bestätigen', st, 'pw2', { pw: true }), F.check('Benutzer muss Kennwort bei der nächsten Anmeldung ändern', st, 'must')), [
    { label: 'OK', primary: true, action: () => { const e = !st.pw1 ? 'Bitte ein Kennwort eingeben.' : st.pw1 !== st.pw2 ? 'Die Kennwörter stimmen nicht überein.' : pwCheck(dir, st.pw1); if (e) { toast(e, true); return false; } u.mustChange = st.must; commit(`Kennwort von ${u.sam} wurde zurückgesetzt`); } }, { label: 'Abbrechen' }]);
}
function memberList(items, onAdd, onRemove, fixedNote) {
  let sel = null;
  const box = el('div');
  const draw = () => {
    box.innerHTML = '';
    box.append(el('div', { class: 'pick-list short' }, items().length ? items().map(n => el('div', { class: 'pick' + (sel === n ? ' sel' : ''), onclick: () => { sel = n; draw(); } }, ico('group'), el('span', {}, n))) : el('p', { class: 'muted small pad' }, 'Keine Einträge.')),
      fixedNote ? el('p', { class: 'tiny muted' }, fixedNote) : null,
      el('div', { class: 'row' }, btn('Hinzufügen…', () => onAdd(draw)), btn('Entfernen', () => { if (!sel) return; onRemove(sel); sel = null; draw(); }, { disabled: !sel })));
  };
  draw(); return box;
}
function props(dir, o) {
  if (!o) return;
  if (o.sam) {
    const st = { first: o.first, last: o.last, display: o.display, desc: o.desc || '', off: !o.enabled, must: !!o.mustChange };
    let tab = 'gen';
    const body = el('div'), content = el('div');
    const memberOf = () => dir.groups.filter(g => g.members.some(m => m.toLowerCase() === o.sam.toLowerCase())).map(g => g.name);
    const draw = () => {
      body.innerHTML = ''; content.innerHTML = '';
      body.append(tabs([['gen', 'Allgemein'], ['acc', 'Konto'], ['mem', 'Mitglied von']], tab, k => { tab = k; draw(); }), content);
      if (tab === 'gen') content.append(el('div', { class: 'two' }, F.text('Vorname', st, 'first'), F.text('Nachname', st, 'last')), F.text('Anzeigename', st, 'display'), F.text('Beschreibung', st, 'desc'));
      if (tab === 'acc') content.append(el('p', { class: 'small' }, `Benutzeranmeldename: ${o.sam}`), F.check('Benutzer muss Kennwort bei der nächsten Anmeldung ändern', st, 'must'), F.check('Konto ist deaktiviert', st, 'off', { disabled: o.builtin }), el('p', { class: 'small muted' }, `Organisationseinheit: ${NET.ouLabel(dir, o.ou)}`));
      if (tab === 'mem') content.append(memberList(() => ['Domänen-Benutzer', ...memberOf()],
        redraw => pickPrincipal(dir, n => { const g = NET.findGroup(dir, n); if (!g) { toast('Bitte eine Gruppe wählen.', true); return; } if (g.implicit) { toast(`${n} enthält automatisch alle passenden Konten.`, true); return; } if (!g.members.includes(o.sam)) g.members.push(o.sam); X.changed(false); redraw(); }, { users: false, specials: false, implicit: false, title: 'Gruppen auswählen' }),
        n => { if (n === 'Domänen-Benutzer') { toast('Die primäre Gruppe kann nicht entfernt werden.', true); return; } const g = NET.findGroup(dir, n); g.members = g.members.filter(m => m.toLowerCase() !== o.sam.toLowerCase()); X.changed(false); },
        'Domänen-Benutzer ist die primäre Gruppe und gilt automatisch.'));
    };
    draw();
    dialog(`Eigenschaften von ${o.display}`, body, [{ label: 'OK', primary: true, action: () => { Object.assign(o, { first: st.first, last: st.last, display: st.display.trim() || o.display, desc: st.desc, enabled: o.builtin ? true : !st.off, mustChange: st.must }); commit(); } }, { label: 'Abbrechen', action: () => renderTool() }], { wide: true });
    return;
  }
  if (o.members) {
    const st = { desc: o.desc || '', scope: o.scope, type: o.type };
    let tab = 'gen';
    const body = el('div'), content = el('div');
    const draw = () => {
      body.innerHTML = ''; content.innerHTML = '';
      body.append(tabs([['gen', 'Allgemein'], ['mem', 'Mitglieder'], ['of', 'Mitglied von']], tab, k => { tab = k; draw(); }), content);
      if (tab === 'gen') content.append(el('p', {}, el('b', {}, o.name)), F.text('Beschreibung', st, 'desc'), el('div', { class: 'two' }, el('div', {}, el('b', { class: 'small' }, 'Gruppenbereich'), F.radio(st, 'scope', [['Lokal (in Domäne)', 'Lokal (in Domäne)'], ['Global', 'Global'], ['Universal', 'Universal']].map(x => [...x, o.builtin]))), el('div', {}, el('b', { class: 'small' }, 'Gruppentyp'), F.radio(st, 'type', [['Sicherheit', 'Sicherheit'], ['Verteilung', 'Verteilung']].map(x => [...x, o.builtin])))));
      if (tab === 'mem') {
        if (o.implicit) { content.append(el('p', { class: 'small' }, 'Diese Gruppe enthält automatisch alle passenden Konten der Domäne.')); return; }
        content.append(memberList(() => o.members, redraw => pickPrincipal(dir, n => { if (n.toLowerCase() === o.name.toLowerCase()) return; if (NET.SPECIALS.includes(n)) { toast('Integrierte Gruppen können hier nicht Mitglied werden.', true); return; } if (!o.members.some(m => m.toLowerCase() === n.toLowerCase())) o.members.push(n); X.changed(false); redraw(); }, { specials: false, implicit: false, title: 'Benutzer oder Gruppen auswählen' }),
          n => { o.members = o.members.filter(m => m !== n); X.changed(false); }));
      }
      if (tab === 'of') content.append(el('ul', {}, dir.groups.filter(g => g.members.some(m => m.toLowerCase() === o.name.toLowerCase())).map(g => el('li', {}, g.name))), el('p', { class: 'tiny muted' }, 'Gruppen in Gruppen (Verschachtelung) werden in der Simulation berücksichtigt.'));
    };
    draw();
    dialog(`Eigenschaften von ${o.name}`, body, [{ label: 'OK', primary: true, action: () => { o.desc = st.desc; if (!o.builtin) { o.scope = st.scope; o.type = st.type; } commit(); } }, { label: 'Abbrechen', action: () => renderTool() }], { wide: true });
    return;
  }
  if (o.parent !== undefined) {
    const st = { desc: o.desc || '', protect: !!o.protect };
    dialog(`Eigenschaften von ${o.name}`, el('div', {}, el('p', {}, el('b', {}, o.name), ` · ${o.container ? 'Container' : 'Organisationseinheit'}`), F.text('Beschreibung', st, 'desc'), o.container ? null : F.check('Objekt vor zufälligem Löschen schützen (Reiter „Objekt“)', st, 'protect', { disabled: o.builtin })), [
      { label: 'OK', primary: true, action: () => { o.desc = st.desc; if (!o.container && !o.builtin) o.protect = st.protect; commit(); } }, { label: 'Abbrechen' }]);
    return;
  }
  const dv = NET.byName(o.name);
  dialog(`Eigenschaften von ${o.name}`, el('table', { class: 'tbl props' }, el('tr', {}, el('th', {}, 'Name'), el('td', {}, o.name)), el('tr', {}, el('th', {}, 'Rolle'), el('td', {}, o.dc ? 'Domänencontroller' : 'Arbeitsstation oder Server')),
    el('tr', {}, el('th', {}, 'Betriebssystem'), el('td', {}, dv?.type === 'server' ? 'Windows Server 2025 Standard' : 'Windows 11 Pro')), el('tr', {}, el('th', {}, 'Ort'), el('td', {}, NET.ouLabel(dir, o.ou))), el('tr', {}, el('th', {}, 'Mitglied von'), el('td', {}, o.dc ? 'Domänencontroller' : 'Domänencomputer'))));
}
function moveObj(dir, o) {
  if (!o) return;
  if (o.builtin && o.parent !== undefined) { toast('Dieses Objekt kann nicht verschoben werden.', true); return; }
  let target = null;
  const isOU = o.parent !== undefined;
  const bad = new Set(); if (isOU) { bad.add(o.id); let more = true; while (more) { more = false; dir.ous.forEach(x => { if (bad.has(x.parent) && !bad.has(x.id)) { bad.add(x.id); more = true; } }); } }
  const box = el('div');
  const draw = () => { box.innerHTML = ''; box.append(el('p', { class: 'small' }, `Objekt „${o.display || o.name}“ verschieben in:`), tree(ouTree(dir, NET.dirOf ? 'Domäne' : ''), target, id => { if (bad.has(id)) { toast('Ein Objekt kann nicht in sich selbst verschoben werden.', true); return; } if (isOU && dir.ous.find(x => x.id === id)?.container) { toast('OUs können nicht in Container verschoben werden.', true); return; } if (!isOU && id === 'domain') { toast('Bitte eine OU oder einen Container wählen.', true); return; } target = id; draw(); })); };
  draw();
  dialog('Verschieben', box, [{ label: 'OK', primary: true, action: () => {
    if (!target) { toast('Bitte ein Ziel auswählen.', true); return false; }
    if (isOU) o.parent = target === 'domain' ? null : target; else o.ou = target;
    if (o.dc && target !== 'ou-dcs') toast('Achtung: Domänencontroller gehören in die OU „Domain Controllers“.', true);
    W.aduc.obj = null; commit(`${o.display || o.name} verschoben nach ${target === 'domain' ? 'Domäne' : NET.ouLabel(dir, target)}`);
  } }, { label: 'Abbrechen' }]);
}
function delObj(dir, o) {
  if (!o) return;
  if (o.builtin) { alertBox('Löschen nicht möglich', 'Vordefinierte Objekte können nicht gelöscht werden.'); return; }
  if (o.dc) { alertBox('Löschen nicht möglich', 'Das Konto eines laufenden Domänencontrollers kann nicht gelöscht werden.'); return; }
  if (o.parent !== undefined) {
    if (o.protect) { alertBox('Active Directory-Domänendienste', `Sie verfügen nicht über ausreichende Berechtigungen zum Löschen von „${o.name}“, oder das Objekt ist vor versehentlichem Löschen geschützt. – Tipp: In den Eigenschaften der OU den Schutz abschalten.`); return; }
    const ids = new Set([o.id]); let more = true; while (more) { more = false; dir.ous.forEach(x => { if (ids.has(x.parent) && !ids.has(x.id)) { ids.add(x.id); more = true; } }); }
    const n = dir.users.filter(u => ids.has(u.ou)).length + dir.groups.filter(g => ids.has(g.ou)).length + dir.computers.filter(c => ids.has(c.ou)).length + ids.size - 1;
    confirmBox('Löschen bestätigen', n ? `„${o.name}“ enthält ${n} weitere Objekte. Sollen alle gelöscht werden?` : `„${o.name}“ wirklich löschen?`, () => {
      if ([...ids].some(id => dir.ous.find(x => x.id === id)?.protect)) { alertBox('Löschen nicht möglich', 'Eine untergeordnete OU ist vor versehentlichem Löschen geschützt.'); return; }
      const gone = dir.groups.filter(g => ids.has(g.ou)).map(g => g.name.toLowerCase()).concat(dir.users.filter(u => ids.has(u.ou)).map(u => u.sam.toLowerCase()));
      dir.users = dir.users.filter(u => !ids.has(u.ou)); dir.groups = dir.groups.filter(g => !ids.has(g.ou)); dir.computers = dir.computers.filter(c => !ids.has(c.ou));
      dir.groups.forEach(g => { g.members = g.members.filter(m => !gone.includes(m.toLowerCase())); });
      dir.ous = dir.ous.filter(x => !ids.has(x.id)); ids.forEach(id => delete dir.links[id]);
      if (ids.has(W.aduc.node)) W.aduc.node = 'domain';
      W.aduc.obj = null; commit(`„${o.name}“ gelöscht`);
    });
    return;
  }
  const what = o.sam ? `das Benutzerkonto ${o.sam}` : o.members ? `die Gruppe ${o.name}` : `das Computerkonto ${o.name}`;
  confirmBox('Active Directory-Domänendienste', `Möchtest du ${what} wirklich löschen?${o.members ? ' Berechtigungen, die auf diese Gruppe vergeben wurden, zeigen danach auf ein unbekanntes Konto.' : ''}${!o.sam && !o.members ? ' Der Computer kann sich danach nicht mehr an der Domäne anmelden (Vertrauensstellung).' : ''}`, () => {
    if (o.sam) { dir.users = dir.users.filter(u => u !== o); dir.groups.forEach(g => { g.members = g.members.filter(m => m.toLowerCase() !== o.sam.toLowerCase()); }); }
    else if (o.members) { dir.groups = dir.groups.filter(g => g !== o); dir.groups.forEach(g => { g.members = g.members.filter(m => m.toLowerCase() !== o.name.toLowerCase()); }); }
    else dir.computers = dir.computers.filter(c => c !== o);
    W.aduc.obj = null; commit('Gelöscht');
  });
}

/* ======================= GRUPPENRICHTLINIENVERWALTUNG ======================= */
const gpoById = (dir, id) => dir.gpos.find(g => g.id === id);
function toolGPMC(main, d) {
  const dir = dirFor(d); if (!dir) return noDomain(main, d, 'Gruppenrichtlinienverwaltung');
  const dom = d.domain;
  W.gp = W.gp || { node: 'c:domain', tab: 'links', sel: null };
  const G = W.gp;
  const linkNodes = cid => (dir.links[cid] || []).map(id => gpoById(dir, id)).filter(Boolean).map(g => ({ id: `l:${cid}:${g.id}`, label: g.name, icon: 'link' }));
  const ous = pid => dir.ous.filter(o => o.parent === pid && !o.container).sort((a, b) => a.name.localeCompare(b.name)).map(o => ({ id: 'c:' + o.id, label: o.name, icon: 'ou', children: [...linkNodes(o.id), ...ous(o.id)] }));
  const nodes = [{ id: 'forest', label: `Gesamtstruktur: ${dom}`, icon: 'domain', children: [
    { id: 'doms', label: 'Domänen', icon: 'folder', children: [
      { id: 'c:domain', label: dom, icon: 'domain', children: [...linkNodes('domain'), ...ous(null), { id: 'gpos', label: 'Gruppenrichtlinienobjekte', icon: 'folder', children: dir.gpos.map(g => ({ id: 'g:' + g.id, label: g.name, icon: 'gpo' })) }] }] },
    { id: 'model', label: 'Gruppenrichtlinienmodellierung', icon: 'gear' }] }];
  const right = el('div');
  main.append(head('Gruppenrichtlinienverwaltung', dom), split(tree(nodes, G.node, id => { G.node = id; G.sel = null; G.tab = id.startsWith('c:') ? 'links' : 'scope'; renderTool(); }), right));
  const n = G.node;
  if (n.startsWith('c:')) {
    const cid = n.slice(2), label = cid === 'domain' ? dom : NET.ouLabel(dir, cid);
    const list = dir.links[cid] = dir.links[cid] || [];
    right.append(el('h4', {}, label), tabs([['links', 'Verknüpfte Gruppenrichtlinienobjekte'], ['inh', 'Gruppenrichtlinienvererbung']], G.tab, k => { G.tab = k; renderTool(); }));
    if (G.tab === 'links') {
      const idx = list.indexOf(G.sel);
      right.append(toolbar(
        btn('GPO hier erstellen und verknüpfen…', () => newGPO(dir, cid), { primary: true }),
        btn('Vorhandenes GPO verknüpfen…', () => linkExisting(dir, cid)),
        btn('↑', () => { list.splice(idx, 1); list.splice(idx - 1, 0, G.sel); commit(); }, { disabled: idx <= 0, title: 'Verknüpfungsreihenfolge erhöhen' }),
        btn('↓', () => { list.splice(idx, 1); list.splice(idx + 1, 0, G.sel); commit(); }, { disabled: idx < 0 || idx >= list.length - 1, title: 'Verknüpfungsreihenfolge senken' }),
        btn('Bearbeiten…', () => gpoEditor(dir, gpoById(dir, G.sel)), { disabled: idx < 0 }),
        btn('Verknüpfung löschen', () => { list.splice(idx, 1); G.sel = null; commit('Verknüpfung gelöscht (das GPO selbst bleibt erhalten)'); }, { danger: true, disabled: idx < 0 })),
        table(['Reihenfolge', 'GPO', 'GPO-Status'], list.map((id, i) => { const g = gpoById(dir, id); return g && { id, icon: null, cells: [String(i + 1), g.name, g.enabled ? 'Aktiviert' : 'Alle Einstellungen deaktiviert'] }; }).filter(Boolean), { sel: G.sel, onSelect: id => { G.sel = id; renderTool(); }, onOpen: id => gpoEditor(dir, gpoById(dir, id)), empty: 'Mit diesem Container sind keine GPOs verknüpft.' }),
        el('p', { class: 'tiny muted pad' }, 'Reihenfolge 1 hat innerhalb dieses Containers den Vorrang. Insgesamt gilt: Domäne zuerst, dann die OUs von außen nach innen – die innerste OU gewinnt bei Konflikten.'));
    } else {
      const chain = ['domain', ...(cid === 'domain' ? [] : NET.ouPath(dir, cid).map(o => o.id))];
      const prec = [];
      chain.forEach(c => (dir.links[c] || []).slice().reverse().forEach(id => { const g = gpoById(dir, id); if (g) prec.push([g.name, c === 'domain' ? dom : NET.ouLabel(dir, c)]); }));
      right.append(table(['Rangfolge', 'GPO', 'Ort'], prec.reverse().map((p, i) => ({ id: i, cells: [String(i + 1), p[0], p[1]] })), { empty: 'Keine GPOs.' }), el('p', { class: 'tiny muted pad' }, 'Rangfolge 1 setzt sich bei widersprüchlichen Einstellungen durch.'));
    }
    return;
  }
  if (n === 'gpos') {
    right.append(el('h4', {}, 'Gruppenrichtlinienobjekte in ' + dom), toolbar(btn('Neu…', () => newGPO(dir, null), { primary: true })),
      table(['Name', 'GPO-Status', 'Verknüpft mit'], dir.gpos.map(g => ({ id: g.id, icon: 'gpo', cells: [g.name, g.enabled ? 'Aktiviert' : 'Deaktiviert', linksOf(dir, g, dom).join(', ') || '– (nicht verknüpft)'] })), { onOpen: id => { G.node = 'g:' + id; renderTool(); } }));
    return;
  }
  if (n === 'model') { right.append(modelling(dir, dom)); return; }
  if (n.startsWith('g:') || n.startsWith('l:')) {
    const parts = n.split(':'); const g = gpoById(dir, parts[parts.length - 1]); if (!g) { G.node = 'c:domain'; renderTool(); return; }
    const isLink = n.startsWith('l:');
    right.append(el('h4', {}, ico('gpo'), ' ', g.name), toolbar(
      btn('Bearbeiten…', () => gpoEditor(dir, g), { primary: true }),
      isLink ? btn('Verknüpfung löschen', () => { const cid = parts[1]; dir.links[cid] = (dir.links[cid] || []).filter(x => x !== g.id); G.node = 'c:' + cid; commit('Verknüpfung gelöscht'); }, { danger: true }) : null,
      !isLink ? btn('GPO löschen', () => { if (g.builtin) { alertBox('Nicht empfohlen', 'Die Default-Richtlinien bleiben in dieser Simulation erhalten.'); return; } confirmBox('GPO löschen', `„${g.name}“ und alle Verknüpfungen löschen?`, () => { dir.gpos = dir.gpos.filter(x => x !== g); Object.keys(dir.links).forEach(k => { dir.links[k] = dir.links[k].filter(x => x !== g.id); }); G.node = 'gpos'; commit('GPO gelöscht'); }); }, { danger: true }) : null),
      tabs([['scope', 'Bereich'], ['details', 'Details'], ['set', 'Einstellungen']], G.tab, k => { G.tab = k; renderTool(); }));
    if (G.tab === 'scope') {
      right.append(el('b', { class: 'small' }, 'Verknüpfungen'), el('ul', { class: 'small' }, linksOf(dir, g, dom).map(x => el('li', {}, x))), linksOf(dir, g, dom).length ? null : el('p', { class: 'small muted' }, 'Nicht verknüpft – das GPO wirkt nirgends.'),
        el('b', { class: 'small' }, 'Sicherheitsfilterung'), el('p', { class: 'tiny muted' }, 'Die Einstellungen dieses GPOs gelten nur für folgende Gruppen, Benutzer und Computer:'),
        memberList(() => g.filter, redraw => pickPrincipal(dir, nm => { if (!g.filter.includes(nm)) g.filter.push(nm); X.changed(false); redraw(); }, { title: 'Sicherheitsfilterung' }), nm => { g.filter = g.filter.filter(x => x !== nm); X.changed(false); }));
    } else if (G.tab === 'details') {
      const st = { status: g.enabled ? 'on' : 'off' };
      right.append(el('table', { class: 'tbl props' }, el('tr', {}, el('th', {}, 'Domäne'), el('td', {}, dom)), el('tr', {}, el('th', {}, 'Eindeutige ID'), el('td', {}, '{' + g.id.toUpperCase() + '}'))),
        F.select('GPO-Status', st, 'status', [['on', 'Aktiviert'], ['off', 'Alle Einstellungen deaktiviert']], { onChange: v => { g.enabled = v === 'on'; commit(); } }));
    } else right.append(gpoReport(g));
    return;
  }
  right.append(el('p', { class: 'muted pad' }, 'Wähle links eine Domäne, OU oder ein GPO aus.'));
}
function linksOf(dir, g, dom) { return Object.entries(dir.links).filter(([, l]) => l.includes(g.id)).map(([c]) => c === 'domain' ? dom : NET.ouLabel(dir, c)); }
function newGPO(dir, cid) {
  const st = { name: '' };
  dialog('Neues GPO', el('div', {}, F.text('Name', st, 'name', { placeholder: 'z. B. Laufwerke Abteilungen' }), cid ? el('p', { class: 'small muted' }, `Wird verknüpft mit: ${cid === 'domain' ? 'Domäne' : NET.ouLabel(dir, cid)}`) : null), [
    { label: 'OK', primary: true, action: () => {
      const n = st.name.trim(); if (!n) { toast('Bitte einen Namen eingeben.', true); return false; }
      if (dir.gpos.some(g => g.name.toLowerCase() === n.toLowerCase())) { toast('Ein GPO mit diesem Namen gibt es schon.', true); return false; }
      const g = { id: NET.uid('gpo-'), name: n, enabled: true, filter: ['Authentifizierte Benutzer'], set: {}, drives: [], printers: [] };
      dir.gpos.push(g); if (cid) (dir.links[cid] = dir.links[cid] || []).push(g.id);
      W.gp.sel = g.id; commit(`GPO „${n}“ angelegt${cid ? ' und verknüpft' : ''}`);
      setTimeout(() => gpoEditor(dir, g), 50);
    } }, { label: 'Abbrechen' }]);
}
function linkExisting(dir, cid) {
  const st = { id: '' };
  const avail = dir.gpos.filter(g => !(dir.links[cid] || []).includes(g.id));
  if (!avail.length) { alertBox('GPO verknüpfen', 'Alle GPOs sind hier schon verknüpft.'); return; }
  st.id = avail[0].id;
  dialog('Gruppenrichtlinienobjekt auswählen', F.select('Gruppenrichtlinienobjekte', st, 'id', avail.map(g => [g.id, g.name])), [{ label: 'OK', primary: true, action: () => { (dir.links[cid] = dir.links[cid] || []).push(st.id); commit('GPO verknüpft'); } }, { label: 'Abbrechen' }]);
}
function settingText(s, v) {
  if (!v) return 'Nicht konfiguriert';
  if (!v.on) return 'Deaktiviert';
  if (s.kind === 'number') return `${v.value} ${s.unit}`;
  if (s.kind === 'text') return v.value || 'Aktiviert';
  return 'Aktiviert';
}
function gpoReport(g) {
  const box = el('div', { class: 'report' });
  ['c', 'u'].forEach(side => {
    box.append(el('h4', {}, side === 'c' ? 'Computerkonfiguration (Aktiviert)' : 'Benutzerkonfiguration (Aktiviert)'));
    const set = NET.GP_SETTINGS.filter(s => s.side === side && g.set[s.id]);
    const extra = side === 'u' ? [...(g.drives || []).map(x => `Laufwerkszuordnung ${x.letter}: → ${x.path} (${x.action}${x.target ? ', Zielgruppe ' + x.target : ''})`), ...(g.printers || []).map(x => `Freigegebener Drucker ${x.path} (${x.action}${x.def ? ', Standarddrucker' : ''}${x.target ? ', Zielgruppe ' + x.target : ''})`)] : [];
    if (!set.length && !extra.length) box.append(el('p', { class: 'muted small' }, 'Keine Einstellungen definiert.'));
    else box.append(el('ul', { class: 'small' }, set.map(s => el('li', {}, `${s.name}: ${settingText(s, g.set[s.id])}`)), extra.map(x => el('li', {}, x))));
  });
  return box;
}
function modelling(dir, dom) {
  W.gp.model = W.gp.model || { user: dir.users[0]?.sam || '', comp: dir.computers.find(c => !c.dc)?.name || dir.computers[0]?.name || '' };
  const st = W.gp.model;
  const box = el('div');
  const res = el('div');
  const draw = () => {
    res.innerHTML = '';
    const r = NET.gpResult(dir, st.user, st.comp);
    if (r.comp) res.append(el('h4', {}, `Computer ${st.comp} (${r.comp.ou})`), el('p', { class: 'small' }, 'Angewendet: ', r.comp.applied.join(', ') || '–'), r.comp.denied.length ? el('p', { class: 'small muted' }, 'Nicht angewendet: ' + r.comp.denied.join(', ')) : null,
      el('ul', { class: 'small' }, Object.entries(r.comp.eff).map(([k, v]) => { const s = NET.GP_SETTINGS.find(x => x.id === k); return el('li', {}, `${s.name}: ${settingText(s, v)} (aus ${v.gpo})`); })));
    if (r.user) res.append(el('h4', {}, `Benutzer ${st.user} (${r.user.ou})`), el('p', { class: 'small' }, 'Gruppen: ', r.user.groups.join(', ')), el('p', { class: 'small' }, 'Angewendet: ', r.user.applied.join(', ') || '–'), r.user.denied.length ? el('p', { class: 'small muted' }, 'Nicht angewendet: ' + r.user.denied.join(', ')) : null,
      el('ul', { class: 'small' }, Object.entries(r.user.eff).map(([k, v]) => { const s = NET.GP_SETTINGS.find(x => x.id === k); return el('li', {}, `${s.name}: ${settingText(s, v)} (aus ${v.gpo})`); }),
        Object.values(r.user.drives).map(x => el('li', {}, `Laufwerk ${x.letter}: → ${x.path} (aus ${x.gpo})`)), r.user.printers.map(x => el('li', {}, `Drucker ${x.path} (aus ${x.gpo})`)), r.user.skipped.map(x => el('li', { class: 'muted' }, `übersprungen: ${x}`))));
  };
  box.append(el('h4', {}, 'Gruppenrichtlinienmodellierung'), el('p', { class: 'small muted' }, 'Was würde gelten, wenn sich dieser Benutzer an diesem Computer anmeldet?'),
    el('div', { class: 'two' }, F.select('Benutzer', st, 'user', dir.users.map(u => [u.sam, `${u.sam} (${u.display})`]), { onChange: draw }), F.select('Computer', st, 'comp', dir.computers.map(c => [c.name, c.name]), { onChange: draw })), res);
  draw(); return box;
}
const GP_TREE = [
  { label: 'Computerkonfiguration', children: [{ label: 'Richtlinien', children: [
    { label: 'Windows-Einstellungen', children: [{ label: 'Sicherheitseinstellungen', children: [{ label: 'Kontorichtlinien', children: [{ label: 'Kennwortrichtlinie', key: 'Kennwortrichtlinie' }, { label: 'Kontosperrungsrichtlinie', key: 'Kontosperrungsrichtlinie' }] }] }] },
    { label: 'Administrative Vorlagen', children: [{ label: 'System', children: [{ label: 'Wechselmedienzugriff', key: 'Wechselmedienzugriff' }] }] }] }] },
  { label: 'Benutzerkonfiguration', children: [
    { label: 'Richtlinien', children: [{ label: 'Administrative Vorlagen', children: [{ label: 'Systemsteuerung', children: [{ label: 'Anpassung', key: 'Anpassung' }] }, { label: 'Desktop', children: [{ label: 'Desktop', key: 'Desktop' }] }, { label: 'Microsoft Office', children: [{ label: 'Sicherheit', key: 'Office-Sicherheit' }] }] }] },
    { label: 'Einstellungen', children: [{ label: 'Windows-Einstellungen', children: [{ label: 'Laufwerkszuordnungen', key: '#drives' }] }, { label: 'Systemsteuerungseinstellungen', children: [{ label: 'Drucker', key: '#printers' }] }] }] },
];
function gpoEditor(dir, g) {
  if (!g) return;
  let cur = '#drives', sel = null; let n = 0;
  const conv = list => list.map(x => ({ id: x.key || 'n' + (n++), label: x.label, icon: x.key ? (x.key.startsWith('#') ? 'gear' : 'folder') : 'folder', children: x.children ? conv(x.children) : [] }));
  const nodes = conv(GP_TREE);
  const body = el('div', { class: 'gpe' });
  const groupOpts = () => [['', '– keine (gilt für alle) –'], ...dir.groups.filter(x => !x.implicit).map(x => [x.name, x.name])];
  const draw = () => {
    body.innerHTML = '';
    const right = el('div', { class: 'gpe-right' });
    body.append(el('div', { class: 'gpe-tree' }, tree(nodes, cur, id => { if (!id.startsWith('n')) { cur = id; sel = null; draw(); } })), right);
    if (cur === '#drives' || cur === '#printers') {
      const isD = cur === '#drives', list = isD ? g.drives : g.printers;
      right.append(el('h4', {}, isD ? 'Laufwerkszuordnungen' : 'Drucker'), toolbar(
        btn(isD ? 'Neu › Zugeordnetes Laufwerk' : 'Neu › Freigegebener Drucker', () => itemDialog(isD, null), { primary: true }),
        btn('Eigenschaften', () => itemDialog(isD, list[sel]), { disabled: sel == null }),
        btn('Löschen', () => { list.splice(sel, 1); sel = null; X.changed(false); draw(); }, { danger: true, disabled: sel == null })),
        table(isD ? ['Laufwerk', 'Aktion', 'Pfad', 'Bezeichnung', 'Zielgruppe'] : ['Drucker', 'Aktion', 'Standard', 'Zielgruppe'],
          list.map((x, i) => ({ id: i, icon: isD ? 'disk' : 'printer', cells: isD ? [x.letter + ':', x.action, x.path, x.label || '', x.target || '–'] : [x.path, x.action, x.def ? 'ja' : 'nein', x.target || '–'] })),
          { sel, onSelect: i => { sel = i; draw(); }, onOpen: i => itemDialog(isD, list[i]), empty: 'Keine Elemente. Wähle „Neu“.' }));
      return;
    }
    const sets = NET.GP_SETTINGS.filter(s => s.folder === cur);
    right.append(el('h4', {}, cur), el('p', { class: 'tiny muted' }, sets[0]?.path || ''),
      table(['Richtlinie', 'Status / Wert'], sets.map(s => ({ id: s.id, icon: 'gpo', cells: [s.name, settingText(s, g.set[s.id])] })), { onOpen: id => settingDialog(NET.GP_SETTINGS.find(s => s.id === id)), onSelect: id => settingDialog(NET.GP_SETTINGS.find(s => s.id === id)) }),
      sets.some(s => s.domainOnly) ? el('p', { class: 'warnbox tiny' }, 'Kennwort- und Kontosperrungsrichtlinien für Domänenkonten wirken nur aus GPOs, die mit der Domäne verknüpft sind (z. B. Default Domain Policy).') : null);
  };
  const settingDialog = s => {
    const v = g.set[s.id];
    const st = { state: !v ? 'nc' : v.on ? 'on' : 'off', value: v?.value ?? (s.kind === 'number' ? '' : '') };
    const box = el('div');
    const drawS = () => { box.innerHTML = ''; box.append(F.radio(st, 'state', [['nc', 'Nicht konfiguriert'], ['on', 'Aktiviert'], ['off', 'Deaktiviert']], { onChange: drawS })); if (st.state === 'on' && s.kind !== 'state') box.append(F.text(s.kind === 'number' ? `Wert (${s.unit})` : 'Wert', st, 'value', { placeholder: s.placeholder || '' })); box.append(el('p', { class: 'small muted' }, s.help)); };
    drawS();
    dialog(s.name, box, [{ label: 'OK', primary: true, action: () => {
      if (st.state === 'nc') delete g.set[s.id];
      else if (st.state === 'off') g.set[s.id] = { on: false };
      else {
        if (s.kind === 'number' && !/^\d+$/.test(String(st.value).trim())) { toast('Bitte eine Zahl eingeben.', true); return false; }
        if (s.kind === 'text' && !String(st.value).trim()) { toast('Bitte einen Wert eingeben.', true); return false; }
        g.set[s.id] = s.kind === 'state' ? { on: true } : { on: true, value: s.kind === 'number' ? +st.value : String(st.value).trim() };
      }
      X.changed(false); draw();
    } }, { label: 'Abbrechen' }]);
  };
  const itemDialog = (isD, item) => {
    const st = item ? { ...item, target: item.target || '', useTarget: !!item.target } : isD ? { action: 'Aktualisieren', path: '', label: '', letter: 'S', reconnect: true, target: '', useTarget: false } : { action: 'Aktualisieren', path: '', def: false, target: '', useTarget: false };
    let tab = 'gen';
    const box = el('div');
    const drawI = () => {
      box.innerHTML = '';
      box.append(tabs([['gen', 'Allgemein'], ['common', 'Gemeinsam']], tab, k => { tab = k; drawI(); }));
      if (tab === 'gen') {
        box.append(F.select('Aktion', st, 'action', ['Erstellen', 'Ersetzen', 'Aktualisieren', 'Löschen'].map(a => [a, a])));
        if (isD) box.append(F.text('Speicherort', st, 'path', { placeholder: '\\\\DC01\\Abteilungen' }), F.check('Verbindung wiederherstellen', st, 'reconnect'), F.text('Bezeichnen als', st, 'label', { placeholder: 'Abteilungen' }), F.select('Laufwerkbuchstabe', st, 'letter', 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => [l, l + ':'])));
        else box.append(F.text('Freigabepfad', st, 'path', { placeholder: '\\\\DC01\\Stationsdrucker-1' }), F.check('Diesen Drucker als Standarddrucker festlegen', st, 'def'));
        box.append(el('p', { class: 'tiny muted' }, '„Aktualisieren“ legt das Element an, falls es fehlt, und passt es sonst an. Das ist meist die beste Wahl.'));
      } else box.append(F.check('Zielgruppenadressierung auf Elementebene', st, 'useTarget', { onChange: drawI }), st.useTarget ? F.select('Element gilt nur für Mitglieder der Sicherheitsgruppe', st, 'target', groupOpts()) : null, el('p', { class: 'tiny muted' }, 'Damit bekommt z. B. nur die Gruppe „Station 1“ ihren Drucker, obwohl das GPO für alle Benutzer der OU gilt.'));
    };
    drawI();
    dialog(isD ? 'Neue Laufwerkseigenschaften' : 'Neue Eigenschaften für freigegebenen Drucker', box, [{ label: 'OK', primary: true, action: () => {
      if (!/^\\\\[^\\]+\\[^\\]+/.test((st.path || '').trim())) { toast('Bitte einen UNC-Pfad wie \\\\DC01\\Freigabe angeben.', true); return false; }
      const out = isD ? { letter: st.letter, path: st.path.trim(), label: (st.label || '').trim(), action: st.action, reconnect: !!st.reconnect, target: st.useTarget ? st.target : '' } : { path: st.path.trim(), def: !!st.def, action: st.action, target: st.useTarget ? st.target : '' };
      const list = isD ? g.drives : g.printers;
      if (item) Object.assign(item, out); else list.push(out);
      X.changed(false); draw();
    } }, { label: 'Abbrechen' }], { wide: true });
  };
  draw();
  dialog(`Gruppenrichtlinienverwaltungs-Editor – ${g.name}`, body, [{ label: 'Schließen', primary: true, action: () => renderTool() }], { xwide: true, onClose: () => renderTool() });
}

/* ======================= DNS ======================= */
function toolDNS(main, d) {
  const s = d.services.dns;
  if (!s.on) { main.append(head('DNS-Manager'), el('p', { class: 'pad' }, 'Die Rolle DNS-Server ist auf diesem Server nicht installiert.')); return; }
  W.dns = W.dns || { node: 'fwd', sel: null };
  const D = W.dns;
  const fq = d.name.toLowerCase() + (d.domain ? '.' + d.domain : '');
  const nodes = [{ id: 'srv', label: d.name, icon: 'server', children: [
    { id: 'fwd', label: 'Forward-Lookupzonen', icon: 'folder', children: s.zones.map(z => ({ id: 'z:' + z.name, label: z.name, icon: 'zone' })) },
    { id: 'rev', label: 'Reverse-Lookupzonen', icon: 'folder' }, { id: 'cf', label: 'Bedingte Weiterleitungen', icon: 'folder' }] }];
  const right = el('div');
  main.append(head('DNS-Manager', fq), split(tree(nodes, D.node, id => { D.node = id; D.sel = null; renderTool(); }), right));
  if (D.node.startsWith('z:')) {
    const z = s.zones.find(x => 'z:' + x.name === D.node); if (!z) { D.node = 'fwd'; renderTool(); return; }
    const ad = !!NET.domainDC(z.name);
    const rows = [
      { id: '_soa', icon: 'record', cells: ['(identisch mit übergeordnetem Ordner)', 'Autoritätsursprung (SOA)', `[1], ${fq}., hostmaster.${z.name}.`] },
      { id: '_ns', icon: 'record', cells: ['(identisch mit übergeordnetem Ordner)', 'Namenserver (NS)', `${fq}.`] },
      ...(ad ? [{ id: '_a', icon: 'record', cells: ['(identisch mit übergeordnetem Ordner)', 'Host (A)', NET.firstIP(NET.domainDC(z.name))] }, ...['_msdcs', '_sites', '_tcp', '_udp'].map(f => ({ id: f, icon: 'folder', cells: [f, 'Ordner', 'automatisch von Active Directory angelegt (SRV-Einträge)'] }))] : []),
      ...z.records.map((r, i) => ({ id: 'r' + i, icon: 'record', cells: [r.name, 'Host (A)', r.ip] })),
      ...NET.dynamicRecords(z).filter(r => !z.records.some(x => x.name.toLowerCase() === r.name)).map(r => ({ id: 'dyn:' + r.name, icon: 'record', cells: [r.name, 'Host (A)', `${r.ip}  (dynamisch)`] })),
    ];
    const recIdx = D.sel && D.sel.startsWith('r') ? +D.sel.slice(1) : -1;
    right.append(el('h4', {}, z.name, ' ', el('span', { class: 'muted small' }, ad ? '· Active Directory-integriert' : '· primäre Zone')), toolbar(
      btn('Neuer Host (A)…', () => newHost(z, fq), { primary: true }),
      btn('Löschen', () => { z.records.splice(recIdx, 1); D.sel = null; commit('Eintrag gelöscht'); }, { danger: true, disabled: recIdx < 0, title: 'Nur selbst angelegte Einträge' }),
      btn('Eigenschaften der Zone…', () => { const st = { dyn: z.dynamic === false ? 'none' : 'secure' }; dialog(`Eigenschaften von ${z.name}`, F.select('Dynamische Updates', st, 'dyn', [['secure', 'Nur sichere'], ['both', 'Nicht sichere und sichere'], ['none', 'Keine']]), [{ label: 'OK', primary: true, action: () => { z.dynamic = st.dyn !== 'none'; commit(); } }, { label: 'Abbrechen' }]); }),
      btn('Zone löschen', () => confirmBox('Zone löschen', ad ? `Die Zone ${z.name} gehört zur Domäne. Ohne sie finden Clients den Domänencontroller nicht mehr! Trotzdem löschen?` : `Zone ${z.name} löschen?`, () => { s.zones = s.zones.filter(x => x !== z); D.node = 'fwd'; commit('Zone gelöscht'); }), { danger: true })),
      table(['Name', 'Typ', 'Daten'], rows, { sel: D.sel, onSelect: id => { D.sel = id; renderTool(); } }),
      el('p', { class: 'tiny muted pad' }, 'Einträge mit „(dynamisch)“ haben Domänen-Computer selbst registriert. Drucker und Geräte ohne Domäne brauchen einen Eintrag von Hand.'));
    return;
  }
  if (D.node === 'fwd') {
    right.append(el('h4', {}, 'Forward-Lookupzonen'), toolbar(btn('Neue Zone…', () => newZone(s), { primary: true })), table(['Name', 'Typ', 'Status'], s.zones.map(z => ({ id: z.name, icon: 'zone', cells: [z.name, NET.domainDC(z.name) ? 'Active Directory-integriert, primär' : 'Primär', 'Wird ausgeführt'] })), { onOpen: id => { D.node = 'z:' + id; renderTool(); }, empty: 'Keine Zonen. Auf einem Domänencontroller entsteht die Zone beim Heraufstufen automatisch.' }));
    return;
  }
  right.append(el('p', { class: 'muted pad' }, D.node === 'rev' ? 'Keine Reverse-Lookupzonen (für die Aufgabe nicht nötig).' : D.node === 'cf' ? 'Keine bedingten Weiterleitungen.' : `DNS-Server ${fq} wird ausgeführt.`));
}
function newHost(z, fq) {
  const st = { name: '', ip: '', ptr: false };
  dialog('Neuer Host', el('div', {}, F.text('Name (bei Leerlassen wird der Name der übergeordneten Domäne verwendet)', st, 'name', { placeholder: 'intranet' }), el('p', { class: 'tiny muted' }, `Vollqualifizierter Domänenname: <name>.${z.name}`), F.text('IP-Adresse', st, 'ip', { placeholder: '192.168.10.20' }), F.check('Zugehörigen PTR-Eintrag erstellen (keine Reverse-Zone vorhanden)', st, 'ptr', { disabled: true })), [
    { label: 'Host hinzufügen', primary: true, action: () => {
      const n = st.name.trim().toLowerCase();
      if (!/^[a-z0-9-]+$/.test(n)) { toast('Ungültiger Name (Buchstaben, Ziffern, Bindestrich).', true); return false; }
      if (NET.ip2n(st.ip.trim()) === null) { toast('Ungültige IP-Adresse.', true); return false; }
      if (z.records.some(r => r.name.toLowerCase() === n)) { toast('Einen Eintrag mit diesem Namen gibt es schon.', true); return false; }
      z.records.push({ name: n, ip: st.ip.trim() }); commit(`Host ${n}.${z.name} wurde erstellt`);
    } }, { label: 'Fertig' }]);
}
function newZone(s) {
  wizard('Assistent für neue Zonen', [
    { name: 'Zonentyp', render: (c, st) => c.append(F.radio(st, 'type', [['primary', 'Primäre Zone'], ['secondary', 'Sekundäre Zone (nicht verfügbar)', true], ['stub', 'Stubzone (nicht verfügbar)', true]])) },
    { name: 'Zonenname', render: (c, st) => c.append(F.text('Zonenname', st, 'name', { placeholder: 'beispiel.local' })), check: st => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(st.name || '') ? (s.zones.some(z => z.name.toLowerCase() === st.name.toLowerCase()) ? 'Diese Zone gibt es schon.' : null) : 'Bitte einen gültigen Zonennamen angeben.' },
    { name: 'Dynamisches Update', render: (c, st) => c.append(F.radio(st, 'dyn', [['secure', 'Nur sichere dynamische Updates zulassen'], ['both', 'Nicht sichere und sichere dynamische Updates zulassen'], ['none', 'Dynamische Updates nicht zulassen']])) },
  ], (st, box, dlg) => { s.zones.push({ name: st.name.toLowerCase(), dynamic: st.dyn !== 'none', records: [] }); dlg.close(); commit(`Zone ${st.name} angelegt`); }, { state: { type: 'primary', dyn: 'secure' } });
}

/* ======================= DHCP ======================= */
function toolDHCP(main, d) {
  const s = d.services.dhcp;
  if (!s.on) { main.append(head('DHCP'), el('p', { class: 'pad' }, 'Die Rolle DHCP-Server ist auf diesem Server nicht installiert.')); return; }
  W.dh = W.dh || { node: 'v4', sel: null };
  const H = W.dh;
  const fq = d.name.toLowerCase() + (d.domain ? '.' + d.domain : '');
  const al = NET.dhcpAllowed(d);
  const scopeLabel = sc => { const n = NET.ip2n(sc.start); return `Bereich [${n === null ? '?' : NET.n2ip((n & (0xFFFFFFFF << (32 - sc.prefix))) >>> 0)}] ${sc.name}`; };
  const nodes = [{ id: 'srv', label: fq, icon: 'server', badge: s.authorized ? null : 'nicht autorisiert', badgeCls: 'bad', children: [
    { id: 'v4', label: 'IPv4', icon: 'folder', badge: al.ok ? null : '↓', badgeCls: 'bad', children: s.scopes.map(sc => ({ id: 's:' + sc.id, label: scopeLabel(sc), icon: 'scope', badge: sc.active ? null : 'inaktiv', badgeCls: 'bad', children: [{ id: 'p:' + sc.id, label: 'Adresspool', icon: 'folder' }, { id: 'l:' + sc.id, label: 'Adressleases', icon: 'folder' }, { id: 'o:' + sc.id, label: 'Bereichsoptionen', icon: 'folder' }] })) },
    { id: 'v6', label: 'IPv6', icon: 'folder' }] }];
  const right = el('div');
  main.append(head('DHCP', fq), split(tree(nodes, H.node, id => { H.node = id; H.sel = null; renderTool(); }), right));
  const [t, sid] = H.node.split(':');
  const sc = sid && s.scopes.find(x => x.id === sid);
  if (sid && !sc) { H.node = 'v4'; renderTool(); return; }
  if (H.node === 'srv') {
    right.append(el('h4', {}, fq), el('p', {}, s.authorized ? 'Der DHCP-Server ist in Active Directory autorisiert.' : 'Der DHCP-Server ist NICHT autorisiert.'), !al.ok ? el('p', { class: 'warnbox small' }, al.why) : null,
      toolbar(s.authorized ? btn('Autorisierung aufheben', () => { s.authorized = false; commit('Autorisierung aufgehoben'); }) : btn('Autorisieren', () => { if (!d.domain || !NET.domainDC(d.domain)) { alertBox('Autorisieren', 'Der Server muss Domänencontroller oder Domänenmitglied sein, um autorisiert zu werden.'); return; } s.authorized = true; commit('DHCP-Server autorisiert'); }, { primary: true })));
    return;
  }
  if (H.node === 'v4') {
    right.append(el('h4', {}, 'IPv4'), toolbar(btn('Neuer Bereich…', () => scopeWizard(d), { primary: true })),
      table(['Inhalt des DHCP-Servers', 'Status'], s.scopes.map(x => ({ id: x.id, icon: 'scope', cells: [scopeLabel(x), x.active ? '** Aktiv **' : '** Inaktiv **'] })), { onOpen: id => { H.node = 's:' + id; renderTool(); }, empty: 'Es gibt noch keinen Bereich. Lege mit „Neuer Bereich“ einen an.' }));
    return;
  }
  if (t === 's') {
    right.append(el('h4', {}, scopeLabel(sc)), toolbar(
      btn(sc.active ? 'Deaktivieren' : 'Aktivieren', () => { sc.active = !sc.active; commit(sc.active ? 'Bereich aktiviert' : 'Bereich deaktiviert'); }, { primary: !sc.active }),
      btn('Eigenschaften…', () => scopeProps(sc)), btn('Bereichsoptionen…', () => optionsDialog(sc)),
      btn('Löschen', () => confirmBox('Bereich löschen', `Bereich „${sc.name}“ löschen? Bestehende Leases werden verworfen.`, () => { s.scopes = s.scopes.filter(x => x !== sc); d.leases = (d.leases || []).filter(l => l.scope !== sc.name); H.node = 'v4'; commit('Bereich gelöscht'); }), { danger: true })),
      el('table', { class: 'tbl props' }, el('tr', {}, el('th', {}, 'Adressbereich'), el('td', {}, `${sc.start} – ${sc.end}`)), el('tr', {}, el('th', {}, 'Subnetzmaske'), el('td', {}, NET.maskStr(sc.prefix))), el('tr', {}, el('th', {}, 'Leasedauer'), el('td', {}, `${sc.lease} Tage`)), el('tr', {}, el('th', {}, 'Status'), el('td', {}, sc.active ? 'Aktiv' : 'Inaktiv – verteilt keine Adressen'))));
    return;
  }
  if (t === 'p') { right.append(el('h4', {}, 'Adresspool'), table(['Start-IP-Adresse', 'End-IP-Adresse', 'Beschreibung'], [{ id: 1, cells: [sc.start, sc.end, 'Adressbereich für Verteilung'] }])); return; }
  if (t === 'l') {
    const ls = (d.leases || []).filter(l => l.scope === sc.name);
    right.append(el('h4', {}, 'Adressleases'), toolbar(btn('Lease löschen', () => { d.leases = d.leases.filter(l => l !== ls[H.sel]); H.sel = null; commit('Lease gelöscht'); }, { danger: true, disabled: H.sel == null })),
      table(['Client-IP-Adresse', 'Name', 'Eindeutige ID (MAC)'], ls.map((l, i) => ({ id: i, icon: 'computer', cells: [l.ip, l.name + (d.domain ? '.' + d.domain : ''), l.mac.replace(/:/g, '').toLowerCase()] })), { sel: H.sel, onSelect: i => { H.sel = i; renderTool(); }, empty: 'Noch keine Leases. Auf einem Client: ipconfig /renew' }));
    return;
  }
  if (t === 'o') {
    right.append(el('h4', {}, 'Bereichsoptionen'), toolbar(btn('Optionen konfigurieren…', () => optionsDialog(sc), { primary: true })),
      table(['Optionsname', 'Wert'], [sc.gw && { id: 3, cells: ['003 Router', sc.gw] }, sc.dns && { id: 6, cells: ['006 DNS-Server', sc.dns] }, sc.domain && { id: 15, cells: ['015 DNS-Domänenname', sc.domain] }].filter(Boolean), { empty: 'Keine Optionen konfiguriert. Ohne Router- und DNS-Option bekommen Clients kein Gateway und keinen DNS-Server!' }));
    return;
  }
  right.append(el('p', { class: 'muted pad' }, 'IPv6 wird in der Simulation nicht verwendet.'));
}
function scopeCheck(d, st, self) {
  const a = NET.ip2n(st.start), b = NET.ip2n(st.end), p = NET.parsePrefix(st.mask);
  if (a === null || b === null) return 'Bitte gültige Start- und End-IP-Adressen eingeben.';
  if (p === null) return 'Ungültige Subnetzmaske.';
  if (b < a) return 'Die End-IP-Adresse liegt vor der Start-IP-Adresse.';
  if (!NET.sameNet(a, b, p)) return 'Start und Ende müssen im selben Subnetz liegen.';
  const other = NET.scopesOf(d, true).find(x => x.id !== self && NET.sameNet(x.startN, a, Math.min(x.prefix, p)));
  if (other) return `Der Bereich überschneidet sich mit „${other.name}“.`;
  return null;
}
function scopeWizard(d) {
  wizard('Assistent für neue Bereiche', [
    { name: 'Bereichsname', render: (c, st) => c.append(F.text('Name', st, 'name', { placeholder: 'Klinik' }), F.text('Beschreibung', st, 'desc')), check: st => (st.name || '').trim() ? null : 'Bitte einen Namen eingeben.' },
    { name: 'IP-Adressbereich', render: (c, st) => c.append(el('div', { class: 'two' }, F.text('Start-IP-Adresse', st, 'start', { placeholder: '192.168.10.100' }), F.text('End-IP-Adresse', st, 'end', { placeholder: '192.168.10.200' })), el('div', { class: 'two' }, F.text('Länge', st, 'len', { onInput: v => { const p = NET.parsePrefix(v); if (p !== null) { st.mask = NET.maskStr(p); } } }), F.text('Subnetzmaske', st, 'mask'))), check: st => scopeCheck(d, st) },
    { name: 'Ausschlüsse', render: c => c.append(el('p', { class: 'small' }, 'Ausschlüsse sind Adressen innerhalb des Bereichs, die der Server nicht verteilt. Hier nicht nötig: Server und Drucker liegen außerhalb von .100–.200.')) },
    { name: 'Leasedauer', render: (c, st) => c.append(F.text('Tage', st, 'lease')), check: st => /^\d+$/.test(String(st.lease)) && +st.lease > 0 ? null : 'Bitte eine Anzahl Tage eingeben.' },
    { name: 'DHCP-Optionen', render: (c, st) => c.append(el('p', { class: 'small' }, 'Möchtest du die häufigsten DHCP-Optionen jetzt konfigurieren?'), F.radio(st, 'opt', [['yes', 'Ja, diese Optionen jetzt konfigurieren'], ['no', 'Nein, diese Optionen später konfigurieren']])) },
    { name: 'Router (Standardgateway)', skip: st => st.opt !== 'yes', render: (c, st) => c.append(F.text('IP-Adresse', st, 'gw', { placeholder: '192.168.10.1' })), check: st => !st.gw || NET.ip2n(st.gw) !== null ? null : 'Ungültige IP-Adresse.' },
    { name: 'Domänenname und DNS-Server', skip: st => st.opt !== 'yes', render: (c, st) => c.append(F.text('Übergeordnete Domäne', st, 'domain', { placeholder: 'seepark.local' }), F.text('IP-Adresse des DNS-Servers', st, 'dns', { placeholder: '192.168.10.10' })), check: st => !st.dns || NET.ip2n(st.dns) !== null ? null : 'Ungültige IP-Adresse.' },
    { name: 'Bereich aktivieren', render: (c, st) => c.append(F.radio(st, 'act', [['yes', 'Ja, Bereich jetzt aktivieren'], ['no', 'Nein, Bereich später aktivieren']])) },
  ], (st, box, dlg) => {
    d.services.dhcp.scopes.push({ id: NET.uid('sc'), name: st.name.trim(), desc: st.desc || '', start: st.start.trim(), end: st.end.trim(), prefix: NET.parsePrefix(st.mask), gw: st.opt === 'yes' ? (st.gw || '').trim() : '', dns: st.opt === 'yes' ? (st.dns || '').trim() : '', domain: st.opt === 'yes' ? (st.domain || '').trim().toLowerCase() : '', lease: +st.lease, active: st.act === 'yes' });
    dlg.close(); commit(`Bereich „${st.name}“ angelegt${st.act === 'yes' ? ' und aktiviert' : ''}`);
  }, { state: { len: '24', mask: '255.255.255.0', lease: '8', opt: 'yes', act: 'yes', domain: d.domain || '', dns: d.services.dns.on ? NET.firstIP(d) || '' : '' } });
}
function scopeProps(sc) {
  const st = { name: sc.name, start: sc.start, end: sc.end, mask: NET.maskStr(sc.prefix), lease: String(sc.lease) };
  const d = dev();
  dialog(`Eigenschaften von ${sc.name}`, el('div', {}, F.text('Bereichsname', st, 'name'), el('div', { class: 'two' }, F.text('Start-IP-Adresse', st, 'start'), F.text('End-IP-Adresse', st, 'end')), el('div', { class: 'two' }, F.text('Subnetzmaske', st, 'mask'), F.text('Leasedauer (Tage)', st, 'lease'))), [
    { label: 'OK', primary: true, action: () => { const e = scopeCheck(d, st, sc.id); if (e) { toast(e, true); return false; } Object.assign(sc, { name: st.name.trim() || sc.name, start: st.start.trim(), end: st.end.trim(), prefix: NET.parsePrefix(st.mask), lease: +st.lease || 8 }); commit(); } }, { label: 'Abbrechen' }]);
}
function optionsDialog(sc) {
  const st = { gw: sc.gw || '', dns: sc.dns || '', domain: sc.domain || '' };
  dialog('Bereichsoptionen', el('div', {}, F.text('003 Router', st, 'gw'), F.text('006 DNS-Server', st, 'dns'), F.text('015 DNS-Domänenname', st, 'domain')), [
    { label: 'OK', primary: true, action: () => { if ((st.gw && NET.ip2n(st.gw.trim()) === null) || (st.dns && NET.ip2n(st.dns.trim()) === null)) { toast('Ungültige IP-Adresse.', true); return false; } sc.gw = st.gw.trim(); sc.dns = st.dns.trim(); sc.domain = st.domain.trim().toLowerCase(); commit('Optionen gespeichert. Clients übernehmen sie beim nächsten ipconfig /renew.'); } }, { label: 'Abbrechen' }]);
}

/* ======================= DATENTRÄGERVERWALTUNG ======================= */
function toolDisk(main, d) {
  W.dk = W.dk || { sel: null };
  const K = W.dk;
  const vols = d.disks.flatMap(k => k.vols.map(v => ({ k, v })));
  main.append(head('Datenträgerverwaltung', d.name));
  const selDisk = K.sel && d.disks.find(k => k.id === K.sel.disk);
  const selVol = selDisk && K.sel.vol && selDisk.vols.find(v => v.letter === K.sel.vol);
  const free = k => k.size - k.vols.reduce((a, v) => a + v.size, 0);
  main.append(toolbar(
    btn('Virtuelle Festplatte hinzufügen…', () => { const st = { size: '20' }; dialog('Neue virtuelle Festplatte', el('div', {}, el('p', { class: 'small' }, 'Das entspricht dem Hinzufügen einer Festplatte in der Virtualisierungssoftware (Hyper-V, VirtualBox, VMware) bei ausgeschalteter VM.'), F.text('Größe (GB)', st, 'size')), [{ label: 'OK', primary: true, action: () => { const n = +st.size; if (!(n >= 1 && n <= 2000)) { toast('Größe zwischen 1 und 2000 GB.', true); return false; } NET.addDisk(d, n); commit('Neue Festplatte angeschlossen. Sie ist zunächst offline.'); } }, { label: 'Abbrechen' }]); }, { primary: true }),
    btn('Online schalten', () => { selDisk.online = true; commit(`Datenträger ${selDisk.num} ist online`); }, { disabled: !selDisk || selDisk.online }),
    btn('Datenträgerinitialisierung…', () => { const st = { style: 'GPT' }; dialog('Datenträgerinitialisierung', el('div', {}, el('p', { class: 'small' }, `Datenträger ${selDisk.num} muss initialisiert werden, damit der Logische Datenträger-Manager darauf zugreifen kann.`), F.radio(st, 'style', [['MBR', 'MBR (Master Boot Record)'], ['GPT', 'GPT (GUID-Partitionstabelle) – empfohlen']])), [{ label: 'OK', primary: true, action: () => { selDisk.init = st.style; commit(`Datenträger ${selDisk.num} initialisiert (${st.style})`); } }, { label: 'Abbrechen' }]); }, { disabled: !selDisk || !selDisk.online || !!selDisk.init }),
    btn('Neues einfaches Volume…', () => volumeWizard(d, selDisk, free(selDisk)), { disabled: !selDisk || !selDisk.init || selVol || free(selDisk) < 1 }),
    btn('Volume löschen', () => confirmBox('Volume löschen', `Volume ${selVol.letter}: löschen? Alle Daten und Freigaben darauf gehen verloren.`, () => { selDisk.vols = selDisk.vols.filter(v => v !== selVol); const r = NET.folderByPath(d, selVol.letter + ':\\'); if (r) NET.removeFolder(d, r); K.sel = null; commit('Volume gelöscht'); }), { danger: true, disabled: !selVol || selVol.letter === 'C' })));
  main.append(table(['Volume', 'Layout', 'Typ', 'Dateisystem', 'Status', 'Kapazität'], vols.map(({ k, v }) => ({ id: k.id + v.letter, icon: 'disk', cells: [`${v.label ? v.label + ' ' : ''}(${v.letter}:)`, 'Einfach', 'Basis', v.fs, v.letter === 'C' ? 'Fehlerfrei (Startpartition, Auslagerungsdatei)' : 'Fehlerfrei (Standarddatenpartition)', `${v.size} GB`] }))));
  const map = el('div', { class: 'diskmap' });
  d.disks.forEach(k => {
    const lab = el('div', { class: 'dk-label' + (K.sel?.disk === k.id && !K.sel.vol ? ' sel' : ''), onclick: () => { K.sel = { disk: k.id }; renderTool(); } }, el('b', {}, `Datenträger ${k.num}`), el('span', {}, k.init ? 'Basis' : 'Unbekannt'), el('span', {}, `${k.size} GB`), el('span', { class: k.online ? '' : 'bad' }, !k.online ? 'Offline' : k.init ? 'Online' : 'Nicht initialisiert'));
    const bar = el('div', { class: 'dk-bar' });
    k.vols.forEach(v => bar.append(el('div', { class: 'dk-part' + (K.sel?.vol === v.letter ? ' sel' : ''), style: `flex:${v.size}`, onclick: () => { K.sel = { disk: k.id, vol: v.letter }; renderTool(); } }, el('b', {}, `${v.label || 'Volume'} (${v.letter}:)`), el('span', {}, `${v.size} GB ${v.fs}`), el('span', {}, 'Fehlerfrei'))));
    if (free(k) > 0) bar.append(el('div', { class: 'dk-part free' + (K.sel?.disk === k.id && !K.sel.vol && k.init ? ' sel' : ''), style: `flex:${free(k)}`, onclick: () => { K.sel = { disk: k.id }; renderTool(); } }, el('b', {}, `${free(k)} GB`), el('span', {}, 'Nicht zugeordnet')));
    map.append(el('div', { class: 'dk-row' }, lab, bar));
  });
  main.append(map, el('p', { class: 'tiny muted pad' }, 'Ablauf für eine neue Platte: Festplatte hinzufügen → online schalten → initialisieren (GPT) → im nicht zugeordneten Bereich „Neues einfaches Volume“.'));
}
function volumeWizard(d, disk, max) {
  const letters = 'EFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(l => !NET.usedLetters(d).has(l));
  wizard('Assistent zum Erstellen neuer einfacher Volumes', [
    { name: 'Volumegröße', render: (c, st) => c.append(el('p', { class: 'small' }, `Maximaler Speicherplatz: ${max} GB`), F.text('Größe des einfachen Volumes (GB)', st, 'size')), check: st => +st.size >= 1 && +st.size <= max ? null : `Bitte zwischen 1 und ${max} GB.` },
    { name: 'Laufwerkbuchstaben', render: (c, st) => c.append(F.select('Folgenden Laufwerkbuchstaben zuweisen', st, 'letter', letters.map(l => [l, l + ':']))) },
    { name: 'Partition formatieren', render: (c, st) => c.append(F.select('Dateisystem', st, 'fs', [['NTFS', 'NTFS'], ['ReFS', 'ReFS'], ['exFAT', 'exFAT']]), F.text('Volumebezeichnung', st, 'label'), F.check('Schnellformatierung durchführen', st, 'quick'), el('p', { class: 'tiny muted' }, 'Für Freigaben mit Berechtigungen brauchst du NTFS (oder ReFS). exFAT kennt keine Berechtigungen.')), check: st => st.fs === 'exFAT' ? 'Für die Abteilungsordner bitte NTFS wählen (exFAT hat keine Berechtigungen).' : null },
    { name: 'Fertigstellen', render: (c, st) => c.append(el('ul', {}, el('li', {}, `Größe: ${st.size} GB`), el('li', {}, `Laufwerkbuchstabe: ${st.letter}:`), el('li', {}, `Dateisystem: ${st.fs}`), el('li', {}, `Volumebezeichnung: ${st.label}`))) },
  ], (st, box, dlg) => {
    dlg.setButtons([]);
    progress(box, 'Wird formatiert…', () => { NET.addVolume(d, disk, { letter: st.letter, label: st.label.trim(), fs: st.fs, size: +st.size }); dlg.close(); commit(`Volume ${st.letter}: „${st.label}“ erstellt`); }, 900);
  }, { state: { size: String(max), letter: letters[0], fs: 'NTFS', label: 'Volume', quick: true } });
}

/* ======================= EXPLORER: ORDNER, FREIGABEN, RECHTE ======================= */
const whoLabel = (dir, w) => NET.SPECIALS.includes(w) || (dir && (NET.findGroup(dir, w) || NET.findUser(dir, w))) ? w : `Konto unbekannt (S-1-5-21-…, früher „${w}“)`;
function toolFiles(main, d) {
  W.fx = W.fx || { tab: 'folders', folder: null, sel: null };
  const FX = W.fx;
  const dir = dirFor(d);
  main.append(head('Explorer', d.name), tabs([['folders', 'Ordner'], ['shares', 'Freigaben'], ...(d.services.file.fsrm ? [['quota', 'Kontingente (FSRM)']] : [])], FX.tab, k => { FX.tab = k; renderTool(); }));
  if (FX.tab === 'shares') {
    const sh = d.services.file.shares;
    main.append(toolbar(
      btn('Eigenschaften der Freigabe…', () => { const s = sh[FX.sel]; const f = NET.folderByPath(d, s.path); if (f) folderProps(d, f, 'share'); }, { disabled: FX.sel == null }),
      btn('Zugriffsbasierte Aufzählung an/aus', () => { const s = sh[FX.sel]; s.abe = !s.abe; commit(s.abe ? 'Zugriffsbasierte Aufzählung aktiviert' : 'Zugriffsbasierte Aufzählung deaktiviert'); }, { disabled: FX.sel == null }),
      btn('Freigabe beenden', () => { const s = sh[FX.sel]; confirmBox('Freigabe beenden', `Freigabe „${s.name}“ beenden? Verbundene Benutzer verlieren den Zugriff.`, () => { sh.splice(FX.sel, 1); FX.sel = null; commit('Freigabe beendet'); }); }, { danger: true, disabled: FX.sel == null })),
      table(['Freigabe', 'Lokaler Pfad', 'Freigabeberechtigungen', 'Zugriffsbasierte Aufzählung'], sh.map((s, i) => ({ id: i, icon: 'share', cells: [s.name, s.path, s.perms.map(p => `${whoLabel(dir, p.who)}: ${NET.RIGHTS[p.right]}`).join(', ') || '–', s.abe ? 'Aktiviert' : 'Deaktiviert'] })), { sel: FX.sel, onSelect: i => { FX.sel = i; renderTool(); }, empty: 'Keine Freigaben. Freigeben: Ordner wählen → Eigenschaften → Freigabe.' }),
      el('p', { class: 'tiny muted pad' }, 'Mit zugriffsbasierter Aufzählung sieht jede Person nur die Ordner, die sie auch öffnen darf.'));
    return;
  }
  if (FX.tab === 'quota') {
    d.quotas = d.quotas || [];
    main.append(toolbar(btn('Kontingent erstellen…', () => { const st = { path: 'E:\\Abteilungen\\IT', size: '2' }; dialog('Kontingent erstellen', el('div', {}, F.text('Kontingentpfad', st, 'path'), F.text('Grenze (GB)', st, 'size'), el('p', { class: 'tiny muted' }, 'Hartes Kontingent: Benutzer können die Grenze nicht überschreiten.')), [{ label: 'Erstellen', primary: true, action: () => { if (!NET.folderByPath(d, st.path)) { toast('Diesen Ordner gibt es nicht.', true); return false; } d.quotas.push({ path: NET.folderByPath(d, st.path).path, size: +st.size || 2 }); commit('Kontingent erstellt'); } }, { label: 'Abbrechen' }]); }, { primary: true })),
      table(['Kontingentpfad', 'Grenze', 'Typ'], d.quotas.map((q, i) => ({ id: i, icon: 'folder', cells: [q.path, `${q.size} GB`, 'Hart'] })), { empty: 'Keine Kontingente.' }));
    return;
  }
  const roots = d.folders.filter(f => !f.parent);
  if (!FX.folder || !NET.folderById(d, FX.folder)) FX.folder = (NET.folderByPath(d, 'E:\\') || roots[0]).id;
  const f = NET.folderById(d, FX.folder);
  const mk = list => list.map(x => ({ id: x.id, label: x.parent ? x.name : `${(d.disks.flatMap(k => k.vols).find(v => v.letter + ':' === x.name) || {}).label || 'Lokaler Datenträger'} (${x.name})`, icon: x.parent ? (d.services.file.shares.some(s => s.path.toLowerCase() === x.path.toLowerCase()) ? 'share' : 'folder') : 'disk', children: mk(NET.childFolders(d, x.id)) }));
  const kids = NET.childFolders(d, f.id);
  const selF = FX.sel && NET.folderById(d, FX.sel);
  const target = selF || f;
  main.append(toolbar(
    btn('Neuer Ordner', () => { const st = { name: 'Neuer Ordner' }; dialog('Neuer Ordner', F.text(`Name (in ${f.path})`, st, 'name'), [{ label: 'OK', primary: true, action: () => { const r = NET.addFolder(d, f, st.name); if (typeof r === 'string') { toast(r, true); return false; } FX.sel = r.id; commit(`Ordner ${r.path} angelegt`); } }, { label: 'Abbrechen' }]); }, { primary: true }),
    btn('Eigenschaften', () => folderProps(d, target, 'gen')),
    btn('Freigeben…', () => folderProps(d, target, 'share'), { disabled: !target.parent }),
    btn('Sicherheit…', () => folderProps(d, target, 'sec')),
    btn('Löschen', () => confirmBox('Ordner löschen', `${selF.path} mit allen Unterordnern löschen?`, () => { NET.removeFolder(d, selF); FX.sel = null; commit('Ordner gelöscht'); }), { danger: true, disabled: !selF })));
  main.append(split(tree(mk(roots), FX.folder, id => { FX.folder = id; FX.sel = null; renderTool(); }),
    el('div', {}, el('div', { class: 'pathbar' }, f.path), table(['Name', 'Typ'], [...kids.map(k => ({ id: k.id, icon: d.services.file.shares.some(s => s.path.toLowerCase() === k.path.toLowerCase()) ? 'share' : 'folder', cells: [k.name, 'Dateiordner'] })), ...(f.files || []).map((n, i) => ({ id: 'file' + i, icon: 'gpo', cells: [n, 'Datei'] }))],
      { sel: FX.sel, onSelect: id => { if (!String(id).startsWith('file')) { FX.sel = id; renderTool(); } }, onOpen: id => { if (!String(id).startsWith('file')) { FX.folder = id; FX.sel = null; renderTool(); } }, empty: 'Dieser Ordner ist leer.' }),
      el('p', { class: 'tiny muted pad' }, 'Doppelklick öffnet einen Ordner. Rechte und Freigabe stellst du über „Eigenschaften“ ein.'))));
}
function folderProps(d, f, startTab) {
  const dir = dirFor(d);
  let tab = startTab || 'gen';
  const body = el('div'), content = el('div');
  const share = () => d.services.file.shares.find(s => s.path.toLowerCase() === f.path.toLowerCase());
  const draw = () => {
    body.innerHTML = ''; content.innerHTML = '';
    body.append(tabs([['gen', 'Allgemein'], ['share', 'Freigabe'], ['sec', 'Sicherheit'], ['eff', 'Effektiver Zugriff']], tab, k => { tab = k; draw(); }), content);
    if (tab === 'gen') content.append(el('table', { class: 'tbl props' }, el('tr', {}, el('th', {}, 'Ort'), el('td', {}, f.path)), el('tr', {}, el('th', {}, 'Typ'), el('td', {}, f.parent ? 'Dateiordner' : 'Lokaler Datenträger')), el('tr', {}, el('th', {}, 'Enthält'), el('td', {}, `${NET.childFolders(d, f.id).length} Ordner, ${(f.files || []).length} Dateien`))));
    if (tab === 'share') {
      if (!f.parent) { content.append(el('p', { class: 'small' }, 'Ganze Laufwerke sind über die administrative Freigabe (z. B. E$) nur für Administratoren erreichbar. Gib besser einen Ordner frei.')); return; }
      const sh = share();
      const st = { on: !!sh, name: sh ? sh.name : f.name };
      content.append(el('p', { class: 'small muted' }, 'Erweiterte Freigabe'), F.check('Diesen Ordner freigeben', st, 'on', { onChange: v => {
        if (v) { if (d.services.file.shares.some(s => s.name.toLowerCase() === st.name.toLowerCase())) { toast('Ein Freigabename muss eindeutig sein.', true); draw(); return; } d.services.file.shares.push({ name: st.name, path: f.path, perms: [{ who: 'Jeder', right: 'read' }], abe: false }); if (!d.services.file.on) { d.services.file.on = true; toast('Der Rollendienst Dateiserver wurde automatisch installiert.'); } }
        else d.services.file.shares = d.services.file.shares.filter(s => s !== sh);
        X.changed(false); draw();
      } }));
      if (!sh) return;
      const nameSt = { name: sh.name };
      content.append(el('div', { class: 'row' }, F.text('Freigabename', nameSt, 'name'), btn('Umbenennen', () => { const n = nameSt.name.trim(); if (!/^[^\\/:*?"<>|]{1,80}$/.test(n)) { toast('Ungültiger Name.', true); return; } if (d.services.file.shares.some(s => s !== sh && s.name.toLowerCase() === n.toLowerCase())) { toast('Name schon vergeben.', true); return; } sh.name = n; X.changed(false); draw(); })),
        el('b', { class: 'small' }, 'Freigabeberechtigungen'), aclEditor(dir, () => sh.perms.map(p => ({ ...p, scope: 'all', inherited: '' })), (who, right) => { const e = sh.perms.find(p => p.who === who); if (e) e.right = right; else sh.perms.push({ who, right }); X.changed(false); draw(); }, who => { sh.perms = sh.perms.filter(p => p.who !== who); X.changed(false); draw(); }, { share: true }),
        el('p', { class: 'tiny muted' }, `Netzwerkpfad: \\\\${d.name}\\${sh.name}. Standard ist „Jeder: Lesen“. Üblich: Freigabe großzügig (z. B. Authentifizierte Benutzer: Ändern), genaue Steuerung über NTFS.`));
    }
    if (tab === 'sec') {
      content.append(el('p', { class: 'small muted' }, `Objektname: ${f.path}`),
        aclEditor(dir, () => NET.acesFor(d, f), (who, right, scope) => { const e = f.acl.find(a => a.who === who && a.scope === scope); if (e) e.right = right; else f.acl.push({ who, right, scope }); X.changed(false); draw(); },
          (who, a) => { if (a && a.inherited) { alertBox('Sicherheit', 'Geerbte Berechtigungen können nicht entfernt werden. Deaktiviere zuerst die Vererbung („Erweitert“).'); return; } f.acl = f.acl.filter(x => !(x.who === who && x.scope === a.scope)); X.changed(false); draw(); }),
        el('div', { class: 'row', style: 'margin-top:8px' }, f.parent ? (f.inherit
          ? btn('Erweitert: Vererbung deaktivieren…', () => dialog('Vererbung blockieren', el('p', {}, 'Wie möchtest du mit den aktuell vererbten Berechtigungen verfahren?'), [
            { label: 'Vererbte Berechtigungen in explizite Berechtigungen konvertieren', primary: true, action: () => { NET.disableInherit(d, f, true); X.changed(false); draw(); } },
            { label: 'Alle vererbten Berechtigungen entfernen', danger: true, action: () => { NET.disableInherit(d, f, false); X.changed(false); draw(); } }, { label: 'Abbrechen' }], { wide: true }))
          : btn('Erweitert: Vererbung aktivieren', () => { f.inherit = true; X.changed(false); draw(); })) : el('span', { class: 'tiny muted' }, 'Laufwerkswurzel: keine Vererbung von oben.')),
        el('p', { class: 'tiny muted' }, '„Gilt für“: „Diesen Ordner, Unterordner und Dateien“ wird vererbt, „Nur diesen Ordner“ nicht. „Lesen, nur dieser Ordner“ erlaubt das Öffnen, ohne Zugriff auf die Unterordner zu geben.'));
    }
    if (tab === 'eff') {
      if (!dir) { content.append(el('p', { class: 'small' }, 'Ohne Domäne gibt es hier keine Domänenbenutzer.')); return; }
      const st = { u: dir.users.find(u => !u.builtin)?.sam || dir.users[0].sam };
      const out = el('div');
      const calc = () => {
        out.innerHTML = '';
        const nt = NET.localAccess(d, st.u, f);
        const sh = d.services.file.shares.find(s => f.path.toLowerCase().startsWith(s.path.toLowerCase() + '\\') || f.path.toLowerCase() === s.path.toLowerCase());
        const rows = [['NTFS (lokal am Server)', nt]];
        if (sh) { const sub = f.path.length > sh.path.length ? f.path.slice(sh.path.length + 1) : ''; const a = NET.access(d, st.u, sh.name, sub); rows.push([`Freigabe \\\\${d.name}\\${sh.name}`, a.share], ['Effektiv über das Netzwerk', a.eff]); }
        out.append(el('table', { class: 'tbl props' }, rows.map(([k, v]) => el('tr', {}, el('th', {}, k), el('td', { class: 'r-' + v }, v === 'none' ? 'kein Zugriff' : NET.RIGHTS[v])))),
          el('p', { class: 'tiny muted' }, `Gruppen von ${st.u}: ${NET.groupMembersOf(dir, st.u).join(', ')}. Über das Netzwerk gilt das strengere von Freigabe- und NTFS-Recht.`));
      };
      content.append(F.select('Benutzer', st, 'u', dir.users.map(u => [u.sam, `${u.sam} (${u.display})`]), { onChange: calc }), out); calc();
    }
  };
  draw();
  dialog(`Eigenschaften von ${f.name}`, body, [{ label: 'OK', primary: true, action: () => renderTool() }], { wide: true, onClose: () => renderTool() });
}
function aclEditor(dir, getAces, onSet, onRemove, o = {}) {
  let sel = null;
  const box = el('div');
  const scopeTxt = s => s === 'all' ? 'Diesen Ordner, Unterordner und Dateien' : 'Nur diesen Ordner';
  const draw = () => {
    box.innerHTML = '';
    const aces = getAces();
    const rows = aces.map((a, i) => ({ id: i, icon: 'group', cells: o.share ? [whoLabel(dir, a.who), NET.RIGHTS[a.right]] : [whoLabel(dir, a.who), NET.RIGHTS[a.right], scopeTxt(a.scope), a.inherited || 'nicht geerbt'] }));
    box.append(table(o.share ? ['Gruppe oder Benutzer', 'Berechtigung'] : ['Prinzipal', 'Zugriff', 'Gilt für', 'Geerbt von'], rows, { sel, onSelect: i => { sel = i; draw(); }, empty: 'Keine Einträge – niemand hat Zugriff.' }),
      el('div', { class: 'row' },
        btn('Hinzufügen…', () => pickPrincipal(dir, who => aceDialog(who, null)), {}),
        btn('Bearbeiten…', () => { const a = aces[sel]; if (a.inherited) { alertBox('Sicherheit', 'Geerbte Einträge werden am übergeordneten Ordner geändert – oder du deaktivierst die Vererbung.'); return; } aceDialog(a.who, a); }, { disabled: sel == null }),
        btn('Entfernen', () => { const a = aces[sel]; sel = null; onRemove(a.who, a); }, { danger: true, disabled: sel == null })));
  };
  const aceDialog = (who, a) => {
    const st = { right: a ? a.right : 'read', scope: a ? a.scope : 'all' };
    dialog(`Berechtigung für ${who}`, el('div', {}, F.select('Berechtigung', st, 'right', [['full', 'Vollzugriff'], ['modify', 'Ändern'], ['read', o.share ? 'Lesen' : 'Lesen, Ausführen']]), o.share ? null : F.select('Gilt für', st, 'scope', [['all', scopeTxt('all')], ['this', scopeTxt('this')]])), [
      { label: 'OK', primary: true, action: () => { if (a && !o.share && a.scope !== st.scope) onRemove(a.who, a); onSet(who, st.right, st.scope); } }, { label: 'Abbrechen' }]);
  };
  draw(); return box;
}

/* ======================= DRUCKVERWALTUNG ======================= */
function toolPrint(main, d) {
  const s = d.services.print;
  if (!s.on) { main.append(head('Druckverwaltung'), el('p', { class: 'pad' }, 'Die Rolle Druckserver ist auf diesem Server nicht installiert.')); return; }
  W.pr = W.pr || { node: 'printers', sel: null };
  const P = W.pr;
  const nodes = [{ id: 'root', label: 'Druckserver', icon: 'folder', children: [{ id: 'srv', label: `${d.name} (lokal)`, icon: 'server', children: [{ id: 'drivers', label: 'Treiber', icon: 'folder' }, { id: 'ports', label: 'Anschlüsse', icon: 'folder' }, { id: 'printers', label: 'Drucker', icon: 'printer' }] }] }];
  const right = el('div');
  main.append(head('Druckverwaltung', d.name), split(tree(nodes, P.node, id => { P.node = id; P.sel = null; renderTool(); }), right));
  if (P.node === 'printers') {
    const p = P.sel != null && s.printers[P.sel];
    right.append(el('h4', {}, 'Drucker'), toolbar(btn('Drucker hinzufügen…', () => printerWizard(d), { primary: true }), btn('Eigenschaften…', () => printerProps(d, p), { disabled: !p }), btn('Löschen', () => confirmBox('Drucker löschen', `${p.name} löschen?`, () => { s.printers.splice(P.sel, 1); P.sel = null; commit('Drucker gelöscht'); }), { danger: true, disabled: !p })),
      table(['Druckername', 'Anschluss', 'Treiber', 'Freigegeben', 'Drucken erlaubt für'], s.printers.map((x, i) => ({ id: i, icon: 'printer', cells: [x.name, 'IP_' + x.ip, x.driver, x.shared ? `ja (${x.share})` : 'nein', x.allow.length ? x.allow.join(', ') : 'Jeder'] })), { sel: P.sel, onSelect: i => { P.sel = i; renderTool(); }, onOpen: i => printerProps(d, s.printers[i]), empty: 'Noch keine Drucker. Wähle „Drucker hinzufügen“.' }));
    return;
  }
  if (P.node === 'ports') { right.append(el('h4', {}, 'Anschlüsse'), table(['Anschlussname', 'Beschreibung'], [{ id: 'l', cells: ['LPT1:', 'Druckeranschluss'] }, { id: 'f', cells: ['PORTPROMPT:', 'Lokaler Anschluss'] }, ...s.printers.map((x, i) => ({ id: i, cells: ['IP_' + x.ip, 'Standard-TCP/IP-Port'] }))])); return; }
  if (P.node === 'drivers') { right.append(el('h4', {}, 'Treiber'), table(['Treibername', 'Umgebung'], [...new Set(['Microsoft enhanced Point and Print compatibility driver', ...s.printers.map(x => x.driver)])].map((n, i) => ({ id: i, cells: [n, 'Windows x64'] })))); return; }
  right.append(el('p', { class: 'muted pad' }, 'Wähle „Drucker“, um Drucker anzulegen und freizugeben.'));
}
function printerWizard(d) {
  wizard('Druckerinstallations-Assistent', [
    { name: 'Druckerinstallation', render: (c, st) => c.append(F.radio(st, 'how', [['net', 'Im Netzwerk nach Druckern suchen (nicht verfügbar)', true], ['ip', 'TCP/IP- oder Webdienstedrucker anhand der IP-Adresse oder des Hostnamens hinzufügen'], ['local', 'Neuen Anschluss erstellen und neuen Drucker hinzufügen (nicht nötig)', true]])) },
    { name: 'Druckeradresse', render: (c, st) => c.append(F.text('Hostname oder IP-Adresse', st, 'ip', { placeholder: '192.168.10.50' }), el('p', { class: 'tiny muted' }, 'Der Anschlussname wird automatisch gebildet, z. B. IP_192.168.10.50.')), check: st => {
      if (NET.ip2n((st.ip || '').trim()) === null) return 'Bitte eine gültige IP-Adresse eingeben.';
      if (d.services.print.printers.some(p => p.ip === st.ip.trim())) return 'Für diese Adresse gibt es schon einen Drucker.';
      const dv = NET.state().devices.find(x => NET.firstIP(x) === st.ip.trim());
      st.found = dv ? dv.type === 'printer' ? `Gerät gefunden: ${dv.name}` : `Unter dieser Adresse antwortet ${dv.name} – das ist kein Drucker!` : 'Unter dieser Adresse wurde kein Gerät gefunden. Du kannst trotzdem fortfahren (z. B. Treiber „Generic / Text Only“).';
      return null;
    } },
    { name: 'Treiber', render: (c, st) => c.append(el('p', { class: 'small ' + (/gefunden:/.test(st.found) ? 'okbox' : 'warnbox') }, st.found), F.select('Druckertreiber', st, 'driver', [['Generic / Text Only', 'Generic / Text Only'], ['Microsoft PCL6 Class Driver', 'Microsoft PCL6 Class Driver'], ['Microsoft PS Class Driver', 'Microsoft PS Class Driver']])) },
    { name: 'Druckername und Freigabe', render: (c, st) => c.append(F.text('Druckername', st, 'name', { placeholder: 'Stationsdrucker-1' }), F.check('Diesen Drucker freigeben', st, 'shared'), F.text('Freigabename', st, 'share', { placeholder: 'gleich wie Druckername' }), F.text('Standort', st, 'loc'), F.text('Kommentar', st, 'comment')),
      check: st => { st.name = (st.name || '').trim(); st.share = (st.share || '').trim() || st.name; if (!st.name) return 'Bitte einen Druckernamen eingeben.'; if (d.services.print.printers.some(p => p.name.toLowerCase() === st.name.toLowerCase())) return 'Einen Drucker mit diesem Namen gibt es schon.'; return null; } },
  ], (st, box, dlg) => {
    d.services.print.printers.push({ name: st.name, ip: st.ip.trim(), driver: st.driver, shared: !!st.shared, share: st.share, allow: [], loc: st.loc || '', comment: st.comment || '' });
    dlg.close(); commit(`Drucker ${st.name} installiert${st.shared ? ` und als \\\\${d.name}\\${st.share} freigegeben` : ''}`);
  }, { state: { how: 'ip', driver: 'Generic / Text Only', shared: true } });
}
function printerProps(d, p) {
  if (!p) return;
  const dir = dirFor(d);
  let tab = 'share';
  const st = { shared: p.shared, share: p.share, loc: p.loc || '' };
  const body = el('div'), content = el('div');
  const draw = () => {
    body.innerHTML = ''; content.innerHTML = '';
    body.append(tabs([['gen', 'Allgemein'], ['share', 'Freigabe'], ['sec', 'Sicherheit']], tab, k => { tab = k; draw(); }), content);
    if (tab === 'gen') content.append(el('p', {}, el('b', {}, p.name)), F.text('Standort', st, 'loc'), el('p', { class: 'small' }, `Anschluss IP_${p.ip}, Treiber ${p.driver}`));
    if (tab === 'share') content.append(F.check('Drucker freigeben', st, 'shared'), F.text('Freigabename', st, 'share'), el('p', { class: 'tiny muted' }, `Clients verbinden sich mit \\\\${d.name}\\${st.share || p.name}.`));
    if (tab === 'sec') content.append(el('p', { class: 'small' }, 'Drucken dürfen (leer = Jeder):'), memberList(() => p.allow, redraw => pickPrincipal(dir, n => { if (!p.allow.includes(n)) p.allow.push(n); X.changed(false); redraw(); }, { title: 'Wer darf drucken?' }), n => { p.allow = p.allow.filter(x => x !== n); X.changed(false); }));
  };
  draw();
  dialog(`Eigenschaften von ${p.name}`, body, [{ label: 'OK', primary: true, action: () => { p.shared = st.shared; p.share = (st.share || '').trim() || p.name; p.loc = st.loc; commit(); } }, { label: 'Abbrechen', action: () => renderTool() }], { wide: true });
}

/* ======================= IIS ======================= */
function toolIIS(main, d) {
  const w = d.services.web, st = { title: w.title, body: w.body || '' };
  const ta = el('textarea', { rows: 12, spellcheck: 'false' }, st.body);
  ta.addEventListener('input', () => { st.body = ta.value; });
  main.append(head('Internetinformationsdienste (IIS)-Manager', d.name), el('div', { class: 'pad', style: 'overflow:auto' },
    el('p', {}, ico('server'), ' Sites › Default Web Site (http, Port 80)'),
    F.text('Titel der Startseite', st, 'title'),
    el('label', { class: 'fld' }, el('span', {}, 'Inhalt der Startseite (Leerzeile = neuer Absatz, „## “ = Überschrift)'), ta),
    btn('Übernehmen', () => { w.title = st.title.trim() || 'Willkommen'; w.body = st.body; commit('Webseite aktualisiert. Im Client-Browser neu laden.'); }, { primary: true }),
    el('p', { class: 'tiny muted' }, 'Clients öffnen die Seite im Browser (Reiter Konsole → „Browser“) mit http://<servername>. Für einen Namen wie „intranet“ braucht es einen DNS-Eintrag.')));
}

/* ======================= FIREWALL-WEBOBERFLÄCHE (angelehnt an pfSense) ======================= */
let WF = null;
const fwDev = () => WF && NET.byId(WF.id);
const deep = o => JSON.parse(JSON.stringify(o));
function fwCfg(fw) { return fw.fw.draft || fw.fw; }
function fwDraft(fw) { const F = fw.fw; if (!F.draft) F.draft = { rules: deep(F.rules), nat: deep(F.nat), aliases: deep(F.aliases) }; return F.draft; }
function fwCommit(msg) { X.changed(false); renderFw(); if (msg) toast(msg); }
function openFirewall(fw, page) {
  if (!fw || fw.type !== 'firewall') return;
  WF = { id: fw.id, page: page || 'dash', rIf: 1, natTab: 'pf' };
  $('#fw-overlay')?.remove(); $('#fw-mini')?.remove(); $('#br-overlay') && ($('#br-overlay').hidden = true);
  document.body.append(el('div', { id: 'fw-overlay', class: 'srv-overlay' }));
  renderFw();
}
function closeFw() { $('#fw-overlay')?.remove(); $('#fw-mini')?.remove(); WF = null; X.renderInspector(); X.render(); }
function minimizeFw() {
  const fw = fwDev(); const ov = $('#fw-overlay'); if (!ov) return; ov.hidden = true; $('#fw-mini')?.remove();
  document.body.append(el('button', { id: 'fw-mini', class: 'srv-mini primary', onclick: () => { ov.hidden = false; $('#fw-mini').remove(); renderFw(); } }, `▦ ${fw.name} – Weboberfläche öffnen`));
}
const FW_PAGES = [['dash', 'Dashboard'], ['ifaces', 'Schnittstellen'], ['rules', 'Regeln'], ['nat', 'NAT'], ['aliases', 'Aliase'], ['log', 'Systemprotokoll'], ['states', 'Zustände'], ['diag', 'Diagnose']];
function renderFw() {
  const fw = fwDev(), ov = $('#fw-overlay'); if (!fw || !ov) return;
  const F = fw.fw;
  const scroll = ov.querySelector('.fw-main')?.scrollTop || 0;
  ov.innerHTML = '';
  const main = el('div', { class: 'fw-main' });
  ov.append(el('div', { class: 'srv-win fw-win' },
    el('header', { class: 'srv-title fw-title' }, el('span', { class: 'fw-logo-s' }, '▦'), el('b', {}, fw.name), el('span', { class: 'small' }, `Firewall · LAN ${fw.ifaces[1].ip || '–'} · Paketfilter ${F.enabled ? 'aktiv' : 'AUS'}`),
      el('span', { style: 'flex:1' }), btn('Minimieren', minimizeFw, { title: 'Fenster verkleinern, um die Pakete im Labor zu sehen' }), btn('✕', closeFw, { cls: 'x', title: 'Schließen' })),
    el('nav', { class: 'fw-nav' }, FW_PAGES.map(([k, l]) => el('button', { class: WF.page === k ? 'active' : '', onclick: () => { WF.page = k; renderFw(); } }, l))),
    F.draft ? el('div', { class: 'fw-banner' }, el('span', {}, 'Die Konfiguration wurde geändert. Die Änderungen müssen angewendet werden, damit sie wirksam werden.'),
      btn('Änderungen anwenden', () => { F.rules = F.draft.rules; F.nat = F.draft.nat; F.aliases = F.draft.aliases; F.draft = null; F.states = []; F.natStates = []; fwCommit('Änderungen angewendet. Die Zustandstabelle wurde geleert.'); }, { primary: true }),
      btn('Verwerfen', () => { F.draft = null; fwCommit('Änderungen verworfen'); })) : null,
    main));
  ({ dash: fwDash, ifaces: fwIfaces, rules: fwRules, nat: fwNat, aliases: fwAliases, log: fwLogPage, states: fwStates, diag: fwDiag })[WF.page](main, fw);
  main.scrollTop = scroll;
}
const fwIf = (fw, i) => NET.fwIfName(fw, i);
function fwDash(m, fw) {
  const F = fw.fw;
  m.append(el('div', { class: 'fw-cards' },
    el('section', { class: 'fw-card' }, el('h4', {}, 'Systeminformationen'), el('table', { class: 'tbl props' },
      el('tr', {}, el('th', {}, 'Name'), el('td', {}, fw.name)),
      el('tr', {}, el('th', {}, 'System'), el('td', {}, 'Firewall-Simulation 1.0 (Paketfilter mit Zustandstabelle)')),
      el('tr', {}, el('th', {}, 'Paketfilter'), el('td', {}, el('span', { class: F.enabled ? 'ok-txt' : 'bad-txt' }, F.enabled ? 'aktiv' : 'ausgeschaltet'), ' ', btn(F.enabled ? 'Ausschalten (nur Test)' : 'Einschalten', () => { F.enabled = !F.enabled; fwCommit(F.enabled ? 'Paketfilter eingeschaltet' : 'Paketfilter AUS – alles wird durchgelassen'); }, { danger: F.enabled }))),
      el('tr', {}, el('th', {}, 'Zustände'), el('td', {}, `${F.states.length} Einträge`)),
      el('tr', {}, el('th', {}, 'Regeln'), el('td', {}, `${F.rules.length} aktiv${F.draft ? ' · Änderungen offen' : ''}`)))),
    el('section', { class: 'fw-card' }, el('h4', {}, 'Schnittstellen'), table(['Name', 'Port', 'IPv4', 'Status'], fw.ifaces.map((f, i) => ({ id: i, cells: [fwIf(fw, i), f.name, f.ip ? `${f.ip}/${f.prefix}` : '–', NET.neighbor(fw, i) ? '▲ verbunden' : '▼ kein Kabel'] })))),
    el('section', { class: 'fw-card wide' }, el('h4', {}, 'Letzte Einträge im Firewall-Protokoll'), F.log.length ? table(['Aktion', 'Schnittstelle', 'Quelle', 'Ziel', 'Protokoll', 'Regel'], F.log.slice(-8).reverse().map(l => ({ id: l.n, cls: l.act === 'pass' ? '' : 'fw-blk', cells: [l.act === 'pass' ? '✓ erlaubt' : l.act === 'reject' ? '⊘ abgelehnt' : '✕ gesperrt', l.ifn, l.src, l.dst, l.proto, l.rule] }))) : el('p', { class: 'muted small' }, 'Noch keine Einträge. Gesperrte Pakete erscheinen hier automatisch.'))));
}
function fwIfaces(m, fw) {
  const FS = fw.fw;
  m.append(el('p', { class: 'small muted' }, 'WAN ist die Verbindung nach außen (Internet), LAN das interne Netz. Weitere Netze (OPT1, OPT2) kannst du umbenennen, z. B. in DMZ. Änderungen an Schnittstellen wirken sofort.'));
  fw.ifaces.forEach((f, i) => {
    const st = { desc: fwIf(fw, i), ip: f.ip, mask: f.ip ? `${f.prefix}` : '24', helper: f.helper || '', gw: FS.gwWan || '' };
    m.append(el('section', { class: 'fw-card' }, el('h4', {}, `${fwIf(fw, i)} `, el('span', { class: 'muted small' }, `(${f.name}${NET.neighbor(fw, i) ? ', verbunden mit ' + NET.neighbor(fw, i).dev.name : ', kein Kabel'})`)),
      el('div', { class: 'two' }, F.text('Beschreibung', st, 'desc', { disabled: i < 2 }), F.text('IPv4-Adresse', st, 'ip', { placeholder: 'z. B. 192.168.50.1' })),
      el('div', { class: 'two' }, F.text('Präfixlänge (CIDR)', st, 'mask', { placeholder: '24' }), i === 0 ? F.text('Upstream-Gateway (Standardroute)', st, 'gw', { placeholder: 'leer = keins' }) : F.text('DHCP-Relay an Server', st, 'helper', { placeholder: 'z. B. 192.168.10.10' })),
      i === 0 ? el('div', {}, F.check('Private Netze blockieren (RFC 1918 als Absender auf WAN sperren)', FS, 'blockPriv', { onChange: () => fwCommit() }), F.check('Bogon-Netze blockieren (in der Simulation ohne Wirkung)', FS, 'blockBogon', { onChange: () => fwCommit() })) : null,
      btn('Speichern', () => {
        const pf = NET.parsePrefix(st.mask);
        if (st.ip && NET.ip2n(st.ip.trim()) === null) { toast('Ungültige IPv4-Adresse.', true); return; }
        if (pf === null) { toast('Ungültige Präfixlänge.', true); return; }
        if (i === 0 && st.gw && NET.ip2n(st.gw.trim()) === null) { toast('Ungültiges Gateway.', true); return; }
        if (i > 0 && st.helper && NET.ip2n(st.helper.trim()) === null) { toast('Ungültige Relay-Adresse.', true); return; }
        if (i >= 2) FS.ifdesc[i] = st.desc.trim().toUpperCase() || NET.FW_IF[i];
        f.ip = st.ip.trim(); f.prefix = pf; if (i === 0) FS.gwWan = st.gw.trim(); else f.helper = st.helper.trim();
        fwCommit(`${fwIf(fw, i)} gespeichert`);
      }, { primary: true })));
  });
}
const PORTS = [['any', 'beliebig'], ['80', 'HTTP (80)'], ['443', 'HTTPS (443)'], ['53', 'DNS (53)'], ['445', 'SMB (445)'], ['88', 'Kerberos (88)'], ['389', 'LDAP (389)'], ['3389', 'RDP (3389)'], ['9100', 'Druck RAW (9100)'], ['custom', 'Andere / Bereich / Alias …']];
function fwRules(m, fw) {
  const C = fwCfg(fw), i = WF.rIf;
  m.append(tabs(fw.ifaces.map((f, k) => [k, fwIf(fw, k)]), i, k => { WF.rIf = k; renderFw(); }));
  const list = C.rules.filter(r => r.iface === i);
  const move = (r, d) => { const D = fwDraft(fw); const all = D.rules; const mine = all.filter(x => x.iface === i); const idx = mine.findIndex(x => x.id === r.id); const j = idx + d; if (j < 0 || j >= mine.length) return; const a = all.findIndex(x => x.id === mine[idx].id), b = all.findIndex(x => x.id === mine[j].id); [all[a], all[b]] = [all[b], all[a]]; fwCommit(); };
  const del = r => { const D = fwDraft(fw); D.rules = D.rules.filter(x => x.id !== r.id); fwCommit('Regel gelöscht (noch nicht angewendet)'); };
  const copy = r => { const D = fwDraft(fw); const c = deep(D.rules.find(x => x.id === r.id)); c.id = NET.uid('r'); c.system = false; c.descr = (c.descr || '') + ' (Kopie)'; D.rules.splice(D.rules.findIndex(x => x.id === r.id) + 1, 0, c); fwCommit(); };
  const toggle = r => { const D = fwDraft(fw); const x = D.rules.find(y => y.id === r.id); x.disabled = !x.disabled; fwCommit(); };
  const t = el('table', { class: 'mmc-table fw-rules' }, el('thead', {}, el('tr', {}, ['', 'Aktion', 'Protokoll', 'Quelle', 'Port', 'Ziel', 'Port', 'Beschreibung', ''].map(h => el('th', {}, h)))));
  const tb = el('tbody'); t.append(tb);
  list.forEach((r, k) => tb.append(el('tr', { class: (r.disabled ? 'fw-off ' : '') + (r.system ? 'fw-sys' : ''), ondblclick: () => !r.system && ruleDialog(fw, r) },
    el('td', {}, el('input', { type: 'checkbox', checked: !r.disabled, disabled: !!r.system, title: 'Regel aktiv', onchange: () => toggle(r) })),
    el('td', {}, el('span', { class: 'fw-act ' + r.action }, r.action === 'pass' ? '✓ Erlauben' : r.action === 'reject' ? '⊘ Ablehnen' : '✕ Sperren')),
    el('td', {}, r.proto === 'any' ? 'alle' : r.proto), el('td', {}, NET.fwSpecText(fw, r.src)), el('td', {}, r.sport === 'any' ? '*' : r.sport),
    el('td', {}, NET.fwSpecText(fw, r.dst)), el('td', {}, r.dport === 'any' ? '*' : r.dport), el('td', {}, r.descr || '', r.log ? el('span', { class: 'tag', style: 'margin-left:6px' }, 'Log') : null),
    el('td', { class: 'fw-btns' }, r.system ? el('span', { class: 'muted tiny' }, 'System') : [btn('↑', () => move(r, -1), { disabled: k === 0, title: 'nach oben' }), btn('↓', () => move(r, 1), { disabled: k === list.length - 1, title: 'nach unten' }), btn('✎', () => ruleDialog(fw, r), { title: 'bearbeiten' }), btn('⧉', () => copy(r), { title: 'kopieren' }), btn('🗑', () => del(r), { title: 'löschen' })]))));
  tb.append(el('tr', { class: 'fw-default' }, el('td'), el('td', {}, el('span', { class: 'fw-act block' }, '✕ Sperren')), el('td', {}, 'alle'), el('td', {}, 'beliebig'), el('td', {}, '*'), el('td', {}, 'beliebig'), el('td', {}, '*'), el('td', {}, 'Standard-Sperrregel: alles, was oben nicht erlaubt ist'), el('td')));
  m.append(el('div', { class: 'fw-toolbar' }, btn('＋ Regel oben hinzufügen', () => ruleDialog(fw, null, 'top'), { primary: true }), btn('＋ Regel unten hinzufügen', () => ruleDialog(fw, null, 'bottom'))), t,
    el('p', { class: 'small muted' }, `Regeln auf „${fwIf(fw, i)}“ gelten für Pakete, die an dieser Schnittstelle hereinkommen. Sie werden von oben nach unten geprüft, die erste passende entscheidet. Antworten auf erlaubte Verbindungen dürfen automatisch zurück (Zustandstabelle).`));
}
function specToState(s, pre) { const o = {}; o[pre + 'type'] = s.type === 'ifnet' || s.type === 'ifaddr' ? `${s.type}:${s.iface}` : s.type; o[pre + 'val'] = s.value || ''; o[pre + 'not'] = !!s.not; return o; }
function stateToSpec(st, pre) { const t = st[pre + 'type']; const [type, iface] = t.split(':'); const s = { type }; if (iface != null) s.iface = +iface; if (type === 'host' || type === 'net') s.value = (st[pre + 'val'] || '').trim(); if (st[pre + 'not']) s.not = true; return s; }
function addrValid(fw, s) { if (s.type !== 'host' && s.type !== 'net') return true; const v = s.value; if (!v) return false; if (fwCfg(fw).aliases.some(a => a.name.toLowerCase() === v.toLowerCase())) return true; if (s.type === 'host') return NET.ip2n(v) !== null; const [a, p] = v.split('/'); return NET.ip2n(a) !== null && /^\d+$/.test(p || '') && +p <= 32; }
function portValid(fw, v) { v = String(v || '').trim(); if (!v || v === 'any') return true; if (fwCfg(fw).aliases.some(a => a.type === 'port' && a.name.toLowerCase() === v.toLowerCase())) return true; return v.split(',').every(x => /^\d{1,5}(-\d{1,5})?$/.test(x.trim())); }
function ruleDialog(fw, rule, where) {
  const typeOpts = [['any', 'beliebig'], ['host', 'Einzelner Host oder Alias'], ['net', 'Netz (CIDR) oder Alias'], ['self', 'Diese Firewall (alle Adressen)'], ...fw.ifaces.flatMap((f, i) => [[`ifnet:${i}`, `${fwIf(fw, i)}-Netz`], [`ifaddr:${i}`, `${fwIf(fw, i)}-Adresse`]])];
  const r = rule ? deep(rule) : NET.fwRule({ iface: WF.rIf });
  const known = PORTS.some(p => p[0] === String(r.dport));
  const st = { action: r.action, disabled: r.disabled, iface: String(r.iface), proto: r.proto, ...specToState(r.src, 's'), ...specToState(r.dst, 'd'), sport: r.sport, dsel: known ? String(r.dport) : 'custom', dport: known ? '' : r.dport, log: r.log, descr: r.descr };
  const box = el('div');
  const draw = () => {
    box.innerHTML = '';
    const ports = st.proto === 'TCP' || st.proto === 'UDP' || st.proto === 'TCP/UDP';
    box.append(el('div', { class: 'two' }, F.select('Aktion', st, 'action', [['pass', 'Erlauben (pass)'], ['block', 'Sperren (block) – still verwerfen'], ['reject', 'Ablehnen (reject) – Absage zurückschicken']]), F.select('Schnittstelle', st, 'iface', fw.ifaces.map((f, i) => [String(i), fwIf(fw, i)]))),
      el('div', { class: 'two' }, F.select('Protokoll', st, 'proto', [['any', 'alle'], ['TCP', 'TCP'], ['UDP', 'UDP'], ['TCP/UDP', 'TCP/UDP'], ['ICMP', 'ICMP (z. B. Ping)']], { onChange: draw }), el('div', {}, F.check('Regel deaktivieren', st, 'disabled'), F.check('Pakete dieser Regel protokollieren', st, 'log'))),
      el('h4', {}, 'Quelle'), el('div', { class: 'two' }, F.select('Typ', st, 'stype', typeOpts, { onChange: draw }), st.stype === 'host' || st.stype === 'net' ? F.text(st.stype === 'host' ? 'Adresse oder Alias' : 'Netz/Präfix oder Alias', st, 'sval', { placeholder: st.stype === 'host' ? '192.168.10.10' : '192.168.10.0/24' }) : el('span')),
      F.check('Umkehren (alles AUSSER dieser Quelle)', st, 'snot'),
      ports ? F.text('Quellport (meist „any“ – Clients nutzen zufällige Ports)', st, 'sport') : null,
      el('h4', {}, 'Ziel'), el('div', { class: 'two' }, F.select('Typ', st, 'dtype', typeOpts, { onChange: draw }), st.dtype === 'host' || st.dtype === 'net' ? F.text(st.dtype === 'host' ? 'Adresse oder Alias' : 'Netz/Präfix oder Alias', st, 'dval', { placeholder: st.dtype === 'host' ? '192.168.50.10' : '192.168.50.0/24' }) : el('span')),
      F.check('Umkehren (alles AUSSER diesem Ziel)', st, 'dnot'),
      ports ? el('div', { class: 'two' }, F.select('Zielport', st, 'dsel', PORTS, { onChange: draw }), st.dsel === 'custom' ? F.text('Port, Liste, Bereich oder Alias', st, 'dport', { placeholder: '8080 · 80,443 · 1000-2000' }) : el('span')) : null,
      F.text('Beschreibung', st, 'descr', { placeholder: 'z. B. Haus B darf ins Internet' }));
  };
  draw();
  dialog(rule ? 'Regel bearbeiten' : 'Neue Firewall-Regel', box, [{ label: 'Speichern', primary: true, action: () => {
    const src = stateToSpec(st, 's'), dst = stateToSpec(st, 'd');
    if (!addrValid(fw, src) || !addrValid(fw, dst)) { toast('Quelle oder Ziel ist ungültig (IP-Adresse, Netz mit /Präfix oder Alias-Name).', true); return false; }
    const ports = st.proto === 'TCP' || st.proto === 'UDP' || st.proto === 'TCP/UDP';
    const dport = !ports ? 'any' : st.dsel === 'custom' ? (st.dport || 'any').trim() : st.dsel;
    if (ports && (!portValid(fw, dport) || !portValid(fw, st.sport))) { toast('Ungültiger Port.', true); return false; }
    const out = { ...r, action: st.action, disabled: !!st.disabled, iface: +st.iface, proto: st.proto, src, dst, sport: ports ? (String(st.sport || 'any').trim() || 'any') : 'any', dport, log: !!st.log, descr: (st.descr || '').trim() };
    const D = fwDraft(fw);
    if (rule) D.rules[D.rules.findIndex(x => x.id === rule.id)] = out;
    else if (where === 'top') { const firstIdx = D.rules.findIndex(x => x.iface === out.iface && !x.system); const sysLast = D.rules.reduce((a, x, k) => x.iface === out.iface && x.system ? k : a, -1); D.rules.splice(firstIdx >= 0 ? Math.max(firstIdx, sysLast + 1) : D.rules.length, 0, out); }
    else D.rules.push(out);
    WF.rIf = out.iface; fwCommit('Regel gespeichert – zum Aktivieren „Änderungen anwenden“');
  } }, { label: 'Abbrechen' }], { wide: true });
}
function fwNat(m, fw) {
  const C = fwCfg(fw);
  m.append(tabs([['pf', 'Port-Weiterleitung'], ['out', 'Ausgehend']], WF.natTab, k => { WF.natTab = k; renderFw(); }));
  if (WF.natTab === 'out') {
    const st = { mode: C.nat.outbound };
    m.append(el('section', { class: 'fw-card' }, el('h4', {}, 'Ausgehendes NAT'), F.radio(st, 'mode', [['auto', 'Automatisch: Absender aus internen Netzen werden beim Verlassen über WAN durch die WAN-Adresse ersetzt'], ['off', 'Deaktiviert: keine Übersetzung (dann kennt das Internet die privaten Adressen nicht – Antworten kommen nicht zurück)']], { onChange: v => { fwDraft(fw).nat.outbound = v; fwCommit(); } }),
      el('p', { class: 'small muted' }, `WAN-Adresse: ${fw.ifaces[0].ip || '–'}. Private Adressen (10.x, 172.16–31.x, 192.168.x) werden im Internet nicht geroutet. Deshalb übersetzt die Firewall sie in ihre öffentliche Adresse und merkt sich, wohin die Antwort gehört.`)));
    return;
  }
  const del = f => { const D = fwDraft(fw); D.nat.forwards = D.nat.forwards.filter(x => x.id !== f.id); fwCommit('Weiterleitung gelöscht (noch nicht angewendet)'); };
  m.append(el('div', { class: 'fw-toolbar' }, btn('＋ Port-Weiterleitung hinzufügen', () => pfDialog(fw, null), { primary: true })),
    table(['Schnittstelle', 'Protokoll', 'Ziel (WAN)', 'Externer Port', 'Interne IP', 'Interner Port', 'Beschreibung', ''], C.nat.forwards.map(f => ({ id: f.id, cells: [fwIf(fw, 0), f.proto, `${fw.ifaces[0].ip || 'WAN-Adresse'}`, f.extPort, f.target, f.targetPort || f.extPort, f.descr || '', el('span', { class: 'fw-btns' }, btn('✎', () => pfDialog(fw, f)), btn('🗑', () => del(f)))] })), { empty: 'Keine Port-Weiterleitungen. Damit macht man einen internen Server (z. B. in der DMZ) von außen erreichbar.' }),
    el('p', { class: 'small muted' }, 'Eine Port-Weiterleitung übersetzt nur die Adresse. Damit das Paket durchkommt, braucht es zusätzlich eine Regel auf WAN, die den Zugriff auf die interne Adresse erlaubt – der Dialog kann sie automatisch anlegen.'));
}
function pfDialog(fw, f) {
  const st = f ? { ...f, addRule: false } : { proto: 'TCP', extPort: '80', target: '', targetPort: '', descr: '', addRule: true };
  dialog(f ? 'Port-Weiterleitung bearbeiten' : 'Neue Port-Weiterleitung', el('div', {},
    el('div', { class: 'two' }, F.select('Protokoll', st, 'proto', [['TCP', 'TCP'], ['UDP', 'UDP'], ['TCP/UDP', 'TCP/UDP']]), F.text(`Externer Port (an ${fw.ifaces[0].ip || 'WAN'})`, st, 'extPort')),
    el('div', { class: 'two' }, F.text('Interne Ziel-IP', st, 'target', { placeholder: '192.168.50.10' }), F.text('Interner Port (leer = gleich)', st, 'targetPort')),
    F.text('Beschreibung', st, 'descr'), f ? null : F.check('Zugehörige Filterregel auf WAN hinzufügen', st, 'addRule')), [
    { label: 'Speichern', primary: true, action: () => {
      if (NET.ip2n((st.target || '').trim()) === null) { toast('Bitte eine gültige interne IP-Adresse angeben.', true); return false; }
      if (!/^\d{1,5}(-\d{1,5})?$/.test(String(st.extPort).trim()) || (st.targetPort && !/^\d{1,5}$/.test(String(st.targetPort).trim()))) { toast('Ungültiger Port.', true); return false; }
      const D = fwDraft(fw);
      const out = { id: f ? f.id : NET.uid('pf'), proto: st.proto, extPort: String(st.extPort).trim(), target: st.target.trim(), targetPort: String(st.targetPort || '').trim(), descr: (st.descr || '').trim() };
      if (f) D.nat.forwards[D.nat.forwards.findIndex(x => x.id === f.id)] = out; else D.nat.forwards.push(out);
      if (st.addRule) D.rules.push(NET.fwRule({ iface: 0, proto: out.proto, dst: { type: 'host', value: out.target }, dport: out.targetPort || out.extPort, descr: `NAT: ${out.descr || out.target}` }));
      fwCommit('Port-Weiterleitung gespeichert – zum Aktivieren „Änderungen anwenden“');
    } }, { label: 'Abbrechen' }], { wide: true });
}
function fwAliases(m, fw) {
  const C = fwCfg(fw);
  const del = a => { const D = fwDraft(fw); D.aliases = D.aliases.filter(x => x.name !== a.name); fwCommit('Alias gelöscht'); };
  m.append(el('p', { class: 'small muted' }, 'Aliase sind Namen für Gruppen von Adressen, Netzen oder Ports. In Regeln schreibt man dann z. B. „SERVER_LAN“ statt jede IP einzeln. Ändert sich ein Server, passt man nur den Alias an.'),
    el('div', { class: 'fw-toolbar' }, btn('＋ Alias hinzufügen', () => aliasDialog(fw, null), { primary: true })),
    table(['Name', 'Typ', 'Werte', 'Beschreibung', ''], C.aliases.map(a => ({ id: a.name, cells: [a.name, { host: 'Host(s)', net: 'Netz(e)', port: 'Port(s)' }[a.type], a.values.join(', '), a.descr || '', el('span', { class: 'fw-btns' }, btn('✎', () => aliasDialog(fw, a)), btn('🗑', () => del(a)))] })), { empty: 'Keine Aliase.' }));
}
function aliasDialog(fw, a) {
  const st = a ? { name: a.name, type: a.type, values: a.values.join('\n'), descr: a.descr || '' } : { name: '', type: 'host', values: '', descr: '' };
  const ta = el('textarea', { rows: 5, spellcheck: 'false' }, st.values); ta.addEventListener('input', () => { st.values = ta.value; });
  dialog(a ? 'Alias bearbeiten' : 'Neuer Alias', el('div', {}, el('div', { class: 'two' }, F.text('Name (Buchstaben, Ziffern, _)', st, 'name', { disabled: !!a }), F.select('Typ', st, 'type', [['host', 'Host(s)'], ['net', 'Netz(e)'], ['port', 'Port(s)']])),
    el('label', { class: 'fld' }, el('span', {}, 'Werte (einer pro Zeile)'), ta), F.text('Beschreibung', st, 'descr')), [
    { label: 'Speichern', primary: true, action: () => {
      const name = st.name.trim(); if (!/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(name)) { toast('Ungültiger Name.', true); return false; }
      const vals = st.values.split('\n').map(x => x.trim()).filter(Boolean);
      const okv = vals.length && vals.every(v => st.type === 'port' ? /^\d{1,5}(-\d{1,5})?$/.test(v) : st.type === 'host' ? NET.ip2n(v) !== null : (() => { const [x, p] = v.split('/'); return NET.ip2n(x) !== null && /^\d+$/.test(p || '') && +p <= 32; })());
      if (!okv) { toast(st.type === 'port' ? 'Bitte gültige Ports angeben.' : st.type === 'host' ? 'Bitte gültige IP-Adressen angeben.' : 'Bitte Netze im Format 192.168.10.0/24 angeben.', true); return false; }
      const D = fwDraft(fw);
      if (!a && D.aliases.some(x => x.name.toLowerCase() === name.toLowerCase())) { toast('Diesen Namen gibt es schon.', true); return false; }
      const out = { name, type: st.type, values: vals, descr: st.descr.trim() };
      if (a) D.aliases[D.aliases.findIndex(x => x.name === a.name)] = out; else D.aliases.push(out);
      fwCommit('Alias gespeichert – zum Aktivieren „Änderungen anwenden“');
    } }, { label: 'Abbrechen' }], { wide: true });
}
function fwLogPage(m, fw) {
  const F = fw.fw;
  m.append(el('div', { class: 'fw-toolbar' }, btn('Protokoll leeren', () => { F.log = []; fwCommit(); }), el('span', { class: 'muted small' }, 'Gesperrte Pakete der Standard-Sperrregel werden immer protokolliert, erlaubte nur bei Regeln mit „Log“.')),
    table(['Nr.', 'Aktion', 'Schnittstelle', 'Quelle', 'Ziel', 'Protokoll', 'Regel'], F.log.slice().reverse().map(l => ({ id: l.n, cls: l.act === 'pass' ? '' : 'fw-blk', cells: [String(l.n), l.act === 'pass' ? '✓ erlaubt' : l.act === 'reject' ? '⊘ abgelehnt' : '✕ gesperrt', l.ifn, l.src, l.dst, l.proto, l.rule] })), { empty: 'Das Protokoll ist leer.' }));
}
function fwStates(m, fw) {
  const F = fw.fw;
  m.append(el('div', { class: 'fw-toolbar' }, btn('Zustände zurücksetzen', () => { F.states = []; F.natStates = []; fwCommit('Zustandstabelle geleert'); }), el('span', { class: 'muted small' }, 'Jede erlaubte Verbindung steht hier. Antworten darauf dürfen ohne eigene Regel zurück.')),
    table(['Schnittstelle', 'Protokoll', 'Quelle', 'Ziel', 'Status', 'Regel'], F.states.slice().reverse().map((x, k) => ({ id: k, cells: [x.iface, x.proto, x.ap != null ? `${x.a}:${x.ap}` : x.a, x.bp != null ? `${x.b}:${x.bp}` : x.b, 'ESTABLISHED', x.rule || ''] })), { empty: 'Keine Zustände.' }),
    F.natStates.length ? el('h4', {}, `NAT-Zuordnungen (${F.natStates.length})`) : null,
    F.natStates.length ? table(['Protokoll', 'Intern', 'Extern (Gegenstelle)'], F.natStates.slice().reverse().map((x, k) => ({ id: k, cells: [x.proto, `${x.internal}${x.port != null ? ':' + x.port : ''}`, x.remote] }))) : null);
}
function fwDiag(m, fw) {
  WF.diag = WF.diag || { host: '192.168.10.10' };
  const out = el('pre', { class: 'info' }, WF.diagOut || 'Hier erscheint das Ergebnis.');
  m.append(el('section', { class: 'fw-card' }, el('h4', {}, 'Ping von der Firewall aus'), el('p', { class: 'small muted' }, 'Pakete, die die Firewall selbst verschickt, werden nicht von den Regeln gefiltert.'),
    el('div', { class: 'row' }, F.text('Ziel-Host', WF.diag, 'host'), btn('Ping', () => { const sim = X.runOnDevice(fw, 'ping ' + WF.diag.host.trim()); WF.diagOut = sim && sim.out.join('\n'); renderFw(); }, { primary: true })), out));
}
X.openFirewall = openFirewall;
X.refreshFirewall = () => { if (WF && $('#fw-overlay') && !$('#fw-overlay').hidden) renderFw(); };

/* ---------- Anbindung ---------- */
X.openServer = openServer;
X.joinDialog = joinDialog;
X.serverWindowOpenFor = () => W && W.id;
X.refreshServerWindow = () => { if (W && $('#srv-overlay') && !$('#srv-overlay').hidden) renderWin(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) { stack[stack.length - 1](); e.stopPropagation(); } }, true);
})();
