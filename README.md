# AHRKADIA — Ein Solarpunk-Hof an der Ahr

Ein browserbasiertes Pixel-Art-Strategiespiel: eine **Energie-Wirtschafts-
simulation** im Solarpunk-Stil, hoch über der Ahr. Du betreibst den abgelegenen
**Sonnenhof** — fernab des Stromnetzes. **Energie ist alles:** Sonne und Wind
treiben Weinberg, Lachsteiche, Wald, Gewächshaus und Co. an. Geht der Strom aus,
stehen die KI-Anlagen und die Erträge brechen ein.

Schwesterspiel zu [KIPPO](../kippo) und [BANNOCK](../bannock).

- **Ziel:** den Hof ausbauen, vom **Selbstversorger** zum **Stromexporteur**
  werden (Netzanschluss → Überschuss verkaufen) und schließlich den
  **klimapositiven Hof** erreichen.
- **Kein Game-Over:** Solarpunk ist optimistisch — Rückschläge statt Niederlage.
- **Bewusst ausgelassen:** die Flutkatastrophe 2021 (kein Hochwasser-Thema).

## Spielen

Kein Build, keine Abhängigkeiten. Reines HTML/CSS/Vanilla-JS.

```sh
python3 -m http.server 8125   # dann http://localhost:8125 öffnen
```

Oder `index.html` direkt im Browser öffnen.

## Spielablauf

1. **Energie** 🔆: Solar/Wind/Akku/Wechselrichter bauen. Der Wechselrichter
   begrenzt den nutzbaren Strom — viele Module ohne Wechselrichter bringen nichts.
2. **Linien** 🌱: Produktionslinien bauen & ausbauen (Weinberg, Wald, Lachs, Wild,
   Gemüse, Imkerei, Vieh). Jede braucht Strom + einen Roboter. Defekte reparieren!
3. **Roboter** 🤖: automatisieren die Linien (wenig Personal nötig), ziehen aber
   Strom. Der Wartungsbot senkt Defektrisiken.
4. **Markt** 🛒: Güter werden beim Jahresabschluss verkauft — mit Sprüchen von
   Gerlinde, Nachbar Ewald, Bot Heinz und der Genossenschaft.
5. **Ziele** 🏆: Meilensteine bis zum **Netzanschluss** und zum **klimapositiven
   Hof**.
6. **Jahr abschließen**: Wetter & Ereignis, Erzeugung vs. Verbrauch, Produktion,
   Verkauf, Wartung — und ab Netzanschluss die Einspeisevergütung.

Tipp: Erst Erzeugung & Speicher ausbauen, dann expandieren. Lachs ist der größte
Stromfresser — und der größte Erlös.

## Technik

Siehe [`CLAUDE.md`](CLAUDE.md) für die Architektur und
[`docs/AHRTAL.md`](docs/AHRTAL.md) für die fachliche Grundlage (Ahr-Wein,
„Lachs 2000", Solarpunk) mit Quellen.

Die Schrift „Press Start 2P" ist lokal gehostet (SIL Open Font License, siehe
`fonts/OFL.txt`) — bewusst **kein** Google-Fonts-CDN (DSGVO).
