/* Rundgänge (geführtes Intro) für das Intranet der Klinik am Seepark.
   Jeder Rundgang besteht aus Schritten. Ein Schritt hebt eine Stelle der Seite hervor
   und zeigt daneben eine Karte mit Text und „Weiter“. Manche Schritte sind zum Mitmachen
   (warte: Bedingung) – dann geht es automatisch weiter, sobald die Aufgabe erledigt ist. */
(() => {
  'use strict';
  const X = new Proxy({}, { get: (_, k) => (window.SEEPARK || {})[k] });
  const $ = (s, r = document) => r.querySelector(s);
  const KEY = 'seepark-tour-gesehen';
  const KEY_NO = 'seepark-tour-nicht-fragen';
  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const markSeen = id => { const s = seen(); if (!s.includes(id)) { s.push(id); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* egal */ } } };
  const page = () => (location.hash.replace('#', '') || 'start').split('/')[0];
  const devs = () => (typeof NET !== 'undefined' && NET.state ? NET.state().devices : []) || [];
  const firstOf = type => devs().find(d => d.type === type && (!NET.isUp || NET.isUp(d)));
  const devEl = d => d && $(`#devs .dev[data-id="${d.id}"]`);
  const selDev = () => X.ui && X.ui.sel ? NET.byId(X.ui.sel) : null;
  const ipOf = d => { const i = d && (d.ifaces || []).find(f => f.ip); return i ? i.ip : ''; };
  const closeServer = () => { const o = $('#srv-overlay'); if (!o) return; const b = [...o.querySelectorAll('.srv-title button')].find(x => x.title === 'Schließen' || x.textContent.trim() === '✕'); b ? b.click() : o.remove(); };
  const selectTool = () => $('#tools button[data-tool="select"]')?.click();

  /* ======================== Rundgänge ======================== */
  const TOURS = [
    {
      id: 'willkommen', titel: 'Willkommen – die Seite im Überblick', seite: 'start', dauer: '3 Min.',
      steps: [
        { page: 'start', titel: 'Willkommen im IT-Simulator!', text: 'Dieser kurze Rundgang zeigt dir, was du hier alles machen kannst. Klicke auf <b>Weiter</b> oder drücke <kbd>→</kbd>. Mit <kbd>Esc</kbd> kannst du jederzeit abbrechen.' },
        { page: 'start', ziel: '#nav', titel: 'Die Navigation', text: 'Oben erreichst du alle Bereiche. Wir schauen sie uns der Reihe nach an.', pos: 'bottom' },
        { page: 'start', ziel: '.hero-actions', titel: 'Schnellstart', text: 'Von hier springst du direkt ins Netzwerk-Labor oder zu den Lernpfaden.' },
        { page: 'start', ziel: '#status-list', titel: 'Systemstatus', text: 'Hier siehst du auf einen Blick, welche Server und Dienste im Labor gerade laufen – wie in einem echten Klinik-Intranet.' },
        { page: 'labor', ziel: '#canvas-wrap', titel: 'Das Netzwerk-Labor', text: 'Das Herzstück: Hier baust du Netze aus PCs, Switches, Routern, Servern und Firewalls, verkabelst sie und schickst Pakete hindurch. Dazu gibt es einen eigenen, ausführlichen Rundgang.', pos: 'right' },
        { page: 'lernpfade', ziel: '#lessons', titel: 'Lernpfade', text: 'Schritt-für-Schritt-Lektionen von „Was ist eine IP-Adresse?“ bis zur Firewall. Jede Lektion prüft am Ende automatisch, ob du alles richtig gemacht hast.', pos: 'top' },
        { page: 'fehlersuche', ziel: '#tickets', titel: 'Fehlersuche', text: 'Störungstickets wie im echten IT-Support: Ein Netz ist kaputt, du findest und behebst den Fehler. Die Sterne zeigen die Schwierigkeit.', pos: 'top' },
        { page: 'wochenaufgabe', ziel: '#week', titel: 'Wochenaufgabe', text: 'Die große Aufgabe der Woche. Alle Erfolgskontrollen werden live geprüft – grün heißt erledigt.', pos: 'top' },
        { page: 'hardware', ziel: '.hw-stage', titel: 'Hardware-Werkstatt', text: 'Schau in die Geräte hinein: Explosionszeichnung, Mainboard-Plan und Bauteiltausch mit Kompatibilitätsprüfung.', pos: 'left' },
        { page: 'sicherheit', ziel: '#sec-root', titel: 'IT-Sicherheit', text: 'Angriffe simulieren und abwehren: IDS, SIEM, Härtung – dazu ISMS und BSI IT-Grundschutz.', pos: 'bottom' },
        { page: 'server', ziel: '#srv-dynamic', titel: 'Server & Dienste', text: 'Übersicht über alle Server im Labor mit ihren Rollen (AD, DNS, DHCP, Web …) und die Soll-Konfiguration aus dem Szenario.', pos: 'bottom' },
        { page: 'hilfe', ziel: '#tour-list', titel: 'Hilfe und alle Rundgänge', text: 'Auf der Hilfe-Seite findest du Anleitungen und kannst jeden Rundgang erneut starten.', pos: 'bottom' },
        { ziel: '#tour-btn', titel: 'Rundgang zu jeder Seite', text: 'Auf jeder Seite startet dieser Knopf den passenden Rundgang. Ein Punkt am Knopf zeigt, dass es für diese Seite noch etwas Neues zu entdecken gibt. Viel Spaß!', pos: 'bottom' }
      ]
    },
    {
      id: 'labor', titel: 'Netzwerk-Labor bedienen', seite: 'labor', dauer: '5 Min.',
      steps: [
        { page: 'labor', vorher: selectTool, titel: 'Das Netzwerk-Labor', text: 'In diesem Rundgang lernst du die wichtigsten Handgriffe. Bei zwei Schritten machst du selbst mit – es geht dann automatisch weiter.' },
        { page: 'labor', ziel: '#palette', titel: 'Geräte', text: 'Ziehe ein Gerät auf die Arbeitsfläche oder klicke es einfach an. Es bekommt automatisch einen Namen.', pos: 'right' },
        { page: 'labor', ziel: '#tools', titel: 'Werkzeuge', text: '<b>Auswählen</b> (<kbd>V</kbd>) zum Anklicken und Verschieben, <b>Kabel</b> (<kbd>K</kbd>) zum Verbinden zweier Geräte, <b>Paket senden</b>, <b>Bereich</b> (<kbd>B</kbd>) für beschriftete Rahmen und <b>Löschen</b>.', pos: 'right' },
        { page: 'labor', ziel: () => $('#preset')?.parentElement, titel: 'Vorlagen', text: 'Fertige Netze laden, z. B. „Klinik gesamt“ oder „Klinik mit Firewall und DMZ“. Darunter: <b>Netzwerk prüfen</b>, <b>Einpassen</b> und dein Netz als Datei speichern oder laden.', pos: 'right' },
        { page: 'labor', ziel: '#canvas-wrap', titel: 'Die Arbeitsfläche', text: 'Freie Fläche ziehen verschiebt die Ansicht, das Mausrad zoomt. Geräte ziehst du mit „Auswählen“ an ihren Platz.', pos: 'right' },
        {
          page: 'labor', interaktiv: true, skipIf: () => !firstOf('server'),
          ziel: () => devEl(firstOf('server')), pos: 'right',
          titel: 'Mitmachen: Server anklicken',
          text: () => `Klicke jetzt auf den Server <b>${firstOf('server')?.name || ''}</b>.`,
          warte: () => selDev()?.type === 'server'
        },
        { page: 'labor', ziel: '#inspector', titel: 'Einstellungen des Geräts', text: 'Rechts erscheinen die Einstellungen des gewählten Geräts: Name, IP-Adresse, Gateway, DNS. Bei Servern gibt es den Reiter <b>Verwaltung</b> für die Rollen – ein <b>Doppelklick</b> auf den Server öffnet die Windows-Serververwaltung.', pos: 'left' },
        {
          page: 'labor', interaktiv: true, skipIf: () => !firstOf('pc'),
          vorher: (st) => {
            const pc = firstOf('pc'); if (!pc || !X.ui) return;
            X.ui.sel = pc.id; X.ui.selLink = null; X.ui.tab = 'console'; X.render(); X.renderInspector();
            st.start = (X.ui.consoles[pc.id] || []).length; st.pc = pc.id;
            setTimeout(() => $('.con-in input')?.focus(), 50);
          },
          ziel: () => $('.con-in') && $('.con-in').closest('.lab-right'), pos: 'left',
          titel: 'Mitmachen: Konsole',
          text: () => { const s = firstOf('server'), pc = firstOf('pc'); return `Das ist die Eingabeaufforderung von <b>${pc?.name || 'dem PC'}</b>. Tippe <code>ipconfig</code>${s && ipOf(s) ? ` oder <code>ping ${ipOf(s)}</code>` : ''} und drücke <kbd>Enter</kbd>. Die Knöpfe unter der Konsole tippen Befehle für dich ein.`; },
          warte: (st) => ((X.ui.consoles[st.pc] || []).length > st.start)
        },
        { page: 'labor', ziel: '.simbar', titel: 'Pakete verfolgen', text: 'Jedes Paket landet unten in der Liste. Klicke ein Ereignis an und rechts daneben siehst du den Inhalt Schicht für Schicht (Ethernet, IP, TCP …).', pos: 'top' },
        { page: 'labor', ziel: '.sim-controls', titel: 'Simulation steuern', text: 'Abspielen, Schritt für Schritt oder anhalten, Tempo einstellen und ARP-Pakete ein- oder ausblenden.', pos: 'top' },
        { page: 'labor', ziel: '#btn-check', titel: 'Netzwerk prüfen', text: 'Findet typische Fehler wie IP-Konflikte, falsches Gateway oder fehlenden DNS. Die Hinweise erscheinen rechts.', pos: 'right' },
        { page: 'labor', ziel: '.zoom', titel: 'Fertig!', text: 'Mit + und − zoomst du. Mehr Übung gibt es in den <b>Lernpfaden</b> – dort führt dich jede Lektion durch eine Aufgabe.', pos: 'left' }
      ]
    },
    {
      id: 'serververwaltung', titel: 'Windows-Serververwaltung', seite: 'server', dauer: '2 Min.',
      steps: [
        { page: 'labor', titel: 'Die Serververwaltung', text: 'Jeder Server im Labor hat eine nachgebaute Windows-Server-Oberfläche: Server-Manager, Active Directory, Gruppenrichtlinien, DNS, DHCP, Datenträger und Freigaben. Wir öffnen sie jetzt.', skipIf: () => !firstOf('server') },
        {
          page: 'labor', skipIf: () => !firstOf('server'),
          vorher: () => { const d = devs().find(x => x.type === 'server' && /DC/i.test(x.name)) || firstOf('server'); if (d && X.openServer && !$('#srv-overlay')) X.openServer(d); },
          ziel: '.srv-nav', titel: 'Werkzeuge', text: 'Links wählst du das Werkzeug – wie im Startmenü von Windows Server. Was fehlt, wird erst nach Installation der passenden Rolle im Server-Manager sichtbar.', pos: 'right'
        },
        { page: 'labor', skipIf: () => !$('#srv-overlay'), ziel: '.srv-main', titel: 'Arbeitsbereich', text: 'Hier arbeitest du: Rollen hinzufügen, zum Domänencontroller heraufstufen, Benutzer und OUs anlegen, GPOs bearbeiten …', pos: 'left' },
        { page: 'labor', skipIf: () => !$('#srv-overlay'), ziel: '.srv-title', titel: 'Minimieren und Schließen', text: '<b>Minimieren</b> verkleinert das Fenster, damit du im Labor zusehen kannst, wie Pakete laufen. Wiederöffnen: Doppelklick auf den Server.', pos: 'bottom', nachher: closeServer }
      ]
    },
    {
      id: 'lernpfade', titel: 'Lernpfade, Fehlersuche und Wochenaufgabe', seite: 'lernpfade', dauer: '2 Min.',
      steps: [
        { page: 'lernpfade', ziel: '#lessons', titel: 'Lernpfade', text: 'Die Lektionen sind nach Themen gruppiert. „Starten“ lädt das passende Netz und öffnet unten im Labor eine Anleitung. Dein vorheriges Netz wird gesichert und kann wiederhergestellt werden.', pos: 'top' },
        { page: 'lernpfade', ziel: () => $('#lessons .lesson') || $('#lessons > *:nth-child(2)'), titel: 'Eine Lektion', text: 'Jede Lektion hat Ziele und eine automatische Prüfung. Grün heißt bestanden.', pos: 'bottom' },
        { page: 'fehlersuche', ziel: '#ticket-filter', titel: 'Tickets filtern', text: 'Wähle Schwierigkeit oder Thema. Gelöste Tickets merkt sich der Browser.', pos: 'bottom' },
        { page: 'fehlersuche', ziel: '#tickets', titel: 'Störungstickets', text: 'Ticket öffnen → das kaputte Netz wird geladen → Fehler finden und beheben → „Prüfen“. Geprüft wird so, als würden alle Geräte neu starten.', pos: 'top' },
        { page: 'wochenaufgabe', ziel: '#week', titel: 'Wochenaufgabe', text: 'Hier stehen alle Erfolgskontrollen der Woche und ihr aktueller Stand. Wenn du im Labor arbeitest, aktualisiert sich diese Liste von selbst.', pos: 'top' }
      ]
    },
    {
      id: 'hardware', titel: 'Hardware-Werkstatt', seite: 'hardware', dauer: '2 Min.',
      steps: [
        { page: 'hardware', ziel: '#hw-devs', titel: 'Gerät wählen', text: 'Links stehen alle Geräte aus dem Labor. Klicke eines an, um hineinzuschauen.', pos: 'right' },
        { page: 'hardware', ziel: '#hw-viewtabs', titel: 'Ansichten', text: '<b>Explosionszeichnung</b> (3D, frei drehbar), <b>Mainboard-Plan</b> mit allen Steckplätzen und <b>Vorder-/Rückseite & Strom</b> mit Anschlüssen und LEDs.', pos: 'bottom' },
        { page: 'hardware', ziel: '#hw-explode-row', titel: 'Auseinanderbauen', text: 'Mit dem Regler oder dem Knopf baust du das Gerät auseinander. Ziehen dreht, das Mausrad zoomt, Doppelklick setzt zurück.', pos: 'bottom' },
        { page: 'hardware', ziel: '#hw-gizmo', titel: 'Orientierungskugel', text: 'Ein Klick auf eine Richtung zeigt die passende Ansicht (vorn, oben, seitlich), ⌂ führt zurück zur Grundansicht.', pos: 'left' },
        { page: 'hardware', ziel: '#hw-panel', titel: 'Bauteile tauschen', text: 'Rechts siehst du die Bauteile und kannst sie tauschen. Passt etwas nicht (Sockel, RAM-Typ, Netzteil zu schwach), gibt es eine Meldung. Ein ausgeschaltetes Gerät ist im Labor offline!', pos: 'left' }
      ]
    },
    {
      id: 'sicherheit', titel: 'IT-Sicherheit', seite: 'sicherheit', dauer: '2 Min.',
      steps: [
        { page: 'sicherheit', ziel: '#sec-root', titel: 'IT-Sicherheit', text: 'Hier verteidigst du die Klinik gegen simulierte Angriffe. Grundlage ist die Vorlage „Sicherheits-Szenario“ mit Angreifer, Gast-Laptop und SIEM-Server.', pos: 'bottom' },
        { page: 'sicherheit', skipIf: () => !!$('.sec-status'), ziel: () => [...document.querySelectorAll('#sec-root button.primary')].find(b => /Szenario laden/.test(b.textContent)), titel: 'Szenario laden', text: 'Ein Klick hier lädt das Sicherheits-Szenario ins Labor. Danach erscheinen Reiter für Angriffe, IDS, SIEM, Abwehr und Übungen.', pos: 'bottom' },
        { page: 'sicherheit', skipIf: () => !$('.sec-status'), ziel: '.sec-status', titel: 'Lagebild', text: 'Der Status zeigt, wie gut die Klinik gerade geschützt ist und ob Angriffe laufen.', pos: 'bottom' },
        { page: 'sicherheit', skipIf: () => !$('.sec-tabs'), ziel: '.sec-tabs', titel: 'Reiter', text: 'Von Angriff über Erkennung (IDS/SIEM) und Abwehr bis zu Übungen, Vorfallbericht sowie ISMS & IT-Grundschutz.', pos: 'bottom' },
        { page: 'sicherheit', titel: 'Tipp', text: 'Angriffe startest du in der Konsole des Geräts <b>ANGREIFER</b> im Labor – <code>help</code> zeigt alle Befehle. Danach schaust du hier, was erkannt wurde.' }
      ]
    }
  ];
  const BY_PAGE = { start: 'willkommen', labor: 'labor', lernpfade: 'lernpfade', fehlersuche: 'lernpfade', wochenaufgabe: 'lernpfade', hardware: 'hardware', sicherheit: 'sicherheit', server: 'serververwaltung', hilfe: 'willkommen' };

  /* ======================== Engine ======================== */
  let T = null; // { tour, i, st, timer, root, … }
  const PAD = 6;

  function build() {
    const root = document.createElement('div');
    root.id = 'tour';
    root.innerHTML = '<div class="tour-dim"></div><div class="tour-spot"></div>' +
      '<div class="tour-block" data-b="t"></div><div class="tour-block" data-b="r"></div><div class="tour-block" data-b="b"></div><div class="tour-block" data-b="l"></div><div class="tour-block tour-cover"></div>' +
      '<div class="tour-card" role="dialog" aria-live="polite"><div class="tour-head"><span class="tour-count"></span><button class="tour-x" title="Rundgang beenden (Esc)">✕</button></div>' +
      '<h3 class="tour-title"></h3><div class="tour-text"></div><div class="tour-task"></div><div class="tour-bar"><i></i></div>' +
      '<div class="tour-btns"><button class="tour-back">← Zurück</button><span style="flex:1"></span><button class="tour-next primary">Weiter →</button></div></div>';
    document.body.append(root);
    root.querySelector('.tour-x').onclick = () => end(false);
    root.querySelector('.tour-back').onclick = () => go(T.i - 1, -1);
    root.querySelector('.tour-next').onclick = () => go(T.i + 1, 1);
    return root;
  }

  function start(id) {
    const tour = TOURS.find(t => t.id === id) || TOURS[0];
    if (T) end(false, true);
    $('#tour-offer')?.remove();
    T = { tour, i: -1, st: {}, root: build() };
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    T.timer = setInterval(tick, 300);
    go(0, 1);
  }

  function end(done, silent) {
    if (!T) return;
    const s = T.tour.steps[T.i]; try { s && s.nachher && s.nachher(T.st); } catch { /* egal */ }
    clearInterval(T.timer); T.root.remove();
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', place);
    const tour = T.tour; T = null;
    markSeen(tour.id); updateBtn();
    if (!silent && X.toast) X.toast(done ? `Rundgang „${tour.titel}“ abgeschlossen. Du kannst ihn über „? Rundgang“ jederzeit wiederholen.` : 'Rundgang beendet. Über „? Rundgang“ kannst du ihn neu starten.');
  }

  const val = (v, st) => typeof v === 'function' ? v(st) : v;
  function target(s) {
    if (!s.ziel) return null;
    let e = null; try { e = typeof s.ziel === 'function' ? s.ziel(T.st) : $(s.ziel); } catch { e = null; }
    if (!e || !e.getBoundingClientRect) return null;
    const r = e.getBoundingClientRect();
    return r.width || r.height ? e : null;
  }

  async function go(i, dir) {
    if (!T) return;
    const old = T.tour.steps[T.i];
    if (old && old.nachher && i !== T.i) { try { old.nachher(T.st); } catch { /* egal */ } }
    const steps = T.tour.steps;
    if (i >= steps.length) return end(true);
    if (i < 0) i = 0;
    const s = steps[i];
    T.i = i; T.st = {}; T.done = false; T.busy = true;
    if (s.page && page() !== s.page) { location.hash = '#' + s.page; await wait(250); }
    if (!T) return;
    try { if (s.skipIf && s.skipIf()) { T.busy = false; return go(i + dir, dir || 1); } } catch { /* weiter */ }
    try { s.vorher && s.vorher(T.st); } catch (e) { console.warn('Rundgang:', e); }
    // auf das Ziel warten (Seiten werden teils verzögert aufgebaut)
    let el = null;
    for (let k = 0; k < 20 && s.ziel && !(el = target(s)); k++) await wait(100);
    if (!T || T.i !== i) return;
    T.el = el; T.busy = false;
    if (el) { const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) el.scrollIntoView({ block: r.height > innerHeight - 120 ? 'start' : 'center' }); }
    fill(s); place();
  }

  function fill(s) {
    const R = T.root, n = T.tour.steps.length;
    R.querySelector('.tour-count').textContent = `${T.tour.titel} · Schritt ${T.i + 1} von ${n}`;
    R.querySelector('.tour-title').textContent = val(s.titel, T.st);
    R.querySelector('.tour-text').innerHTML = val(s.text, T.st);
    R.querySelector('.tour-bar i').style.width = `${Math.round((T.i + 1) / n * 100)}%`;
    R.querySelector('.tour-back').disabled = T.i === 0;
    const task = R.querySelector('.tour-task');
    task.className = 'tour-task'; task.textContent = '';
    if (s.interaktiv) { task.classList.add('on'); task.textContent = '👉 Du bist dran – es geht automatisch weiter.'; }
    setNext(s);
    R.classList.toggle('interaktiv', !!s.interaktiv);
    R.classList.toggle('frei', !T.el);
    if (!s.interaktiv) setTimeout(() => R.querySelector('.tour-next')?.focus({ preventScroll: true }), 30);
  }
  function setNext(s) {
    const b = T.root.querySelector('.tour-next'), last = T.i === T.tour.steps.length - 1;
    b.textContent = s.interaktiv && !T.done ? 'Überspringen' : last ? 'Fertig ✓' : 'Weiter →';
    b.classList.toggle('primary', !(s.interaktiv && !T.done));
  }

  function tick() {
    if (!T || T.busy) return;
    const s = T.tour.steps[T.i];
    if (s.ziel && (!T.el || !document.contains(T.el) || !T.el.getBoundingClientRect().width)) { T.el = target(s); T.root.classList.toggle('frei', !T.el); }
    if (s.interaktiv && !T.done && s.warte) {
      let ok = false; try { ok = s.warte(T.st); } catch { ok = false; }
      if (ok) {
        T.done = true; setNext(s);
        const task = T.root.querySelector('.tour-task'); task.className = 'tour-task on ok'; task.textContent = '✓ Geschafft!';
        const i = T.i; setTimeout(() => { if (T && T.i === i) go(i + 1, 1); }, 1100);
      }
    }
    place();
  }

  function place() {
    if (!T) return;
    const R = T.root, card = R.querySelector('.tour-card'), spot = R.querySelector('.tour-spot');
    const s = T.tour.steps[T.i]; if (!s) return;
    const W = innerWidth, H = innerHeight, M = 12;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const blk = k => R.querySelector(`.tour-block[data-b="${k}"]`);
    const set = (e, x, y, w, h) => Object.assign(e.style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
    if (!T.el) {
      spot.style.display = 'none';
      ['t', 'r', 'b', 'l'].forEach(k => set(blk(k), 0, 0, 0, 0)); set(R.querySelector('.tour-cover'), 0, 0, W, H);
      card.style.left = Math.round((W - cw) / 2) + 'px'; card.style.top = Math.round((H - ch) / 2) + 'px';
      card.dataset.pos = 'mitte'; return;
    }
    const r = T.el.getBoundingClientRect();
    const top = T.el.closest('.top') || T.el.closest('#tour') ? 0 : ($('.top')?.getBoundingClientRect().bottom || 0);
    const x = Math.max(0, r.left - PAD), y = Math.max(top, r.top - PAD), x2 = Math.min(W, r.right + PAD), y2 = Math.min(H, r.bottom + PAD);
    spot.style.display = 'block'; set(spot, x, y, x2 - x, y2 - y);
    set(blk('t'), 0, 0, W, y); set(blk('b'), 0, y2, W, H - y2); set(blk('l'), 0, y, x, y2 - y); set(blk('r'), x2, y, W - x2, y2 - y);
    // nicht interaktiv: auch das Ziel selbst gegen Klicks schützen
    if (s.interaktiv) set(R.querySelector('.tour-cover'), 0, 0, 0, 0); else set(R.querySelector('.tour-cover'), x, y, x2 - x, y2 - y);
    // Karte platzieren
    const room = { bottom: H - y2, top: y, right: W - x2, left: x };
    const fits = p => (p === 'bottom' || p === 'top') ? room[p] >= ch + M * 2 : room[p] >= cw + M * 2;
    let p = s.pos && fits(s.pos) ? s.pos : ['bottom', 'right', 'left', 'top'].find(fits);
    let cx, cy;
    const cxMid = Math.min(Math.max(M, (x + x2) / 2 - cw / 2), W - cw - M), cyMid = Math.min(Math.max(70, (y + y2) / 2 - ch / 2), H - ch - M);
    if (p === 'bottom') { cx = cxMid; cy = y2 + M; }
    else if (p === 'top') { cx = cxMid; cy = y - ch - M; }
    else if (p === 'right') { cx = x2 + M; cy = cyMid; }
    else if (p === 'left') { cx = x - cw - M; cy = cyMid; }
    else { p = 'innen'; cx = Math.min(Math.max(M, x2 - cw - M * 2), W - cw - M); cy = Math.min(Math.max(M, y2 - ch - M * 2), H - ch - M); }
    card.dataset.pos = p;
    card.style.left = Math.round(cx) + 'px'; card.style.top = Math.round(cy) + 'px';
  }

  function onKey(e) {
    if (!T) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (typing) return;
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && !e.target.closest('.tour-card button'))) { e.preventDefault(); e.stopPropagation(); go(T.i + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(T.i - 1, -1); }
    else if (!T.tour.steps[T.i].interaktiv && /^[a-z]$/i.test(e.key)) { e.stopPropagation(); } // Kürzel des Labors während des Rundgangs sperren
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ======================== Einstiegspunkte ======================== */
  function updateBtn() {
    const b = $('#tour-btn'); if (!b) return;
    const id = BY_PAGE[page()] || 'willkommen';
    b.classList.toggle('neu', !seen().includes(id));
    b.title = `Rundgang: ${(TOURS.find(t => t.id === id) || TOURS[0]).titel}`;
    document.querySelectorAll('#tour-list button[data-tour]').forEach(x => { x.querySelector('.tour-seen').textContent = seen().includes(x.dataset.tour) ? ' · ✓ gesehen' : ''; });
  }

  function offer() {
    if (seen().length || localStorage.getItem(KEY_NO) || T) return;
    const o = document.createElement('div'); o.id = 'tour-offer'; o.className = 'tour-offer';
    o.innerHTML = '<b>Neu hier?</b><p>Ein kurzer Rundgang zeigt dir in 3 Minuten, wie alles funktioniert.</p><div class="tour-btns"><button class="primary" data-a="go">Rundgang starten</button><button data-a="later">Später</button><button class="linkbtn" data-a="no">Nicht mehr fragen</button></div>';
    o.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      o.remove();
      if (a === 'go') start('willkommen');
      if (a === 'no') { try { localStorage.setItem(KEY_NO, '1'); } catch { /* egal */ } }
    };
    document.body.append(o);
  }

  function init() {
    // Knopf in der Kopfzeile
    const nav = $('#nav');
    if (nav && !$('#tour-btn')) {
      const b = document.createElement('button');
      b.id = 'tour-btn'; b.className = 'tour-btn'; b.type = 'button'; b.innerHTML = '<span aria-hidden="true">?</span> Rundgang';
      b.onclick = () => start(BY_PAGE[page()] || 'willkommen');
      nav.after(b);
    }
    // Startseite
    const ha = $('.hero-actions');
    if (ha && !$('#tour-start')) {
      const a = document.createElement('a'); a.id = 'tour-start'; a.className = 'btn'; a.href = '#start'; a.textContent = '▶ Rundgang starten';
      a.onclick = e => { e.preventDefault(); start('willkommen'); };
      ha.append(a);
    }
    // Hilfe-Seite: Liste aller Rundgänge
    const h = $('#page-hilfe .wrap h1');
    if (h && !$('#tour-list')) {
      const c = document.createElement('article'); c.className = 'card tour-list'; c.id = 'tour-list';
      c.innerHTML = '<h3>Rundgänge</h3><p class="muted small">Geführte Einführungen: Die Seite zeigt dir Schritt für Schritt, wo was ist. Weiter mit Klick oder <kbd>→</kbd>, Abbrechen mit <kbd>Esc</kbd>.</p>';
      const ul = document.createElement('div'); ul.className = 'tour-items';
      TOURS.forEach(t => {
        const b = document.createElement('button'); b.type = 'button';
        b.dataset.tour = t.id;
        b.innerHTML = `<b>${t.titel}</b><span class="muted small">${t.steps.length} Schritte · ca. ${t.dauer}<span class="tour-seen"></span></span>`;
        b.onclick = () => start(t.id);
        ul.append(b);
      });
      c.append(ul); h.after(c);
    }
    window.addEventListener('hashchange', updateBtn);
    updateBtn();
    setTimeout(offer, 900);
  }

  window.SEEPARK_TOUR = { start, end: () => end(false), list: TOURS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
