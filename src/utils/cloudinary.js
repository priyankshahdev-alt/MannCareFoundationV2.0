// Helpers for delivering Cloudinary-hosted images with automatic format/quality
// and responsive widths. Stored URLs stay untouched in the database; transforms
// are applied only in the delivery URL.

const UPLOAD_MARKER = "/image/upload/";

export function cloudinaryUrl(url, transformation) {
  if (!url || !transformation) return url;
  const index = url.indexOf(UPLOAD_MARKER);
  if (index === -1) return url;
  const insertAt = index + UPLOAD_MARKER.length;
  // Stored URLs are the original secure_url values, so the transform is inserted
  // directly after /image/upload/ and before the version/folder path.
  return `${url.slice(0, insertAt)}${transformation}/${url.slice(insertAt)}`;
}

export function cloudinarySrcSet(asset, sizes = [400, 800, 1200, 1600, 2000]) {
  if (!asset?.url) return undefined;
  const originalWidth = Number(asset.width) || 0;
  let widths = sizes.filter((width) => !originalWidth || width < originalWidth);
  if (originalWidth) {
    const capped = Math.min(originalWidth, 2400);
    if (!widths.includes(capped)) widths.push(capped);
  }
  if (!widths.length) widths = [800];
  widths.sort((a, b) => a - b);
  if (widths.length === 1 && widths[0] <= 400) return undefined;
  return widths
    .map(
      (width) =>
        `${cloudinaryUrl(asset.url, `f_auto,q_auto,c_limit,w_${width}`)} ${width}w`
    )
    .join(", ");
}

export function cloudinarySrc(asset, fallbackWidth = 1200) {
  if (!asset?.url) return "";
  return cloudinaryUrl(asset.url, `f_auto,q_auto,c_limit,w_${fallbackWidth}`);
}
