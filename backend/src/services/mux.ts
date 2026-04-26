import Mux from '@mux/mux-node';

let _mux: Mux | null = null;

function getMux(): Mux {
  if (!_mux) {
    const tokenId = process.env.MUX_TOKEN_ID;
    const tokenSecret = process.env.MUX_TOKEN_SECRET;
    if (!tokenId || !tokenSecret) throw new Error('MUX_TOKEN_ID / MUX_TOKEN_SECRET not set');
    _mux = new Mux({ tokenId, tokenSecret });
  }
  return _mux;
}

export interface MuxAsset {
  assetId: string;
  playbackId: string;
  status: string;
  duration: number | null;
  streamUrl: string;
  thumbnailUrl: string;
}

/** Create a direct-upload URL for a new video. */
export async function createUploadUrl(contentId: string, contentTitle: string): Promise<{
  uploadId: string;
  uploadUrl: string;
}> {
  const mux = getMux();
  const upload = await mux.video.uploads.create({
    cors_origin: '*',
    new_asset_settings: {
      playback_policy: ['public'],
      // Store our internal IDs in passthrough (max 255 chars)
      passthrough: JSON.stringify({ contentId, title: contentTitle }).slice(0, 255),
    },
  });
  return { uploadId: upload.id, uploadUrl: upload.url! };
}

/** Get full asset info for a Mux asset ID. */
export async function getAsset(assetId: string): Promise<MuxAsset> {
  const mux = getMux();
  const asset = await mux.video.assets.retrieve(assetId);
  const playbackId = asset.playback_ids?.[0]?.id ?? '';
  return {
    assetId: asset.id,
    playbackId,
    status: asset.status,
    duration: asset.duration ?? null,
    streamUrl: playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : '',
    thumbnailUrl: playbackId ? `https://image.mux.com/${playbackId}/thumbnail.jpg` : '',
  };
}

/** List all Mux assets (for admin view). */
export async function listAssets(limit = 25) {
  const mux = getMux();
  const page = await mux.video.assets.list({ limit });
  const results: any[] = [];
  for await (const asset of page) {
    const playbackId = asset.playback_ids?.[0]?.id ?? '';
    results.push({
      assetId: asset.id,
      playbackId,
      status: asset.status,
      duration: asset.duration ?? null,
      streamUrl: playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : '',
      thumbnailUrl: playbackId ? `https://image.mux.com/${playbackId}/thumbnail.jpg` : '',
      passthrough: (asset as any).passthrough ?? null,
    });
  }
  return results;
}

/** Delete a Mux asset. */
export async function deleteAsset(assetId: string): Promise<void> {
  const mux = getMux();
  await mux.video.assets.delete(assetId);
}

/**
 * Build a Mux playback URL from a stored playback ID.
 * Returns null if no playback ID is available.
 */
export function buildStreamUrl(playbackId: string | null | undefined): string | null {
  if (!playbackId) return null;
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

export function buildThumbnailUrl(playbackId: string | null | undefined, time = 0): string | null {
  if (!playbackId) return null;
  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=${time}`;
}
