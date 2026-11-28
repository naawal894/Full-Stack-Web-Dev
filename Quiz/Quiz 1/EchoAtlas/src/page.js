function escape(value) {
  const chars = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
  return String(value).replace(/[&<>"']/g, ch => chars[ch]);
}

function panel(track) {
  const rows = track.spans.map(span => {
    const range = '<span class="time">[' + span.start + ', ' + span.end + ')</span>';
    if (span.key === null) {
      return '<li>' + range + ' <strong class="cue-key">Gap</strong></li>';
    }
    return '<li>' + range + ' <strong class="cue-key">' + escape(span.key) + '</strong> ' +
      '<span class="cue-text">' + escape(span.text) + '</span></li>';
  }).join('');
  return '<article class="col-12 col-md-6 col-xl-4 track-panel"><div class="track-card"><h3>' +
    escape(track.name) + '</h3><ol>' + rows + '</ol></div></article>';
}

export function render(archive, tracks, sheet) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Echo Atlas | Listening edition</title><link rel="stylesheet" href="grid.css">
<link rel="stylesheet" href="page.css"></head><body>
<header><p class="eyebrow">Museum listening room</p><h1>Echo Atlas</h1><nav aria-label="Exhibit sections">
<a href="#edition">Edition</a> <a href="#sheet">Reading sheet</a></nav></header>
<main><section id="edition" tabindex="-1"><h2>Edition ${archive.edition}</h2>
<p class="window-meta">Playback window [${archive.from}, ${archive.to})</p>
<div class="row g-3">${tracks.map(panel).join('')}</div></section>
<section id="sheet" tabindex="-1"><h2>Reading sheet</h2><pre class="reading-sheet">${escape(sheet)}</pre></section></main>
</body></html>`;
}
