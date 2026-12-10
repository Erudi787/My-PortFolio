// Refresh the cafe jukebox's track list from its public Spotify playlist.
//
//   npm run sync:playlist
//
// Spotify's embedded player has no shuffle control, so the jukebox picks a
// random track itself and needs the playlist's track ids. They are read once
// from the playlist's public embed page (no API keys) and saved to
// src/variant/cafe3d/playlist.json. Run it again after editing the playlist.
import { writeFile } from 'node:fs/promises';

const PLAYLIST_ID = '0ev3aDLpSWxSV6i7gSbTEf';
const OUT = new URL('../src/variant/cafe3d/playlist.json', import.meta.url);

const res = await fetch(`https://open.spotify.com/embed/playlist/${PLAYLIST_ID}`, {
  headers: { 'user-agent': 'Mozilla/5.0 (playlist sync)' },
});
if (!res.ok) throw new Error(`Spotify embed page: HTTP ${res.status}`);
const html = await res.text();
const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
if (!match) throw new Error('No embed data on the page; Spotify may have changed it.');

function findEntity(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node.trackList)) return node;
  for (const value of Object.values(node)) {
    const found = findEntity(value);
    if (found) return found;
  }
  return null;
}

const entity = findEntity(JSON.parse(match[1]));
if (!entity) throw new Error('No track list in the embed data.');

const tracks = entity.trackList
  .filter((t) => typeof t.uri === 'string' && t.uri.startsWith('spotify:track:') && t.isPlayable !== false)
  .map((t) => ({ uri: t.uri, title: t.title, artist: t.subtitle }));

const data = { playlist: `spotify:playlist:${PLAYLIST_ID}`, name: entity.name ?? entity.title ?? '', tracks };
await writeFile(OUT, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
console.log(`Saved ${tracks.length} tracks from "${data.name}".`);
