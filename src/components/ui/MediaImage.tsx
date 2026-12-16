import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import { ImageOff } from 'lucide-react';
import { isMediaKey, loadMediaObjectUrl } from '@/utils/mediaStorage';
import '@/components/ui/ui.css';

export interface MediaImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt: string;
  fallbackSize?: number;
}

export function MediaImage({
  src,
  alt,
  fallbackSize = 24,
  className = '',
  ...rest
}: MediaImageProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => {
    if (!src || isMediaKey(src)) return null;
    return src;
  });

  useEffect(() => {
    if (!src) {
      setResolvedUrl(null);
      return;
    }

    if (!isMediaKey(src)) {
      setResolvedUrl(src);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    loadMediaObjectUrl(src).then((url) => {
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      objectUrl = url;
      setResolvedUrl(url);
    });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src]);

  if (!resolvedUrl) {
    return (
      <div
        className={['tc-media-image', 'tc-media-image--fallback', className].filter(Boolean).join(' ')}
        role="img"
        aria-label={alt}
      >
        <ImageOff size={fallbackSize} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      className={['tc-media-image', className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
}
