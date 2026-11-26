import { downloadImage } from './download';

export type ShareContentResult = 'shared' | 'fallback' | 'cancelled' | 'error';

async function urlToFile(url: string, filename: string): Promise<File | null> {
  try {
    if (url.startsWith('data:')) {
      const res = await fetch(url);
      const blob = await res.blob();
      const type = blob.type || 'image/jpeg';
      const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
      return new File([blob], filename.replace(/\.\w+$/, `.${ext}`), { type });
    }
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const type = blob.type || 'application/octet-stream';
    return new File([blob], filename, { type });
  } catch {
    return null;
  }
}

function slugFilename(base: string, index: number, kind: 'image' | 'video') {
  const safe = (base || 'content')
    .replace(/[^\w\-]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 40);
  const ext = kind === 'video' ? 'mp4' : 'jpg';
  return `${safe}_${index + 1}.${ext}`;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Share via device share sheet (no social APIs).
 * Fallback: copy caption + download media files.
 */
export async function shareContent(options: {
  title?: string;
  text?: string;
  imageUrls?: string[];
  videoUrls?: string[];
}): Promise<ShareContentResult> {
  const title = (options.title || 'Marketing content').trim();
  const text = (options.text || '').trim();
  const imageUrls = (options.imageUrls || []).filter(Boolean);
  const videoUrls = (options.videoUrls || []).filter(Boolean);

  const files: File[] = [];
  for (let i = 0; i < imageUrls.length; i++) {
    const file = await urlToFile(imageUrls[i], slugFilename(title, i, 'image'));
    if (file) files.push(file);
  }
  for (let i = 0; i < videoUrls.length; i++) {
    const file = await urlToFile(
      videoUrls[i],
      slugFilename(title, imageUrls.length + i, 'video')
    );
    if (file) files.push(file);
  }

  const canShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  if (canShare) {
    try {
      const payload: ShareData = { title, text: text || title };
      if (files.length > 0 && navigator.canShare?.({ files })) {
        payload.files = files;
      }
      await navigator.share(payload);
      return 'shared';
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return 'cancelled';
      // fall through to download/copy fallback
    }
  }

  // Fallback — no social APIs: copy caption + download media
  if (text) await copyText(text);

  let downloaded = 0;
  for (let i = 0; i < imageUrls.length; i++) {
    try {
      await downloadImage(imageUrls[i], slugFilename(title, i, 'image'));
      downloaded += 1;
    } catch {
      // ignore single failures
    }
  }
  for (let i = 0; i < videoUrls.length; i++) {
    try {
      await downloadImage(
        videoUrls[i],
        slugFilename(title, imageUrls.length + i, 'video')
      );
      downloaded += 1;
    } catch {
      // ignore
    }
  }

  if (text || downloaded > 0) return 'fallback';
  return 'error';
}
