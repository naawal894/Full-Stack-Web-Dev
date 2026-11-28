import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { compose } from './edition.js';
import { transcript } from './transcript.js';
import { render } from './page.js';

const input = process.argv[2] || 'fixtures/gallery.json';
const archive = JSON.parse(await readFile(input, 'utf8'));
const tracks = compose(archive);
const sheet = transcript(tracks);
await mkdir('dist', {recursive: true});
await Promise.all([
  writeFile('dist/index.html', render(archive, tracks, sheet)),
  writeFile('dist/reading.txt', sheet),
  copyFile('vendor/grid.css', 'dist/grid.css'),
  copyFile('src/page.css', 'dist/page.css')
]);
console.log('Open dist/index.html in your browser.');
