import { cloudinarySrc, cloudinarySrcSet } from "../utils/cloudinary";

/**
 * Image element backed by a Cloudinary asset stored in Neon.
 * Asset shape: { url, publicId, width, height, alt }.
 */
export default function CloudImage({
  asset,
  alt,
  className = "",
  sizes = "100vw",
  loading = "lazy",
  decoding = "async",
  noTransform = false,
  ...rest
}) {
  if (!asset?.url) return null;

  const resolvedAlt = alt ?? asset.alt ?? "";
  if (noTransform) {
    return (
      <img
        src={asset.url}
        alt={resolvedAlt}
        className={className}
        loading={loading}
        decoding={decoding}
        {...rest}
      />
    );
  }

  const srcSet = cloudinarySrcSet(asset);
  return (
    <img
      src={cloudinarySrc(asset)}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={resolvedAlt}
      className={className}
      loading={loading}
      decoding={decoding}
      {...rest}
    />
  );
}
