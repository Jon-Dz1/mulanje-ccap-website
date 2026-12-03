import { useState, type ImgHTMLAttributes } from "react";
import { apiUrl } from "@/lib/apiBase";

type MediaImageProps = ImgHTMLAttributes<HTMLImageElement> & { src: string };
const MEDIA_WIDTHS = [480, 960, 1440] as const;

function localMediaFilename(src: string) {
  try {
    const pathname = new URL(src, window.location.origin).pathname;
    if (!pathname.startsWith("/media/")) return null;
    const filename = decodeURIComponent(pathname.slice("/media/".length));
    return filename && !filename.includes("/") ? filename : null;
  } catch {
    return null;
  }
}

function optimizedMediaUrl(filename: string, width: number) {
  const query = new URLSearchParams({ filename, width: String(width) });
  return apiUrl(`/api/public/media/image?${query}`);
}

export default function MediaImage({
  src,
  srcSet,
  sizes = "100vw",
  loading = "lazy",
  decoding = "async",
  onError,
  ...props
}: MediaImageProps) {
  const [useOriginal, setUseOriginal] = useState(false);
  const filename = localMediaFilename(src);
  const optimizedFilename = filename && !useOriginal ? filename : null;

  return (
    <img
      {...props}
      src={optimizedFilename ? optimizedMediaUrl(optimizedFilename, 960) : src}
      srcSet={optimizedFilename
        ? MEDIA_WIDTHS.map((width) => `${optimizedMediaUrl(optimizedFilename, width)} ${width}w`).join(", ")
        : srcSet}
      sizes={sizes}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        if (optimizedFilename) {
          setUseOriginal(true);
          return;
        }
        onError?.(event);
      }}
    />
  );
}
