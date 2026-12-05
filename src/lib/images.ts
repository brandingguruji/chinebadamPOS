/**
 * Converts Google Drive share links into fast, direct Google CDN image URLs.
 * Supports:
 *  - https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing
 *  - https://drive.google.com/open?id=<FILE_ID>
 *  - https://drive.google.com/uc?id=<FILE_ID>&export=view
 *  - https://drive.google.com/thumbnail?id=<FILE_ID>
 * Non-Google-Drive URLs are returned as-is.
 */
export function normalizeImageUrl(rawUrl?: string, width = 600): string {
  const url = String(rawUrl ?? '').trim();
  if (!url) return '';

  if (/drive\.google\.com/i.test(url)) {
    let fileId = '';
    const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (fileMatch) {
      fileId = fileMatch[1];
    } else {
      const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
      if (idMatch) {
        fileId = idMatch[1];
      }
    }
    if (fileId) {
      return `https://lh3.googleusercontent.com/d/${fileId}=w${width}`;
    }
  }

  return url;
}
