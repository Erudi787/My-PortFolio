// Refresh the cafe jukebox's track list from its public YouTube playlist.
//
//   npm run sync:playlist
//
// The jukebox shuffles the playlist itself, so it needs the video ids. They are
// read from the playlist's public page (no API key) and merged into
// src/variant/cafe3d/playlist.json: videos already listed keep their
// hand-tidied title and artist, new ones get the video title and channel (tidy
// those by hand), and videos taken off the playlist are dropped.
// Only the first page of the playlist (about 100 videos) is read.
import { readFile, writeFile } from 'node:fs/promises';

const PLAYLIST_ID = 'PLRqRzHOSkKrw';
const OUT = new URL('../src/variant/cafe3d/playlist.json', import.meta.url);

const res = await fetch(`https://www.youtube.com/playlist?list=${PLAYLIST_ID}`, {
  headers: { 'user-agent': 'Mozilla/5.0 (playlist sync)', 'accept-language': 'en' },
});
if (!res.ok) throw new Error(`YouTube playlist page: HTTP ${res.status}`);
const html = await res.text();
const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
if (!match) throw new Error('No playlist data on the page; YouTube may have changed it.');
const data = JSON.parse(match[1]);

const name = data.metadata?.playlistMetadataRenderer?.title ?? '';
const found = [];
(function walk(node) {
  if (!node || typeof node !== 'object') return;
  const lockup = node.lockupViewModel;
  if (lockup?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
    const meta = lockup.metadata?.lockupMetadataViewModel;
    const rows = meta?.metadata?.contentMetadataViewModel?.metadataRows ?? [];
    found.push({
      id: lockup.contentId,
      title: meta?.title?.content ?? '',
      artist: (rows[0]?.metadataParts?.[0]?.text?.content ?? '').replace(/ - Topic$/, ''),
    });
  }
  for (const value of Object.values(node)) walk(value);
})(data);
if (!found.length) throw new Error('No videos found in the playlist data.');

let known = [];
try {
  known = JSON.parse(await readFile(OUT, 'utf8')).tracks ?? [];
} catch {
  // first run
}
const byId = new Map(known.filter((t) => t.id).map((t) => [t.id, t]));
const tracks = found.map((t) => byId.get(t.id) ?? t);
const added = found.filter((t) => !byId.has(t.id));
const removed = [...byId.values()].filter((t) => !found.some((f) => f.id === t.id));

await writeFile(OUT, `${JSON.stringify({ playlist: PLAYLIST_ID, name, tracks }, null, 2)}\n`, 'utf8');
console.log(`Saved ${tracks.length} videos from "${name}".`);
for (const t of added) console.log(`  + ${t.id}  ${t.title} · ${t.artist}  (tidy the title and artist by hand)`);
for (const t of removed) console.log(`  - ${t.id}  ${t.title} · ${t.artist}`);
