import { NextResponse } from 'next/server';
import snapshot from '@/variant/cafe3d/playlist.json';

// The jukebox's track list, read from the YouTube playlist so songs added to or
// taken off it show up without a redeploy. The response is cached for a day
// (ISR), so YouTube is asked about once a day, not once per visit: each call
// costs 1 unit of the YouTube Data API's free 10,000-unit daily quota per page
// of 50 videos.
//
// Tracks already in playlist.json keep their hand-tidied title and artist; new
// ones use the video title and channel until they are tidied there
// (`npm run sync:playlist`). Without YOUTUBE_API_KEY, or if YouTube fails, the
// saved list is served as it is.

export const revalidate = 86400;

const DAY = 86400;
const MAX_PAGES = 4; // 200 videos

type Track = { id: string; title: string; artist: string };
type Item = {
  snippet?: { title?: string; videoOwnerChannelTitle?: string; resourceId?: { videoId?: string } };
  status?: { privacyStatus?: string };
};

async function fromYouTube(key: string): Promise<Track[]> {
  const found: Track[] = [];
  let pageToken = '';
  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
    url.search = new URLSearchParams({
      part: 'snippet,status',
      maxResults: '50',
      playlistId: snapshot.playlist,
      key,
      ...(pageToken ? { pageToken } : {}),
    }).toString();
    const res = await fetch(url, { next: { revalidate: DAY } });
    if (!res.ok) throw new Error(`YouTube playlistItems: HTTP ${res.status}`);
    const data = (await res.json()) as { items?: Item[]; nextPageToken?: string };
    for (const item of data.items ?? []) {
      const id = item.snippet?.resourceId?.videoId;
      // Deleted and private videos stay on a playlist but cannot be played.
      if (!id || item.status?.privacyStatus === 'private' || !item.snippet?.videoOwnerChannelTitle) continue;
      found.push({
        id,
        title: item.snippet.title ?? '',
        artist: item.snippet.videoOwnerChannelTitle.replace(/ - Topic$/, ''),
      });
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return found;
}

export async function GET() {
  const key = process.env.YOUTUBE_API_KEY;
  let tracks: Track[] = snapshot.tracks;
  let source = 'snapshot';
  if (key) {
    try {
      const live = await fromYouTube(key);
      if (live.length) {
        const tidy = new Map(snapshot.tracks.map((t) => [t.id, t]));
        tracks = live.map((t) => tidy.get(t.id) ?? t);
        source = 'youtube';
      }
    } catch (error) {
      console.error('Playlist: could not read the YouTube playlist, serving the saved list.', error);
    }
  }
  return NextResponse.json({ playlist: snapshot.playlist, source, tracks });
}
