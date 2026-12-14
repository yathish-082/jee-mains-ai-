import { ResourceSourceKind, YouTubeVideoItem } from '../types/jee';

export interface ParsedYouTubeUrl {
  kind: 'channel_id' | 'handle' | 'playlist' | 'video' | 'external';
  value: string;
}

export function parseEducationalUrl(rawUrl: string): ParsedYouTubeUrl {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return { kind: 'external', value: rawUrl.trim() };
  }

  const host = url.hostname.toLowerCase();
  const isYt =
    host.includes('youtube.com') ||
    host === 'youtu.be' ||
    host.includes('youtube-nocookie.com');

  if (!isYt) {
    return { kind: 'external', value: rawUrl.trim() };
  }

  if (host === 'youtu.be') {
    const vid = url.pathname.replace(/^\//, '').split('/')[0];
    if (vid) return { kind: 'video', value: vid };
  }

  const vParam = url.searchParams.get('v');
  if (vParam) return { kind: 'video', value: vParam };

  const listParam = url.searchParams.get('list');
  if (listParam) return { kind: 'playlist', value: listParam };

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'shorts' && parts[1]) {
    return { kind: 'video', value: parts[1] };
  }
  if (parts[0] === 'channel' && parts[1]) {
    return { kind: 'channel_id', value: parts[1] };
  }
  if (parts[0] && parts[0].startsWith('@')) {
    return { kind: 'handle', value: parts[0] };
  }
  if ((parts[0] === 'c' || parts[0] === 'user') && parts[1]) {
    return { kind: 'handle', value: parts[1] };
  }

  return { kind: 'external', value: rawUrl.trim() };
}

export function inferSourceKindFromUrl(rawUrl: string): ResourceSourceKind {
  const parsed = parseEducationalUrl(rawUrl);
  if (parsed.kind === 'video') return 'video';
  if (parsed.kind === 'playlist') return 'playlist';
  if (parsed.kind === 'channel_id' || parsed.kind === 'handle')
    return 'channel';
  return 'website';
}

function formatIsoDuration(iso?: string): string | undefined {
  if (!iso) return undefined;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return undefined;
  const hours = parseInt(match[1] || '0', 10);
  const mins = parseInt(match[2] || '0', 10);
  const secs = parseInt(match[3] || '0', 10);
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface YtApiErrorPayload {
  error?: { message?: string; errors?: Array<{ reason?: string }> };
}

async function fetchYtJson<T>(endpoint: string): Promise<T> {
  const res = await fetch(endpoint);
  if (!res.ok) {
    let msg = `YouTube Data API returned HTTP ${res.status}.`;
    try {
      const errBody = (await res.json()) as YtApiErrorPayload;
      if (errBody.error?.message) {
        msg = errBody.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    if (res.status === 403) {
      throw new Error(
        `YouTube API access denied or quota exceeded (403): ${msg}`
      );
    }
    if (res.status === 400) {
      throw new Error(`Invalid YouTube API key or request (400): ${msg}`);
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

const TRANSCRIPT_LIMITATION_NOTE =
  'Transcript not fetched: YouTube Data API v3 captions.download requires channel-owner OAuth; using video title, description, and verified metadata only.';

export async function fetchYouTubeMetadataForSource(
  rawUrl: string,
  youtubeApiKey: string
): Promise<YouTubeVideoItem[]> {
  if (!youtubeApiKey.trim()) {
    throw new Error(
      'Enter a YouTube Data API v3 key in YouTube Sources to fetch live video and playlist metadata.'
    );
  }

  const key = encodeURIComponent(youtubeApiKey.trim());
  const parsed = parseEducationalUrl(rawUrl);

  if (parsed.kind === 'external') {
    throw new Error(
      'This URL is a non-YouTube course or educational website. It is saved as a reference link without YouTube API metadata.'
    );
  }

  if (parsed.kind === 'video') {
    const data = await fetchYtJson<{
      items?: Array<{
        id: string;
        snippet: {
          title: string;
          channelTitle: string;
          description: string;
          publishedAt: string;
          thumbnails?: { medium?: { url: string }; default?: { url: string } };
        };
        contentDetails?: { duration?: string };
      }>;
    }>(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(
        parsed.value
      )}&key=${key}`
    );

    if (!data.items || data.items.length === 0) {
      throw new Error(
        'No public video metadata found for this YouTube video ID.'
      );
    }

    return data.items.map((item) => ({
      id: item.id,
      title: item.snippet.title,
      channelName: item.snippet.channelTitle,
      thumbnailUrl:
        item.snippet.thumbnails?.medium?.url ??
        item.snippet.thumbnails?.default?.url,
      duration: formatIsoDuration(item.contentDetails?.duration),
      publishedAt: item.snippet.publishedAt,
      description: item.snippet.description,
      url: `https://www.youtube.com/watch?v=${item.id}`,
      transcriptAvailable: false,
      transcriptNote: TRANSCRIPT_LIMITATION_NOTE,
    }));
  }

  let playlistId = parsed.kind === 'playlist' ? parsed.value : '';

  if (parsed.kind === 'channel_id' || parsed.kind === 'handle') {
    const queryParam =
      parsed.kind === 'channel_id'
        ? `id=${encodeURIComponent(parsed.value)}`
        : `forHandle=${encodeURIComponent(parsed.value.replace(/^@/, ''))}`;

    const chData = await fetchYtJson<{
      items?: Array<{
        contentDetails?: { relatedPlaylists?: { uploads?: string } };
      }>;
    }>(
      `https://www.googleapis.com/youtube/v3/channels?part=contentDetails,snippet&${queryParam}&key=${key}`
    );

    const uploadsId =
      chData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsId) {
      throw new Error(
        'Channel could not be resolved via YouTube Data API v3. Verify the @handle or /channel/UC... URL.'
      );
    }
    playlistId = uploadsId;
  }

  const plData = await fetchYtJson<{
    items?: Array<{
      snippet: {
        title: string;
        channelTitle: string;
        videoOwnerChannelTitle?: string;
        description: string;
        publishedAt: string;
        resourceId?: { videoId?: string };
        thumbnails?: { medium?: { url: string }; default?: { url: string } };
      };
    }>;
  }>(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=15&playlistId=${encodeURIComponent(
      playlistId
    )}&key=${key}`
  );

  const items = (plData.items ?? []).filter(
    (i) => i.snippet?.resourceId?.videoId
  );
  if (items.length === 0) {
    throw new Error('No public videos returned for this playlist or channel.');
  }

  const videoIds = items
    .map((i) => i.snippet.resourceId!.videoId!)
    .slice(0, 15);
  const detailsData = await fetchYtJson<{
    items?: Array<{
      id: string;
      contentDetails?: { duration?: string };
      snippet?: { description?: string };
    }>;
  }>(
    `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,snippet&id=${encodeURIComponent(
      videoIds.join(',')
    )}&key=${key}`
  );

  const detailsMap = new Map(
    (detailsData.items ?? []).map((d) => [d.id, d])
  );

  return items.map((item) => {
    const vid = item.snippet.resourceId!.videoId!;
    const detail = detailsMap.get(vid);
    return {
      id: vid,
      title: item.snippet.title,
      channelName:
        item.snippet.videoOwnerChannelTitle || item.snippet.channelTitle,
      thumbnailUrl:
        item.snippet.thumbnails?.medium?.url ??
        item.snippet.thumbnails?.default?.url,
      duration: formatIsoDuration(detail?.contentDetails?.duration),
      publishedAt: item.snippet.publishedAt,
      description: detail?.snippet?.description ?? item.snippet.description,
      url: `https://www.youtube.com/watch?v=${vid}`,
      transcriptAvailable: false,
      transcriptNote: TRANSCRIPT_LIMITATION_NOTE,
    };
  });
}
