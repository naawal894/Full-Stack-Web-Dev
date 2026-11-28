function selectRecords(records, edition) {
  const byKey = new Map();
  for (const row of records) {
    if (row.published > edition) continue;
    const before = byKey.get(row.key);
    if (!before || row.rev > before.rev) {
      byKey.set(row.key, row);
    }
  }
  return [...byKey.values()].filter(row => row.action === 'SHOW');
}

function compareCues(a, b) {
  if (a.priority !== b.priority) return b.priority - a.priority;
  if (a.published !== b.published) return b.published - a.published;
  if (a.key !== b.key) return a.key < b.key ? -1 : 1;
  return 0;
}

function segmentAt(candidates, start, end) {
  let winner = null;
  for (const cue of candidates) {
    if (cue.start <= start && start < cue.end) {
      if (!winner || compareCues(cue, winner) < 0) {
        winner = cue;
      }
    }
  }
  return {
    start,
    end,
    key: winner ? winner.key : null,
    text: winner ? winner.text : null
  };
}

function makeTrack(rows, name, from, to) {
  const candidates = rows.filter(row => row.track === name && row.end > from && row.start < to);
  const boundaries = new Set([from, to]);
  for (const row of candidates) {
    boundaries.add(Math.max(from, row.start));
    boundaries.add(Math.min(to, row.end));
  }
  const ticks = [...boundaries].sort((a, b) => a - b);
  const spans = [];
  for (let i = 0; i + 1 < ticks.length; i++) {
    const next = segmentAt(candidates, ticks[i], ticks[i + 1]);
    const previous = spans.at(-1);
    if (previous && previous.key === next.key) {
      previous.end = next.end;
    } else {
      spans.push(next);
    }
  }
  return { name, spans };
}

export function compose(archive) {
  const { records, edition, tracks, from, to } = archive;
  const selected = selectRecords(records, edition);
  return tracks.map(track => makeTrack(selected, track, from, to));
}
