export function transcript(tracks) {
  if (!tracks || tracks.length === 0) return '';

  const boundaries = new Set();
  for (const track of tracks) {
    for (const span of track.spans) {
      boundaries.add(span.start);
      boundaries.add(span.end);
    }
  }

  const ticks = [...boundaries].sort((a, b) => a - b);
  if (ticks.length < 2) return '';

  const indices = new Array(tracks.length).fill(0);
  const intervals = [];

  for (let i = 0; i + 1 < ticks.length; i++) {
    const start = ticks[i];
    const end = ticks[i + 1];
    const entries = [];

    for (let t = 0; t < tracks.length; t++) {
      const spans = tracks[t].spans;
      while (indices[t] < spans.length && spans[indices[t]].end <= start) {
        indices[t]++;
      }
      const span = spans[indices[t]];
      if (span && span.start <= start && end <= span.end && span.key !== null) {
        entries.push(`${tracks[t].name}=${span.text}`);
      }
    }

    const reading = entries.length > 0 ? entries.join(' | ') : 'SILENCE';
    const previous = intervals.at(-1);
    if (previous && previous.reading === reading) {
      previous.end = end;
    } else {
      intervals.push({ start, end, reading });
    }
  }

  return intervals.map(item => `[${item.start},${item.end}) ${item.reading}`).join('\n') + '\n';
}
