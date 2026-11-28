# Echo Atlas — Technical Notes

## 1. Exact Commands to Reproduce

Run from `Quiz/Quiz 1/EchoAtlas` using Node.js 22+ (tested on Node.js `v24.20.0`, zero external npm dependencies):

```sh
# 1. Run all executable tests (starter + 150-seed oracle + invariants + sparse 1B-tick + hand trace)
npm test

# 2. Build the default gallery exhibit (writes dist/index.html and dist/reading.txt)
npm run build

# 3. Build the 5-track responsive & wrapping demo exhibit used for viewport captures
npm run build -- fixtures/exhibit-demo.json

# 4. Build the hand-traced 3-cutoff exhibit at edition 3
npm run build -- fixtures/hand-trace.json
```

Open `dist/index.html` directly in a browser via `file:///` (tested offline with JavaScript execution disabled).

---

## 2. Short Git Commit Log

```text
48b5952 feat(quiz-1): complete Echo Atlas exhibit, tests, captures, and notes
77eec2b Lab Task 9
71a3e9b chore(assignment-2): finalize FixFlow API, test evidence, and root README
b72c553 feat: initialize FixFlow campus maintenance backend with NestJS and comprehensive RBAC modules
a0f5393 Lab Task 8
2b091eb Lab Task 7
```

---

## 3. Defects Fixed in the Starter System

1. **Revision selection (`src/edition.js`)**: Starter compared `row.published >= before.published`, which selected the wrong revision when a lower revision had the same `published` number or records arrived out of order. Fixed to choose the greatest `row.rev` per `key` among records with `row.published <= edition`.
2. **Half-open interval check (`src/edition.js`)**: Starter checked `cue.start <= start && start <= cue.end`, treating `[start, end)` as closed at `end`. Fixed to `cue.start <= start && start < cue.end`.
3. **Precedence tie-breaking (`src/edition.js`)**: Starter broke priority ties using `b.rev - a.rev` and `localeCompare`. Fixed to: highest `priority`, then greatest `published`, then smallest ASCII lexicographic `key`.
4. **Span merging (`src/edition.js`)**: Starter merged adjacent spans when `previous.text === next.text`, erasing distinct cue keys that share identical captions (e.g., `M1` and `M2` both saying `"Station bell"`). Fixed to merge only when `previous.key === next.key`.
5. **Guide's reading sheet (`src/transcript.js`)**: Implemented `transcript(tracks)` to sweep joint span boundaries across all tracks in declared order, emit `Track=Text` entries joined by ` | ` (or `SILENCE` when no track is audible), merge adjacent identical readings even across different source keys, and end with one trailing newline matching `dist/reading.txt`.
6. **Display & Responsive Access (`src/page.js`, `src/page.css`)**:
   - Formatted span intervals as `[start, end)` and used `Gap` for silent spans while escaping `&`, `<`, `>`, `"`, `'` literally.
   - Added `col-xl-4` alongside `col-12 col-md-6` so tracks render 1-per-row at `375px`, 2-per-row at `768px`, and 3-per-row at `1200px`.
   - Added `min-width: 0`, `overflow-wrap: anywhere`, and `white-space: pre-wrap` on `.reading-sheet` so long unbroken captions wrap within columns without horizontal overflow.
   - Added `tabindex="-1"` on `#edition` and `#sheet`, `3px solid #000` `:focus-visible`/`:focus` outlines, and `@media print` monochrome rules.

---

## 4. Hand-Derived 3-Cutoff Archive Trace (`fixtures/hand-trace.json`)

Base archive: `tracks = ["Voice", "Ambient"]`, playback window `[0, 12)`.

Raw records (intentionally unordered across revisions):
- `V2`: `rev 2, pub 2, SHOW, Voice, [2, 8), prio 2, "Ticket check"`
- `V1`: `rev 1, pub 1, SHOW, Voice, [0, 6), prio 1, "Arrival & <bell>"`
- `V2`: `rev 1, pub 1, SHOW, Voice, [2, 8), prio 1, "Old check"`
- `A1`: `rev 1, pub 1, SHOW, Ambient, [4, 8), prio 0, "Footsteps"`
- `V3`: `rev 1, pub 2, SHOW, Voice, [10, 12), prio 1, "Door shuts"`
- `V2`: `rev 3, pub 3, DROP`
- `A2`: `rev 1, pub 3, SHOW, Ambient, [8, 12), prio 0, "Footsteps"`

### Cutoff 1 (`edition = 1`)
Active SHOWs: `V1 (rev 1, pub 1, prio 1)`, `V2 (rev 1, pub 1, prio 1)`, `A1 (rev 1, pub 1, prio 0)`.
On `[2, 6)`, `V1` and `V2` tie on `priority=1` and `published=1`; ASCII `'V1' < 'V2'` gives `V1` the win.

| Track / View | Interval | Winning Key | Output / Reading |
| --- | --- | --- | --- |
| `Voice` | `[0, 6)` | `V1` | `Arrival & <bell>` |
| `Voice` | `[6, 8)` | `V2` | `Old check` |
| `Voice` | `[8, 12)` | `null` | `Gap` |
| `Ambient` | `[0, 4)` | `null` | `Gap` |
| `Ambient` | `[4, 8)` | `A1` | `Footsteps` |
| `Ambient` | `[8, 12)` | `null` | `Gap` |
| **Guide sheet** | `[0,4)` | — | `Voice=Arrival & <bell>` |
| **Guide sheet** | `[4,6)` | — | `Voice=Arrival & <bell> \| Ambient=Footsteps` |
| **Guide sheet** | `[6,8)` | — | `Voice=Old check \| Ambient=Footsteps` |
| **Guide sheet** | `[8,12)` | — | `SILENCE` |

### Cutoff 2 (`edition = 2`)
Active SHOWs: `V1 (rev 1, pub 1, prio 1)`, `V2 (rev 2, pub 2, prio 2)`, `V3 (rev 1, pub 2, prio 1)`, `A1 (rev 1, pub 1, prio 0)`.
`V2 rev 2` (`prio 2`) overrides `V1` (`prio 1`) on `[2, 6)`.

| Track / View | Interval | Winning Key | Output / Reading |
| --- | --- | --- | --- |
| `Voice` | `[0, 2)` | `V1` | `Arrival & <bell>` |
| `Voice` | `[2, 8)` | `V2` | `Ticket check` |
| `Voice` | `[8, 10)` | `null` | `Gap` |
| `Voice` | `[10, 12)` | `V3` | `Door shuts` |
| `Ambient` | `[0, 4)` | `null` | `Gap` |
| `Ambient` | `[4, 8)` | `A1` | `Footsteps` |
| `Ambient` | `[8, 12)` | `null` | `Gap` |
| **Guide sheet** | `[0,2)` | — | `Voice=Arrival & <bell>` |
| **Guide sheet** | `[2,4)` | — | `Voice=Ticket check` |
| **Guide sheet** | `[4,8)` | — | `Voice=Ticket check \| Ambient=Footsteps` |
| **Guide sheet** | `[8,10)` | — | `SILENCE` |
| **Guide sheet** | `[10,12)` | — | `Voice=Door shuts` |

### Cutoff 3 (`edition = 3`)
`V2 rev 3` (`DROP`) withdraws `V2`. `A2` (`[8, 12)`, `"Footsteps"`) is published.

| Track / View | Interval | Winning Key | Output / Reading |
| --- | --- | --- | --- |
| `Voice` | `[0, 6)` | `V1` | `Arrival & <bell>` |
| `Voice` | `[6, 10)` | `null` | `Gap` |
| `Voice` | `[10, 12)` | `V3` | `Door shuts` |
| `Ambient` | `[0, 4)` | `null` | `Gap` |
| `Ambient` | `[4, 8)` | `A1` | `Footsteps` |
| `Ambient` | `[8, 12)` | `A2` | `Footsteps` |
| **Guide sheet** | `[0,4)` | — | `Voice=Arrival & <bell>` |
| **Guide sheet** | `[4,6)` | — | `Voice=Arrival & <bell> \| Ambient=Footsteps` |
| **Guide sheet** | `[6,10)` | — | `Ambient=Footsteps` |
| **Guide sheet** | `[10,12)` | — | `Voice=Door shuts \| Ambient=Footsteps` |

### Why Tick `8` Appears on `Ambient` (`EA-17`) but Disappears in the Guide Sheet (`EA-31`)
At edition 3, `Ambient` changes cue provenance at tick `8`: `A1` ends at `8` and `A2` starts at `8`. Even though both cues carry the same caption `"Footsteps"`, a visitor inspecting provenance and cue keys on the track grid (`EA-17`) must see two distinct spans (`[4, 8) A1 Footsteps` and `[8, 12) A2 Footsteps`). Meanwhile, `Voice` is silent across `[6, 10)`. Because the guide's reading sheet (`EA-31`) formats only audible `track=text` pairs and requires joining neighbouring intervals with identical readings regardless of source key, `[6, 8)` (`Ambient=Footsteps`) and `[8, 10)` (`Ambient=Footsteps`) merge into `[6,10) Ambient=Footsteps`. Both outputs are correct because `EA-17` preserves cue provenance per track while `EA-31` merges equivalent audible output across tracks.

---

## 5. Independent Checker & Sparse 1-Billion-Tick Approach

- **Independent oracle (`test/echo-atlas.test.js`)**: `independentOracle(archive)` operates directly on raw records and iterates integer ticks `from..to - 1` (for windows `<= 40` ticks) without calling `compose()` or `transcript()`. It passed all **150 seeded archives** (`seed = 1..150`) and prints the failing `seed` and raw `archive` JSON on any mismatch.
- **Invariance & split-window tests**: Verified over 40 seeded archives each that reversing `records`, appending duplicate copies, or splitting `[from, to)` at `mid` and normalizing concatenated track spans / sheet intervals produces identical output.
- **Sparse 1-billion-tick archive (`[0, 1_000_000_000)`, 40 records)**: Neither `compose()` nor `transcript()` iterates over ticks or allocates per-tick arrays. Both use **coordinate compression** over the clipped endpoints of active `SHOW` records (`<= 2R + 2` boundary points for `R` records). Runtime for the 1-billion-tick test was `~2.15 ms`.

---

## 6. Viewport, Keyboard, and Print-Preview Checks

All browser checks ran offline against `dist/index.html` built from `fixtures/exhibit-demo.json` (5 tracks, literal `<` and `&`, identical captions `M1`/`M2`, and a 92-character unbroken caption on `Archival Signal`) with **JavaScript disabled** in headless Chrome via CDP:

| Check | Capture / Evidence | Observed Result |
| --- | --- | --- |
| `375px` mobile | `captures/viewport-375.png` | 1 track/row (`tops: [257, 512, 712, 889, 1090]`), `scrollWidth === clientWidth (375)`, `preOverflow: false`, unbroken caption wraps cleanly. |
| `768px` tablet | `captures/viewport-768.png` | 2 tracks/row (`tops: [257, 257, 512, 512, 712]`), `scrollWidth === clientWidth (753)`, `preOverflow: false`. |
| `1200px` desktop | `captures/viewport-1200.png` | 3 tracks/row (`tops: [257, 257, 257, 512, 512]`), `scrollWidth === clientWidth (1185)`, `preOverflow: false`. |
| Keyboard access | `captures/keyboard-focus.png` | `Tab` focuses `<a href="#edition">` then `<a href="#sheet">` with visible `rgb(0, 0, 0) solid 3px` outline; `Enter` moves focus to `#sheet`. |
| Print preview | `captures/print-preview.pdf` | Monochrome black-on-white (`rgb(0, 0, 0)` on `rgb(255, 255, 255)`), `white-space: pre-wrap` on reading sheet, cards do not split mid-panel. |
| Sheet parity | Automated DOM check | `document.querySelector('.reading-sheet').textContent === dist/reading.txt` (`true`). |

---

## 7. Tested Design Suggestion & Counterexample

- **Suggestion tested**: Keep the starter's span-merging rule (`previous.text === next.text`) in `src/edition.js` so consecutive cues with identical captions combine into one list item on the track card.
- **Evidence used**: Ran the starter rule against `fixtures/gallery.json` (`M1` `[4, 16)` and `M2` `[16, 31)`, both `"Station bell"` on `Atmosphere`) and `fixtures/hand-trace.json` at edition 3 (`A1` `[4, 8)` and `A2` `[8, 12)`).
- **Worked counterexample**: With `previous.text === next.text`, `Atmosphere` produced a single span `[{ start: 4, end: 31, key: "M1", text: "Station bell" }]`, falsely attributing ticks `[16, 31)` to `M1` and hiding `M2` completely. That violates both the edition rule ("maximal uninterrupted spans with the same winning key") and `EA-17` ("distinguish two speakers with identical words").
- **Decision**: **Rejected** text-based merging in `compose()` and changed it to `previous.key === next.key`, reserving text-based merging strictly for `transcript()` (`EA-31`).
