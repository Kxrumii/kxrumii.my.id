/** Cover dari Cover Art Archive. CORS-nya terbuka, jadi gambarnya bisa jadi tekstur WebGL. */
export type CoverSize = 250 | 500 | 1200;

export const coverUrl = (releaseGroupId: string, size: CoverSize = 500) =>
  `https://coverartarchive.org/release-group/${releaseGroupId}/front-${size}`;

const images = new Map<string, Promise<HTMLImageElement | null>>();

/** Muat dan decode cover; `null` kalau rilisan memang nggak punya cover. */
export function loadCover(releaseGroupId: string, size: CoverSize = 250): Promise<HTMLImageElement | null> {
  const url = coverUrl(releaseGroupId, size);
  let pending = images.get(url);
  if (!pending) {
    pending = new Promise((resolve) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.decoding = 'async';
      image.onload = () => {
        image.decode().then(() => resolve(image), () => resolve(image));
      };
      image.onerror = () => resolve(null);
      image.src = url;
    });
    images.set(url, pending);
  }
  return pending;
}
