# IT-Simulator · Klinik am Seepark

Eine browserbasierte Lernumgebung für die IT-Systemadministration: ein **Netzwerk-Labor im Stil von Packet Tracer**, eine **simulierte Windows-Server-Verwaltung** und eine **Firewall angelehnt an pfSense** – eingebettet in das Intranet der fiktiven *Klinik am Seepark*.

Alles läuft offline in einem normalen Browser. Es gibt keine Installation, keinen Server und keine externen Abhängigkeiten.

> Die Klinik am Seepark und alle Personen sind frei erfunden. Das Projekt ist für den Unterricht gedacht und ersetzt keine echten Server oder virtuellen Maschinen.

---

## Schnellstart

1. Repository herunterladen (`Code → Download ZIP`) oder klonen:
   ```bash
   git clone https://github.com/rmpt29/IT-Simulator.git
   ```
2. `index.html` im Browser öffnen (Firefox, Chrome, Edge …).

Beim ersten Besuch bietet die Seite einen **Rundgang** an. Er zeigt Schritt für Schritt, wo was ist (Weiter mit Klick oder `→`, Abbrechen mit `Esc`). Über den Knopf **? Rundgang** oben rechts startet jederzeit der Rundgang zur aktuellen Seite, auf der Hilfe-Seite stehen alle Rundgänge: Überblick, Netzwerk-Labor (mit Mitmach-Schritten), Serververwaltung, Lernpfade/Fehlersuche/Wochenaufgabe, Hardware-Werkstatt und IT-Sicherheit.

Das Labor speichert den aktuellen Stand im Browser (`localStorage`). Netze lassen sich über **Exportieren / Importieren** als `.json` weitergeben.

---

## Was der Simulator kann

### Netzwerk-Labor
- Router, Switches, Server, PCs, Drucker und Firewalls per Drag & Drop platzieren und verkabeln
- **Bereiche** (beschriftete Rahmen) für Abteilungen, Gebäude oder Netze
- Konfiguration von IP-Adresse, Maske, Gateway, DNS, DHCP-Relay und statischen Routen
- **Pakete sichtbar verfolgen**: Jedes Paket läuft als farbiger Punkt über die Kabel. Das aktive Kabel leuchtet auf, und am Ziel bleibt eine Markierung stehen
- Ereignisliste mit Erklärung jedes Schritts und Paketinhalt nach Schichten (Ethernet, IPv4, TCP/UDP, Anwendung)
- Abspielen, Pause, Einzelschritt, Tempo, Abbrechen
- **Konsole** je Gerät, z. B. `ipconfig`, `ping`, `tracert`, `nslookup`, `arp`, `net use`, `gpupdate`, `gpresult`, `whoami /groups`, `dir`, `icacls`, `dcdiag`, `show ip route`, `show mac address-table`, `pfctl …`
- **Browser** im Client: Webseiten werden über DNS, TCP und HTTP geladen, inklusive echter Fehlerseiten (DNS-Fehler, Verbindung abgelehnt, Zeitüberschreitung)
- „Netzwerk prüfen“ findet typische Fehler (IP-Konflikte, falsches Gateway, fehlender DNS …)

Simuliert werden ARP, Switching mit MAC-Tabellen, Routing mit TTL, DHCP (DORA, Relay, Autorisierung), DNS (Zonen, dynamische Einträge, SRV), TCP-Handshake, HTTP, SMB, Kerberos, LDAP und Drucken über RAW (Port 9100).

### Windows-Server-Verwaltung
Doppelklick auf einen Server öffnet eine Verwaltungsoberfläche:

| Werkzeug | Funktionen |
|---|---|
| Server-Manager | Lokaler Server (Name, feste IP, Domäne), Assistent „Rollen und Features hinzufügen“, Heraufstufen zum Domänencontroller, DHCP-Konfiguration abschließen |
| AD-Benutzer und -Computer | OUs, Benutzer, Gruppen, Mitgliedschaften, Computerkonten, Verschieben, Schutz vor versehentlichem Löschen |
| Gruppenrichtlinienverwaltung | GPOs erstellen und verknüpfen, Vererbung, Sicherheitsfilterung, Modellierung, Editor (Laufwerke, Drucker, Bildschirmsperre, Kennwortrichtlinie, USB-Sperre …) |
| DNS / DHCP | Zonen und Host-Einträge, Bereiche, Optionen, Leases, Autorisierung |
| Datenträgerverwaltung | Festplatte hinzufügen, online schalten, initialisieren, Volume anlegen |
| Explorer | Ordner, NTFS-Rechte mit Vererbung, Freigaben, zugriffsbasierte Aufzählung, effektiver Zugriff |
| Druckverwaltung | Drucker per IP hinzufügen, freigeben, Berechtigungen |

Clients treten der Domäne bei, melden sich mit Kerberos an, bekommen GPOs, verbinden Laufwerke und drucken. Rechte und Gruppenrichtlinien werden dabei tatsächlich berechnet.

### Hardware-Werkstatt
- Isometrische **Explosionszeichnung** von PC, Server, Switch, Router und Firewall, animiert auseinander- und zusammenbaubar, mit der Maus in alle Richtungen drehbar, Orientierungskugel mit Standardansichten (oben, vorne, rechts …), Aufdruck der Steckplätze auf dem Mainboard (CPU, RAM, GPU, SSD …), Bauteilname beim Überfahren mit der Maus
- **Mainboard-Plan**: maßstabsgetreue Draufsicht nach echten Layouts (ATX, Micro-ATX, Dual-Sockel-Server) mit allen Steckplätzen und den eingebauten Teilen; Bauteile stecken auch in der Explosionszeichnung in ihren echten Plätzen (RAM in A2/B2, GPU im ersten x16-Slot, NVMe im M.2-Slot, RAID-Karte im Riser)
- **Bauteile tauschen** (CPU, Mainboard, RAM, GPU, Netzteil, Kühler, Speicher, Gehäuse) mit Kompatibilitätsprüfung: Sockel, DDR4/DDR5, ECC-RDIMM, integrierte Grafik, Netzteilleistung, Formfaktor, Kühlleistung; Startfehler mit Kontroll-LEDs (CPU/DRAM/VGA/BOOT)
- **Intel und AMD im Vergleich**: Sockel (LGA/PGA), Kernarten, Grafik, RAM, Server-CPUs (Xeon/EPYC)
- **Strom und LEDs**: Netzkabel an der Steckdosenleiste ein- und ausstecken, Einschalter, Power-, Festplatten-, Link- und Aktivitäts-LEDs, redundante Server-Netzteile
- **Gekoppelt mit dem Labor**: Switch-Ports zeigen die Kabel aus dem Labor und blinken bei Verkehr; ausgeschaltete oder nicht startende Geräte sind im Labor offline

### IT-Sicherheit: Red Team und Blue Team
Eigene Seite mit dem **Sicherheits-Szenario**: Angreifer im Internet, ein fremder Laptop an einer offenen Netzwerkdose, SIEM-Server, IDS/IPS auf der Firewall. Alle Angriffe sind reine Simulation im Browser – es entsteht kein echter Angriffscode.

- **Red Team**: Angriffskarten nach MITRE ATT&CK – Portscan, Ping-Sweep, Password Spraying, Phishing mit Makro, SQL-Injection, ARP-Spoofing, fremder DHCP-Server, Anmeldedaten abgreifen, Lateral Movement (PsExec), Ransomware, Datenabfluss über DNS, SYN-Flood. Ausführen mit Ergebnis-Konsole oder im Labor mit sichtbaren roten Paketen; Ziele mit Punkten und „Spuren“ im SIEM
- **SIEM** (angelehnt an Wazuh/Splunk): Log-Quellen (Agents, Firewall-Syslog, Switches), Ereignissuche mit Windows-Ereignis-IDs (4625, 4771, 4740, 4688, 4663 …), Korrelationsregeln, Alarm-Triage, Dashboard
- **IDS/IPS** (angelehnt an Suricata): Signaturen in Suricata-Schreibweise, eigene Regeln, IDS- oder IPS-Modus, überwachte Schnittstellen, Fehlalarme (z. B. durch den eigenen Schwachstellenscanner)
- **Abwehr**: Virenschutz, EDR (melden/blockieren), Isolieren und Bereinigen, Kennwort-Reset, Kontosperrung und Makro-Sperre per GPO, MFA, Admin-Tiering, DHCP Snooping, Dynamic ARP Inspection, Port abschalten, Egress-Filter, Webanwendung patchen, Backup und Wiederherstellung
- **Schwachstellenscan** mit Härtungsgrad
- **Übungen**: 9 Blue-Team-Vorfälle (Stufe 1–5) und 2 Red-Team-Aufträge, funktional geprüft (der Angriff wird im Hintergrund wiederholt und muss scheitern)
- **Red gegen Blue**: Runden-Duell mit Aktionspunkten und Punktestand
- **Vorfallbericht** nach NIST SP 800-61 mit DSGVO-Meldepflicht (Art. 33/34), Export als HTML
- **ISMS & Grundschutz:** BSI IT-Grundschutz (Strukturanalyse, Schutzbedarfsfeststellung mit Musterlösung und Maximumprinzip, Modellierung, IT-Grundschutz-Check mit automatischer Prüfung der technischen Anforderungen, Risikoanalyse nach BSI-Standard 200-3) und ISO/IEC 27001 (PDCA, Kapitel 4–10, Erklärung zur Anwendbarkeit mit Controls aus Anhang A); Export als Sicherheitskonzept (HTML). Die Anforderungen sind gekürzt und vereinfacht – maßgeblich ist das IT-Grundschutz-Kompendium des BSI.
- **Wissen**: Schutzziele, Kill Chain, ATT&CK, IDS/IPS, SIEM/SOC, EDR, Härtung, Incident Response, Recht

### Firewall (angelehnt an pfSense)
- Schnittstellen WAN, LAN, OPT1 und OPT2 (umbenennbar, z. B. DMZ)
- Regeln je Eingangsschnittstelle, von oben nach unten, sonst Standard-Sperrregel
- Zustandstabelle (stateful), Aliase, Protokollierung
- NAT: ausgehend (automatisch) und Port-Weiterleitung
- „Änderungen anwenden“ wie im Original
- Weboberfläche per Doppelklick oder über den Browser eines LAN-Clients (`http://192.168.10.1`)

---

## Seiten

| Seite | Inhalt |
|---|---|
| **Start** | Intranet der Klinik mit Systemstatus aus dem Labor |
| **Netzwerk-Labor** | Der Simulator |
| **Lernpfade** | 35 geführte Lektionen (10 zur Firewall, 12 zur IT-Sicherheit) mit automatisch geprüften Übungen und Projekten |
| **Fehlersuche** | 23 Störungstickets in fünf Schwierigkeitsstufen (15 Netzwerk/Server, 8 Firewall). Geprüft wird die Funktion, nicht ein bestimmter Lösungsweg |
| **Hardware** | Werkstatt mit Explosionszeichnung, Bauteiltausch, Strom und LEDs |
| **IT-Sicherheit** | Red Team und Blue Team: Angriffe, SIEM, IDS/IPS, Abwehr, Übungen, Duell, Vorfallbericht, ISMS nach BSI IT-Grundschutz und ISO 27001 |
| **Wochenaufgabe** | Einen frisch installierten Windows Server Tag für Tag einrichten. 34 Erfolgskontrollen werden automatisch abgehakt |
| **Server & Dienste** | Server und IP-Adressplan aus dem Labor sowie die Soll-Konfiguration des Szenarios |
| **Hilfe** | Bedienung, Befehle, Farben der Pakete |

### Vorlagen
- **Klinik gesamt**: Haus A und Haus B mit Router, DC01, Intranet-Server, Clients und Druckern
- **Klinik mit Firewall und DMZ**: wie oben, mit Firewall, DMZ-Webserver und „Internet“
- **Sicherheits-Szenario**: wie die Firewall-Vorlage, dazu Angreifer, Gast-Laptop und SIEM01
- **Testumgebung**: das Szenario der Woche, fertig eingerichtet
- **Wochenaufgabe**: frisch installierter Server und Client
- **Leeres Netz**

---

## Aufbau

```
index.html        Seiten und Grundgerüst
css/style.css     Gestaltung (hell und dunkel)
js/net.js         Engine: Geräte, Routing, Protokolle, Active Directory, Rechte, GPOs, Firewall, Vorlagen
js/app.js         Oberfläche: Labor, Simulation, Konsole, Browser, Lernpfade, Tickets, Wochenaufgabe
js/desktop.js     Server-Verwaltung und Firewall-Weboberfläche
js/hardware.js    Hardware-Werkstatt: Explosionszeichnung, Bauteile, Strom und LEDs
js/sec-engine.js  IT-Sicherheit (Engine): Angriffe, IDS/IPS, SIEM, Abwehr, Schwachstellenscan
js/isms.js        ISMS-Logik: Schutzbedarf, Grundschutz-Check, Risikoanalyse (BSI 200-3), ISO 27001
js/security.js    IT-Sicherheit (Oberfläche): Red Team, SIEM, IDS, Übungen, Duell, Vorfallbericht, ISMS
js/tour.js        Rundgänge: geführte Einführung mit hervorgehobenen Stellen und Mitmach-Schritten
```

Reines HTML, CSS und JavaScript ohne Frameworks und ohne Build-Schritt. Die Engine (`js/net.js`) hängt nicht vom Browser ab und lässt sich auch mit einer JavaScript-Laufzeit wie `gjs` oder Node testen.

---

## Szenario

Die Klinik am Seepark führt eine Windows-Domäne ein (`seepark.local`, DC01 mit `192.168.10.10`). In vier Tagen werden der Server bereitgestellt, die Domäne mit Benutzern und Gruppen aufgebaut, Abteilungsordner mit NTFS-Rechten freigegeben sowie Druckserver und Gruppenrichtlinien eingerichtet. Die Werte im Simulator passen zu diesem Szenario.

---

## Hinweise

- Kennwörter werden in der Simulation nur gegen Richtlinien geprüft und nie gespeichert.
- Vereinfachungen: kein IPv6, keine VLANs, nur ein Domänencontroller, Kerberos und LDAP verkürzt dargestellt.
- Die Angriffe sind vereinfachte Nachbildungen zu Lernzwecken und funktionieren nur im Simulator. Echte Angriffe auf fremde Systeme sind ohne Auftrag strafbar.
- Windows Server, Active Directory, pfSense, Suricata, Wazuh, Splunk, Greenbone/OpenVAS und MITRE ATT&CK sind Marken ihrer jeweiligen Inhaber. Dieses Projekt steht in keiner Verbindung zu ihnen und bildet nur die Abläufe zu Lernzwecken nach.
