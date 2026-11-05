# portfolio-game — Funktionsweise

Technische Innenansicht des Spiels: wie der Loop läuft, wie die Welt aufgebaut ist
und warum die Dinge so entschieden wurden. Ergänzt die anderen Dokumente:

- [`../DESIGN-TOKENS.md`](../DESIGN-TOKENS.md) — die aus dem Portfolio extrahierten Design-Werte
- [`../README.md`](../README.md) — Kurzfassung + Commands
- [`../.claude/skills/verify/SKILL.md`](../.claude/skills/verify/SKILL.md) — wie man das Spiel zur Verifikation fernsteuert

---

## 1. Die Idee in einem Absatz

Das Portfolio von @josh.shipped als winziger Canvas-Platformer. Fünf Zonen, eine pro
Portfolio-Sektion: **Hero → About → Projects → Skills → Contact**. Die Plattformen sind
die echten UI-Elemente dieser Sektionen — Headline-Balken, die Terminal-Card mit dem
git-log, Projekt-Cards mit echten Screenshots, Skill-Wörter, Social-Chips.

Der Kernmoment: **Herunterfallen ist der Fortschritt.** Wer aus einer Zone fällt, scrollt
damit die Seite weiter. Die Kamera pannt zur nächsten Zone, der Sturz geht exakt dort
weiter, wo er eingetreten ist — kein Teleport, kein Bruch. Nur wer aus der *letzten* Zone
fällt, startet die Runde am Hero-Spawn neu. Es gibt keinen Tod, keine Leben, kein Game Over.

---

## 2. Stack und Aufbau

Vite + React + TypeScript, Canvas 2D. **Keine Game-Engine, keine Physik-Bibliothek.**
Laufzeit-Dependencies sind nur React, React-DOM und die zwei Fontsource-Pakete
(`package.json`). Kein Tailwind, kein Framer Motion — bewusste Abweichung vom
Repo-Default, weil das Spielfeld Canvas ist und die UI-Chrome drumherum aus einer
Handvoll CSS-Klassen besteht (`src/styles.css`).

```
src/
├─ main.tsx              Mount
├─ App.tsx               Screen-State (landing | loading | playing), Asset-Preload
├─ styles.css            Landing, Game-Chrome, Touch-Buttons, Reduced-Motion
├─ ui/
│  ├─ GameView.tsx       mountet Canvas + Game, Escape-Handler, Hint
│  └─ TouchControls.tsx  On-Screen-Buttons für Touch-Geräte
└─ game/
   ├─ game.ts            Loop, Lifecycle, Zonen-State, Canvas-Setup
   ├─ input.ts           Keyboard + Touch, Jump-Buffer
   ├─ player.ts          Bewegung, Sprung, Animationswahl
   ├─ physics.ts         AABB-Kollision, achsenweise aufgelöst
   ├─ camera.ts          Zonen-Clamping + Ease-Transition
   ├─ renderer.ts        zeichnet die Welt im Portfolio-Vokabular
   ├─ level.ts           reine Daten: die fünf Zonen
   ├─ sprites.ts         Sheet-Loader + Animator
   ├─ constants.ts       ALLE Game-Feel-Tunables
   ├─ palette.ts         Farben + Font-Stacks
   └─ types.ts           Rect, Platform, Decoration, Zone
```

### Die Trennlinie: React ist nur die Hülle

React rendert die Landing-Page, den Canvas, den Skip-Link, den Steuerungs-Hint und die
Touch-Buttons — sonst nichts. **Der Game-Loop läuft außerhalb des React-Renderzyklus**
in der Klasse `Game`. React setzt sie einmal auf und fasst sie nie wieder an
(`ui/GameView.tsx:23-33`).

```
App.tsx  ──(Play-Klick: Assets laden)──►  GameView.tsx
                                              │  new Game(canvas, sheet, callbacks, assets)
                                              │  instance.start()
                                              ▼
                                          game.ts  ──►  player / physics / camera / renderer
                                              ▲
                       TouchControls.tsx ─────┘  (schreibt in game.input)
```

Es gibt genau **einen Rückkanal** vom Spiel nach React: der Callback `onFirstInput`,
der den Steuerungs-Hint ausblendet, sobald sich die Figur zum ersten Mal bewegt.
Kein State-Sync pro Frame, keine Re-Renders während des Spiels.

---

## 3. Der Game-Loop

`game.ts:146-158` — Fixed Timestep mit Akkumulator:

```
frame(now):
  delta = min(now - lastTime, 50ms)     ← Clamp gegen Teleportation
  accumulator += delta
  while accumulator >= 16.67ms:          ← Physik strikt 60 Hz
      tick(1/60)
      accumulator -= 16.67ms
  render()                               ← Rendering mit Display-Rate
  requestAnimationFrame(frame)
```

**Warum:** Physik pro rAF-Frame würde das Spiel auf 120-Hz-Displays doppelt so schnell
laufen lassen. Der Akkumulator entkoppelt beides. Der `MAX_FRAME_DELTA_MS`-Clamp ist das
zusätzliche Sicherheitsnetz: Nach einem Tab-Wechsel oder Ruckler wird nicht eine Sekunde
Bewegung in einem Schritt nachgeholt, was die Figur durch Plattformen schieben könnte.

### Lifecycle — was passiert, wenn der Nutzer weggeht

| Ereignis | Reaktion | Datei |
|---|---|---|
| `blur`, `visibilitychange: hidden` | `pause()` — Loop stoppt **und alle gehaltenen Tasten werden gelöscht** | `game.ts:122-128` |
| `focus`, `visibilitychange: visible` | `resume()` | `game.ts:259-266` |
| `resize` | sofort pausieren, Canvas neu aufsetzen, nach 250 ms Ruhe automatisch weiter | `game.ts:246-255` |
| DPR-Wechsel (anderer Monitor) | Canvas-Setup erneut ausführen | `game.ts:269-277` |

Zwei Details, die man leicht übersieht:

- **Tasten löschen beim Pausieren.** Ohne das läuft die Figur nach Alt-Tab endlos weiter,
  weil das `keyup` nie im Fenster ankommt.
- **Absolute Deadlines nachziehen.** Eine laufende Kamerafahrt hat einen Endzeitpunkt in
  `performance.now()`-Zeit. Pausiert man mitten in der Fahrt, wäre sie beim Zurückkommen
  abgelaufen und würde hart springen. `resume()` verschiebt deshalb sowohl
  `transitionEndsAt` als auch den Kamera-Transitionsstart um die Pausendauer
  (`game.ts:134-141`, `camera.ts:39-41`).

Der DPR-Listener registriert sich nach jedem Feuern selbst neu — eine
`matchMedia('(resolution: Xdppx)')`-Query kann nur *ihren eigenen* Wert beobachten, also
braucht der neue Wert eine neue Query.

---

## 4. Physik und Game Feel

### Kollision

`physics.ts` ist 48 Zeilen. AABB (achsenparallele Boxen), **eine Achse nach der anderen**:
erst X bewegen und auflösen, dann Y. Getrennte Auflösung verhindert das Hängenbleiben an
Plattformkanten. Bodenkontakt wird über eine 1-px-Sonde nach unten geprüft
(`standsOnSolid`), nicht über ein Kollisions-Flag — dadurch bleibt die Figur auch dann
„grounded", wenn sie im aktuellen Tick gar nichts getroffen hat.

Kopfstoß setzt `vy = 0` statt abzuprallen; Landung setzt `vy = 0`; seitlicher Treffer
setzt `vx = 0` (`player.ts:99-101`).

### Die Tunables

Alle in `constants.ts`, damit Tuning genau eine Datei berührt:

| Parameter | Wert | Wirkung |
|---|---|---|
| `MOVE_SPEED` | 90 px/s | Laufgeschwindigkeit |
| `RAMP_TIME_MS` | 80 ms | Anlauf/Auslauf statt Instant-Speed |
| `GRAVITY` | 900 px/s² | beim Steigen |
| `FALL_GRAVITY_MULTIPLIER` | 1.8 | Fallen ist schwerer als Steigen |
| `JUMP_VELOCITY` | 330 px/s | ergibt ≈ 60 px Sprunghöhe |
| `TERMINAL_VELOCITY` | 300 px/s | = 5 px/Tick, gedeckelt gegen Tunneling |
| `COYOTE_TIME_MS` | 100 ms | Sprung noch kurz **nach** dem Kantenverlassen |
| `JUMP_BUFFER_MS` | 120 ms | Sprung schon kurz **vor** der Landung |
| `JUMP_CUT_FACTOR` | 0.5 | Loslassen im Steigen halbiert `vy` → variable Sprunghöhe |

Die drei Vergebungsmechaniken (Coyote, Buffer, variable Höhe) sind das, was den
Unterschied zwischen „steuert sich komisch" und „fühlt sich richtig an" ausmacht. Zwei
Feinheiten in der Umsetzung:

- Nach einem Coyote-Sprung wird `lastGroundedAt = -Infinity` gesetzt (`player.ts:81`) —
  sonst ließe sich derselbe Coyote-Zeitraum zweimal für einen Sprung nutzen.
- `jumpCutApplied` sorgt dafür, dass der Jump-Cut pro Sprung **einmal** greift und nicht
  in jedem Frame erneut halbiert (`player.ts:85-88`).

Die Spielerbox ist 10 × 14 px und damit etwas enger als das 16 × 16-Sprite; der Versatz
beim Zeichnen steht in `SPRITE_OFFSET_X/Y`.

### Animationswahl

Rein zustandsbasiert, ohne State-Machine (`player.ts:113-118`):

```
nicht am Boden  → vy < 0 ? 'jump' : 'fall'
Landefenster    → 'land'   (110 ms, aus sprite-data.json gelesen)
|vx| > 10       → 'run'
sonst           → 'idle'
```

Der `Animator` (`sprites.ts:64-106`) rechnet aus der verstrichenen Zeit den aktuellen
Frame aus; ein `play()` mit demselben Namen setzt die Zeit **nicht** zurück, sodass
Loops nicht bei jedem Tick neu starten.

---

## 5. Input

`input.ts` ist ein eigenständiger Manager für Tastatur und Touch.

- **Tasten:** ← / A und → / D für Bewegung, Space / ↑ / W für Sprung.
- **`preventDefault` nur wenn `active`** (`input.ts:85-91`). Sonst würde die Landing-Page
  ihre normale Tastaturnavigation verlieren — Space soll dort noch scrollen dürfen.
- **OS-Key-Repeat wird ignoriert** (`input.ts:93`). Ohne das feuert der Jump-Buffer
  mehrfach, solange die Taste gehalten wird.
- **Links + Rechts gleichzeitig:** definierter Zustand statt Zufall. Ein `moveStack` in
  Druckreihenfolge, **der letzte Input gewinnt** (`input.ts:42-46`). Lässt man die zuletzt
  gedrückte Taste los, übernimmt wieder die noch gehaltene.
- **Mehrere Tasten für dieselbe Richtung:** Loslassen von A wirkt nicht, solange ← noch
  gedrückt ist (`input.ts:104-113`).
- **Jump-Buffer** ist ein Zeitstempel, kein Flag: `consumeJumpBuffer(now)` gibt genau
  einmal `true` zurück, wenn der Druck innerhalb des Fensters liegt.

### Touch

`TouchControls.tsx` bindet die Events manuell mit `{ passive: false }`, weil alle
`preventDefault` brauchen (kein Scroll, Zoom, Drag oder Long-Press-Menü). Pro Button wird
**ein** Touch-Identifier verfolgt. Behandelt werden:

- `touchcancel` (eingehender Anruf, Notification-Swipe) → zählt wie Loslassen
- `touchmove` aus der Button-Fläche heraus → zählt wie Loslassen (`TouchControls.tsx:69-82`)
- Unmount → `release()` im Cleanup, damit keine Richtung hängen bleibt

Die Buttons sind 56 px groß (Scope-Minimum war 48), respektieren `safe-area-inset` und
sind aus der Tab-Reihenfolge genommen, weil der Container `aria-hidden` ist.

Eingeblendet werden sie nur bei `(pointer: coarse)`; auf Desktop erscheint stattdessen
der Tastatur-Hint, der nach dem ersten Input ausblendet.

---

## 6. Welt, Zonen und Kamera

### Geometrie

Die virtuelle Ansicht ist **480 × 270 px**. Zonen sind vertikal gestapelt: Zone *i* belegt
Welt-y in `[i · 270, (i+1) · 270)`. Bei fünf Zonen ist `WORLD_BOTTOM = 1350`.

```
y=0     ┌──────────────┐ Zone 0  Hero      spawn (233,  98)
        ├──────────────┤ Zone 1  About     spawn (100, 302)
        ├──────────────┤ Zone 2  Projects  spawn ( 80, 572)
        ├──────────────┤ Zone 3  Skills    spawn (100, 848)
        ├──────────────┤ Zone 4  Contact   spawn ( 66,1112)
y=1350  └──────────────┘ ← darunter: Neustart am Hero-Spawn
```

Spawn-Punkte sind **von Hand gesetzt und nie berechnet** — so kann keiner in der Geometrie
landen. Jeder steht auf der Headline der jeweiligen Sektion.

### Zonenwechsel

`game.ts:174-199`:

1. Fällt die Figur mehr als `ZONE_EXIT_MARGIN` (24 px) unter die Zonenunterkante und ist
   es **nicht** die letzte Zone → `startZoneTransition(i+1, respawn: false)`.
2. Fällt sie aus der **letzten** Zone (mehr als 60 px unter `WORLD_BOTTOM`) →
   `startZoneTransition(0, respawn: true)`.

Während der Fahrt (500 ms):

- Der Physik-Tick kehrt sofort zurück → **Input ist eingefroren**, die Figur steht still
  in der Luft.
- Der gepufferte Sprung wird verworfen (`clearJumpBuffer`), damit am neuen Ort nicht
  sofort ein alter Tastendruck feuert. **Gehaltene Bewegung bleibt** erhalten — wer rechts
  hält, läuft nach der Fahrt weiter nach rechts.
- Ohne `respawn` überleben Position und Geschwindigkeit die Fahrt: der Sturz setzt sich
  nahtlos fort. Nur mit `respawn` wird die Figur beim Landen der Fahrt an den Spawn gesetzt.

Bei `prefers-reduced-motion` ist die Dauer **0** — die Fahrt entfällt komplett und die
Zone wechselt hart. Das Spiel bleibt vollständig spielbar.

**Wichtige Konsequenz der Architektur:** Kollidiert wird immer nur gegen die Plattformen
der *aktuellen* Zone (`game.ts:173`), gezeichnet werden aber alle. Die Geometrie der
nächsten Zone wird also erst nach der Fahrt fest.

### Kamera

`camera.ts` positioniert den sichtbaren Ausschnitt in Welt-Pixeln. Sie folgt der Figur,
**klemmt aber innerhalb der aktuellen Zone** — man sieht nie über die Zonengrenze hinaus.
Ist die Ansicht größer als die Zone (breite Fenster), wird die Zone zentriert und der Rest
bleibt schlicht Hintergrund (`camera.ts:66-70`).

Zonenwechsel werden mit `easeInOutCubic` über die feste Dauer interpoliert. Ein Detail in
`game.ts:206-212`: Bei einem **Respawn**-Pan zielt die Kamera auf den *künftigen* Spawn,
nicht auf die eingefrorene fallende Figur — sonst würde die geklemmte Kamera im Moment des
Teleports sichtbar springen.

---

## 7. Level-Daten: die Sektionen als Plattformen

`level.ts` ist reine Data, kein Code. Jede Plattform hat einen `style`, der bestimmt, wie
`renderer.ts` sie zeichnet.

| Zone | Was begehbar ist |
|---|---|
| **Hero** | Nav-Leiste, Playfair-Headline `@josh.shipped`, Subtitle-Zeile, das zentrierte Button-Paar (solid + ghost), zwei kleine Stufen als Rückweg nach oben. Dekoration: oranger Radial-Glow, Avatar-Kreis, „SCROLL"-Hinweis. |
| **About** | Heading „Building, **on camera.**" (zweifarbig), die **Terminal-Card mit echtem git-log**, drei Absatz-Zeilen, die nach unten aus der Sektion heraus treppen. |
| **Projects** | Headline „Shipped.", Intro-Zeile, die **Featured-Card** über beide Spalten und drei Projekt-Cards — alle mit den **echten Screenshots** aus `public/screenshots/`. Zwei schmale Randstufen als Rückweg nach oben. |
| **Skills** | Das Skills-Band: zwei durchbrochene Hairlines, dazwischen begehbare Skill-Wörter (React, TypeScript, Next.js, Framer Motion, Tailwind CSS, Vite) mit orangen Middots dazwischen. |
| **Contact** | „Say hi.", eine Textzeile, fünf Social-Chips (Instagram, GitHub, TikTok, YouTube, Email) mit Handles, dazu die gebrochene Footer-Hairline. |

Zwei Level-Design-Regeln stehen als Kommentar direkt in der Datei (`level.ts:10-11`):

- Sprung-Apex ≈ 60 px → **vertikale Stufen ≤ 56 px, horizontale Lücken ≤ 55 px**. Damit ist
  jeder Sprung schaffbar.
- Die durchgehenden Linien (Skills-Band, Footer) sind **absichtlich durchbrochen** —
  sonst käme man nicht nach unten und der Fortschritt wäre blockiert.

---

## 8. Rendering

`renderer.ts` übersetzt jeden `PlatformStyle` zurück ins Design-System (Werte aus
`DESIGN-TOKENS.md`, Farben in `palette.ts`):

| Style | Darstellung |
|---|---|
| `nav` | Hairline unten, oranges Logo links, gemutete Link-Zeile rechts |
| `headline` | Playfair, Ink — optional zweifarbig mit Accent-Teil, bei Überbreite gestaucht |
| `text` | DM Sans, `inkMuted`, zentriert |
| `button-primary` | solides `#FB923C`, Label in `#0F0F0F` |
| `button-ghost` | transparent, 1 px Hairline; mit `sublabel` als Social-Chip (Name + fainter Handle) |
| `card` | Surface-Füllung + Hairline, Screenshot, Titel, Textbalken, oranger Link-Balken. `featured` = Bild links / Text rechts |
| `terminal` | git-log-Card: Monospace, Hashes in `accentSoft`, Messages in `inkMuted` |
| `rule` | begehbare Hairline |
| `skill` | begehbares Wort in Ink |

Dekorationen (`glow`, `avatar`, `text`) werden **vor** den Plattformen gezeichnet und sind
nicht solide.

### Pixel-Art scharf halten

Drei Maßnahmen greifen ineinander:

1. **Nur ganzzahlige Zoom-Stufen:** `floor(min(w/480, h/270))`, mindestens 1 (`game.ts:240`).
2. **Kamera-Translation auf Gerätepixel gerundet** (`game.ts:220-221`) — sonst flimmern
   Kanten beim Bewegen (Subpixel-Shimmer).
3. **`imageSmoothingEnabled = false`** — und zwar **nach jedem Canvas-Resize erneut**
   (`game.ts:243`), weil ein Resize den Kontext-State zurücksetzt.

Auch die Sprite-Zeichenposition wird gerundet (`renderer.ts:324-325`). Für Linksblick gibt
es keine eigenen Frames — gespiegelt wird per `ctx.scale(-1, 1)`.

Bewusste Ausnahme: Avatar und Projekt-Screenshots werden **mit** Smoothing gezeichnet
(`renderer.ts:217`, `:290`). Echte Fotos sollen keine Pixel-Art sein. Screenshots werden
per Cover-Fit eingepasst und oben ausgerichtet, damit der App-Header sichtbar bleibt.

---

## 9. Assets und Ladeverhalten

Beim Klick auf **Play** lädt `App.tsx:28-34` alles **parallel**:

```
loadSpriteSheet()      spritesheet-16px.png + sprite-data.json
loadAvatarImage()      /avatar.png
loadImages(paths)      alle Screenshots, aus den Level-Daten abgeleitet
document.fonts.load()  Playfair Display Variable
document.fonts.load()  DM Sans Variable
```

Erst danach wechselt der Screen auf `playing`. Zwei Gründe:

- Ohne geladenes Sheet wäre die Figur im ersten Frame **unsichtbar**.
- Canvas-`fillText` hat **kein FOUT-Fallback**. Ohne Font-Preload würden die ersten Frames
  in Georgia/system-ui gerendert und danach umspringen.

Die Screenshot-Pfade werden aus `zones` abgeleitet (`App.tsx:11-13`), also nicht doppelt
gepflegt. Fehlschläge sind **weich**: Avatar und Screenshots fallen still auf Sprite bzw.
leere Surface zurück (`sprites.ts:37-46`, `renderer.ts:285`). Nur ein fehlendes Spritesheet
ist hart — dann zeigt die Landing-Page eine Fehlermeldung mit dem Skip-Link als Ausweg.

---

## 10. Zugänglichkeit

Der Skip-Link ist die zentrale Antwort: Wer nicht spielen kann oder will, bekommt denselben
Inhalt ohne Spiel.

- **Landing statt Autostart.** Zwei Buttons: „Play" und „Skip — just show me the portfolio".
  Niemand wird ins Spiel gezwungen.
- **Skip bleibt im Spiel erreichbar** — dauerhaft oben rechts (`.skip-corner`).
- **Escape** kehrt aus dem Spiel zur Landing zurück (`GameView.tsx:35-41`).
- **`prefers-reduced-motion`**: Kamerafahrten instant (`game.ts:195`), Landing-Animation und
  Button-Transforms aus (`styles.css:254-265`).
- Touch-Buttons ≥ 48 px, `safe-area-inset` beachtet, `aria-label` gesetzt, aber aus der
  Tab-Reihenfolge genommen.
- Der Canvas trägt ein `aria-label`.

---

## 11. Entwickeln und Verifizieren

```sh
npm install
npm run dev      # Vite, http://localhost:5173
npm run build    # tsc --noEmit && vite build
npm run preview
```

`npm run build` typecheckt zuerst (`tsconfig.app.json`, `strict` + `noUnusedLocals` +
`noUnusedParameters` + `noFallthroughCasesInSwitch`) und baut erst dann.

### Debug-Hook

Im Dev-Build hängt die laufende Instanz an `window.__PIXEL_GAME__` (`game.ts:75-77`).
`__PIXEL_GAME__.debugState` liefert:

```js
{ zoneIndex, mode, running,
  player: { x, y, vx, vy, onGround, animation },
  camera: { x, y } }
```

Damit lässt sich der Zustand auslesen, statt Pixel zu vergleichen. Für eine Zone
springen: `g.zoneIndex = i; g.player.respawn(spawn)` in einem `evaluate` — die Kamera
zieht mit. Details und die lohnenden Testflows stehen im `verify`-Skill.

### Was beim Testen gelten muss

- Beim vollen Abstieg (rechts halten ab Hero-Spawn) **bleibt die x-Position über die
  Zonenwechsel erhalten** — dort darf *nicht* gegen den Spawn der nächsten Zone geprüft
  werden. Nur der Weltausstieg aus Zone 4 teleportiert auf (233, 98).
- `blur` pausiert und leert den Input.
- Links + Rechts gleichzeitig: der zuletzt gedrückte gewinnt.
- `blur` mitten in einer Kamerafahrt: nach `focus` läuft die Fahrt weiter, ohne zu springen.

---

## 12. Bewusst nicht enthalten (v1)

Aus dem Scope-Dokument, jedes davon ein eigener Build-in-Public-Post:

Collectibles · Gegner/Schaden/Leben/Punkte/Timer · Sound · Gamepad · Wall Jump /
Double Jump / Dash · bewegliche Plattformen · Speicherstände · Kopplung an echte
DOM-Elemente des Portfolios.

---

## 13. Offene Punkte

- **`PORTFOLIO_URL`** (`constants.ts:47`) zeigt noch aufs Instagram-Profil statt aufs
  deployte Portfolio. Als `TODO(ship-blocker)` markiert — vor dem Launch setzen.
- **Kein Git-Repo.** Der Ordner ist trotz `.gitignore` nicht versioniert, obwohl das
  Scope-Dokument ein eigenständiges Repo vorsieht.
- **Noch nicht im Portfolio.** `portfolio/src/data/projects.ts` kennt das Spiel nicht —
  konsistent damit, dass es noch nicht durch das `ship`-Skill gelaufen ist.
- **Stale Kommentar:** `constants.ts:24` begründet die Terminal Velocity mit „unter der
  dünnsten Plattform (10 px)". Die dünnsten Kollisionsboxen sind inzwischen 3–4 px hoch
  (Footer- und Skills-Hairlines). Tunneling droht dadurch nicht — eine 14 px hohe Box kann
  bei 5 px/Tick keine 3-px-Plattform überspringen — aber die Zahl stimmt nicht mehr.
- **Visueller Versatz:** `rule`-Plattformen werden 2 px hoch gezeichnet
  (`renderer.ts:178`), haben aber Kollisionshöhen von 3–6 px. Die Figur steht minimal über
  der sichtbaren Linie.
- **Kein Culling:** `game.ts:225` zeichnet pro Frame *alle fünf* Zonen inklusive
  Textmessung. Bei dieser Weltgröße irrelevant, aber der erste Hebel, falls sie wächst.
- **`og-preview.png`** muss neu erzeugt werden, wenn sich die Optik der Hero-Zone vor dem
  Launch noch ändert — der Link wird laut Scope in DMs geteilt, die Preview entscheidet
  über den Klick.
