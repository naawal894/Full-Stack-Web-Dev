import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { compose } from '../src/edition.js';
import { transcript } from '../src/transcript.js';
import { render } from '../src/page.js';

/**
 * Independent tick-by-tick oracle for small windows (<= 40 ticks).
 * Derives expectations directly from raw archive input without calling
 * compose() or transcript().
 */
function independentOracle(archive) {
  const { edition, tracks, from, to, records } = archive;
  if (to - from > 40) {
    throw new Error(`Oracle supports at most 40 ticks, got ${to - from}`);
  }

  // Deduplicate exact copies & select highest rev per key with published <= edition
  const latestByKey = new Map();
  for (const r of records) {
    if (r.published > edition) continue;
    const prev = latestByKey.get(r.key);
    if (!prev || r.rev > prev.rev) {
      latestByKey.set(r.key, r);
    }
  }
  const activeShows = [...latestByKey.values()].filter(r => r.action === 'SHOW');

  const tickCount = to - from;
  const trackWinners = new Map();
  for (const name of tracks) {
    const perTick = [];
    for (let tick = from; tick < to; tick++) {
      let best = null;
      for (const cue of activeShows) {
        if (cue.track !== name) continue;
        if (cue.start <= tick && tick < cue.end) {
          if (!best) {
            best = cue;
          } else if (cue.priority !== best.priority) {
            if (cue.priority > best.priority) best = cue;
          } else if (cue.published !== best.published) {
            if (cue.published > best.published) best = cue;
          } else if (cue.key < best.key) {
            best = cue;
          }
        }
      }
      perTick.push(best ? { key: best.key, text: best.text } : { key: null, text: null });
    }
    trackWinners.set(name, perTick);
  }

  const expectedTracks = tracks.map(name => {
    const perTick = trackWinners.get(name);
    const spans = [];
    for (let i = 0; i < tickCount; i++) {
      const tick = from + i;
      const cell = perTick[i];
      const last = spans[spans.length - 1];
      if (last && last.key === cell.key) {
        last.end = tick + 1;
      } else {
        spans.push({ start: tick, end: tick + 1, key: cell.key, text: cell.text });
      }
    }
    return { name, spans };
  });

  const sheetRows = [];
  for (let i = 0; i < tickCount; i++) {
    const tick = from + i;
    const parts = [];
    for (const name of tracks) {
      const cell = trackWinners.get(name)[i];
      if (cell.key !== null) {
        parts.push(`${name}=${cell.text}`);
      }
    }
    const reading = parts.length > 0 ? parts.join(' | ') : 'SILENCE';
    const last = sheetRows[sheetRows.length - 1];
    if (last && last.reading === reading) {
      last.end = tick + 1;
    } else {
      sheetRows.push({ start: tick, end: tick + 1, reading });
    }
  }
  const expectedSheet = sheetRows.map(r => `[${r.start},${r.end}) ${r.reading}`).join('\n') + '\n';

  return { expectedTracks, expectedSheet };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateArchive(seed) {
  const rng = mulberry32(seed);
  const randInt = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const trackPool = ['Voice', 'Translation', 'Foley', 'Music'];
  const trackCount = randInt(1, 4);
  const tracks = trackPool.slice(0, trackCount);

  const from = randInt(0, 10);
  const width = randInt(1, 35);
  const to = from + width;
  const edition = randInt(1, 8);

  const keyNames = ['A1', 'A2', 'B10', 'B2', 'C1', 'K9', 'Z0', 'M4'];
  const captions = [
    'Bell',
    'Footsteps',
    'Door <shut> & lock',
    'Whisper',
    'Train whistle',
    'Rain on roof'
  ];

  const records = [];
  const usedKeys = keyNames.slice(0, randInt(1, keyNames.length));
  for (const key of usedKeys) {
    const revCount = randInt(1, 4);
    let lastPub = 0;
    for (let rev = 1; rev <= revCount; rev++) {
      // Allow same or increasing published number across revisions
      const published = lastPub + randInt(0, 3);
      lastPub = published;
      const isDrop = rev > 1 && rng() < 0.25;
      if (isDrop) {
        records.push({ key, rev, published, action: 'DROP' });
      } else {
        const start = randInt(Math.max(0, from - 4), to + 2);
        const end = start + randInt(1, 14);
        records.push({
          key,
          rev,
          published,
          action: 'SHOW',
          track: tracks[randInt(0, tracks.length - 1)],
          start,
          end,
          priority: randInt(0, 3),
          text: captions[randInt(0, captions.length - 1)]
        });
      }
    }
  }

  // Randomly duplicate a record and shuffle order
  if (records.length > 0 && rng() < 0.5) {
    records.push({ ...records[randInt(0, records.length - 1)] });
  }
  for (let i = records.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [records[i], records[j]] = [records[j], records[i]];
  }

  return { edition, tracks, from, to, records };
}

function normalizeTrackConcat(leftTracks, rightTracks) {
  return leftTracks.map((left, idx) => {
    const right = rightTracks[idx];
    const combined = [...left.spans.map(s => ({ ...s })), ...right.spans.map(s => ({ ...s }))];
    const normalized = [];
    for (const span of combined) {
      const prev = normalized[normalized.length - 1];
      if (prev && prev.end === span.start && prev.key === span.key) {
        prev.end = span.end;
      } else {
        normalized.push(span);
      }
    }
    return { name: left.name, spans: normalized };
  });
}

function normalizeSheetConcat(leftSheet, rightSheet) {
  const parse = text => text.trimEnd().split('\n').map(line => {
    const match = /^\[(\d+),(\d+)\) (.*)$/.exec(line);
    assert.ok(match, `Invalid sheet line: ${line}`);
    return { start: Number(match[1]), end: Number(match[2]), reading: match[3] };
  });
  const combined = [...parse(leftSheet), ...parse(rightSheet)];
  const merged = [];
  for (const item of combined) {
    const prev = merged[merged.length - 1];
    if (prev && prev.end === item.start && prev.reading === item.reading) {
      prev.end = item.end;
    } else {
      merged.push(item);
    }
  }
  return merged.map(item => `[${item.start},${item.end}) ${item.reading}`).join('\n') + '\n';
}

test('independent tick-by-tick oracle matches compose() and transcript() across 150 seeded archives', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const archive = generateArchive(seed);
    const snapshot = structuredClone(archive);
    const actualTracks = compose(archive);
    const actualSheet = transcript(actualTracks);
    const { expectedTracks, expectedSheet } = independentOracle(archive);

    try {
      assert.deepEqual(archive, snapshot, 'compose must not mutate input archive');
      assert.deepEqual(actualTracks, expectedTracks);
      assert.equal(actualSheet, expectedSheet);
    } catch (err) {
      assert.fail(`Mismatch at seed=${seed}\narchive=${JSON.stringify(archive)}\n${err.message}`);
    }
  }
});

test('reordering records and appending exact duplicates preserve compose() and transcript()', () => {
  for (let seed = 1001; seed <= 1040; seed++) {
    const archive = generateArchive(seed);
    const baseTracks = compose(archive);
    const baseSheet = transcript(baseTracks);

    const reversed = { ...archive, records: [...archive.records].reverse() };
    assert.deepEqual(compose(reversed), baseTracks);
    assert.equal(transcript(compose(reversed)), baseSheet);

    if (archive.records.length > 0) {
      const duplicated = {
        ...archive,
        records: [...archive.records, { ...archive.records[0] }, { ...archive.records.at(-1) }]
      };
      assert.deepEqual(compose(duplicated), baseTracks);
      assert.equal(transcript(compose(duplicated)), baseSheet);
    }
  }
});

test('splitting playback window in two and normalizing reproduces the uncut edition', () => {
  for (let seed = 2001; seed <= 2040; seed++) {
    const archive = generateArchive(seed);
    if (archive.to - archive.from < 2) continue;
    const mid = archive.from + Math.floor((archive.to - archive.from) / 2);

    const fullTracks = compose(archive);
    const fullSheet = transcript(fullTracks);

    const leftTracks = compose({ ...archive, to: mid });
    const rightTracks = compose({ ...archive, from: mid });
    const leftSheet = transcript(leftTracks);
    const rightSheet = transcript(rightTracks);

    assert.deepEqual(normalizeTrackConcat(leftTracks, rightTracks), fullTracks);
    assert.equal(normalizeSheetConcat(leftSheet, rightSheet), fullSheet);
  }
});

test('sparse 1-billion-tick archive with <= 100 records runs fast without iterating ticks', () => {
  const records = [];
  for (let i = 0; i < 40; i++) {
    const start = i * 20_000_000 + 1_000_000;
    records.push({
      key: `K${String(i).padStart(2, '0')}`,
      rev: 1,
      published: 1,
      action: 'SHOW',
      track: i % 2 === 0 ? 'Voice' : 'Atmosphere',
      start,
      end: start + 5_000_000,
      priority: i % 3,
      text: `Cue ${i}`
    });
  }
  const archive = {
    edition: 1,
    tracks: ['Voice', 'Atmosphere', 'Silent'],
    from: 0,
    to: 1_000_000_000,
    records
  };

  const t0 = performance.now();
  const tracks = compose(archive);
  const sheet = transcript(tracks);
  const elapsedMs = performance.now() - t0;

  assert.ok(elapsedMs < 200, `Expected <200ms for sparse 1B-tick archive, took ${elapsedMs.toFixed(2)}ms`);
  assert.equal(tracks[2].spans.length, 1);
  assert.deepEqual(tracks[2].spans[0], { start: 0, end: 1_000_000_000, key: null, text: null });
  assert.ok(sheet.startsWith('[0,1000000) SILENCE\n'));
  assert.ok(sheet.endsWith('[786000000,1000000000) SILENCE\n'));
});

test('hand-trace fixture matches hand-derived tables at cutoffs 1, 2, and 3', async () => {
  const raw = await readFile(new URL('../fixtures/hand-trace.json', import.meta.url), 'utf8');
  const base = JSON.parse(raw);

  // Cutoff 1
  const t1 = compose({ ...base, edition: 1 });
  assert.deepEqual(t1, [
    {
      name: 'Voice',
      spans: [
        { start: 0, end: 6, key: 'V1', text: 'Arrival & <bell>' },
        { start: 6, end: 8, key: 'V2', text: 'Old check' },
        { start: 8, end: 12, key: null, text: null }
      ]
    },
    {
      name: 'Ambient',
      spans: [
        { start: 0, end: 4, key: null, text: null },
        { start: 4, end: 8, key: 'A1', text: 'Footsteps' },
        { start: 8, end: 12, key: null, text: null }
      ]
    }
  ]);
  assert.equal(
    transcript(t1),
    '[0,4) Voice=Arrival & <bell>\n' +
    '[4,6) Voice=Arrival & <bell> | Ambient=Footsteps\n' +
    '[6,8) Voice=Old check | Ambient=Footsteps\n' +
    '[8,12) SILENCE\n'
  );

  // Cutoff 2
  const t2 = compose({ ...base, edition: 2 });
  assert.deepEqual(t2, [
    {
      name: 'Voice',
      spans: [
        { start: 0, end: 2, key: 'V1', text: 'Arrival & <bell>' },
        { start: 2, end: 8, key: 'V2', text: 'Ticket check' },
        { start: 8, end: 10, key: null, text: null },
        { start: 10, end: 12, key: 'V3', text: 'Door shuts' }
      ]
    },
    {
      name: 'Ambient',
      spans: [
        { start: 0, end: 4, key: null, text: null },
        { start: 4, end: 8, key: 'A1', text: 'Footsteps' },
        { start: 8, end: 12, key: null, text: null }
      ]
    }
  ]);
  assert.equal(
    transcript(t2),
    '[0,2) Voice=Arrival & <bell>\n' +
    '[2,4) Voice=Ticket check\n' +
    '[4,8) Voice=Ticket check | Ambient=Footsteps\n' +
    '[8,10) SILENCE\n' +
    '[10,12) Voice=Door shuts\n'
  );

  // Cutoff 3: A1 [4,8) and A2 [8,12) stay separate in compose(), merge across [6,10) in transcript()
  const t3 = compose({ ...base, edition: 3 });
  assert.deepEqual(t3, [
    {
      name: 'Voice',
      spans: [
        { start: 0, end: 6, key: 'V1', text: 'Arrival & <bell>' },
        { start: 6, end: 10, key: null, text: null },
        { start: 10, end: 12, key: 'V3', text: 'Door shuts' }
      ]
    },
    {
      name: 'Ambient',
      spans: [
        { start: 0, end: 4, key: null, text: null },
        { start: 4, end: 8, key: 'A1', text: 'Footsteps' },
        { start: 8, end: 12, key: 'A2', text: 'Footsteps' }
      ]
    }
  ]);
  assert.equal(
    transcript(t3),
    '[0,4) Voice=Arrival & <bell>\n' +
    '[4,6) Voice=Arrival & <bell> | Ambient=Footsteps\n' +
    '[6,10) Ambient=Footsteps\n' +
    '[10,12) Voice=Door shuts | Ambient=Footsteps\n'
  );
});

test('HTML rendering exposes [start, end), Gap, escaped < and &, responsive columns, and sheet parity', () => {
  const archive = {
    edition: 1,
    tracks: ['Voice', 'Sound'],
    from: 0,
    to: 6,
    records: [
      { key: 'K1', rev: 1, published: 1, action: 'SHOW', track: 'Voice', start: 0, end: 3, priority: 1, text: 'A < B & C' },
      { key: 'K2', rev: 1, published: 1, action: 'SHOW', track: 'Voice', start: 3, end: 6, priority: 1, text: 'A < B & C' }
    ]
  };
  const tracks = compose(archive);
  const sheet = transcript(tracks);
  const html = render(archive, tracks, sheet);

  assert.match(html, /col-12 col-md-6 col-xl-4/);
  assert.match(html, /\[0, 3\)/);
  assert.match(html, /\[3, 6\)/);
  assert.match(html, /<strong>Gap<\/strong>|class="cue-key">Gap</);
  assert.ok(html.includes('A &lt; B &amp; C'));
  assert.ok(html.includes('<a href="#edition">Edition</a>'));
  assert.ok(html.includes('<a href="#sheet">Reading sheet</a>'));
  assert.ok(html.includes(`<pre class="reading-sheet">[0,6) Voice=A &lt; B &amp; C\n</pre>`));
});
