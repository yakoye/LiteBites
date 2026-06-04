import React from 'react';
import imageManifest from '@/data/image-manifest.json';

export interface ImageManifestEntry {
  name: string;
  title: string;
  alt: string;
  desc?: string;
  basePath: string;
  sizes: number[];
  format: 'webp';
  width?: number | null;
  height?: number | null;
  originalArchive?: string;
}

export type ResponsiveImageVariant = 'card' | 'hero' | 'detail';

type NativeImageProps = Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  'src' | 'srcSet' | 'sizes' | 'loading' | 'alt' | 'fetchPriority'
>;

export interface ResponsiveImageProps extends NativeImageProps {
  imageKey?: string;
  image?: ImageManifestEntry;
  fallbackSrc?: string;
  alt?: string;
  sizes?: string;
  loading?: 'eager' | 'lazy';
  priority?: boolean;
  variant?: ResponsiveImageVariant;
}

const manifest = imageManifest as Record<string, ImageManifestEntry>;

const DEFAULT_SIZES: Record<ResponsiveImageVariant, string> = {
  card: '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px',
  detail: '(max-width: 768px) 100vw, 672px',
  hero: '100vw',
};

function pickFallbackSize(entry: ImageManifestEntry, variant: ResponsiveImageVariant) {
  const sortedSizes = [...entry.sizes].sort((left, right) => left - right);
  if (variant === 'hero' || variant === 'detail') {
    return sortedSizes[sortedSizes.length - 1];
  }

  return sortedSizes.find((size) => size >= 480) ?? sortedSizes[sortedSizes.length - 1];
}

export function getImageKeyFromPath(imagePath: string) {
  return imagePath.split('/').pop()?.replace(/\.[^.]+$/, '') ?? imagePath;
}

function normalizeFallbackSrc(src?: string) {
  if (!src) return undefined;
  if (/^(https?:|data:|\/)/.test(src)) return src;
  return `/images/${src}`;
}

export default function ResponsiveImage({
  imageKey,
  image,
  fallbackSrc,
  alt,
  sizes,
  loading,
  priority = false,
  variant = 'card',
  ...props
}: ResponsiveImageProps) {
  const entry = image ?? (imageKey ? manifest[imageKey] : undefined);

  if (!entry) {
    const src = normalizeFallbackSrc(fallbackSrc);
    if (!src) return null;

    const isHighPriority = priority || variant === 'hero';
    const priorityProps = {
      fetchPriority: isHighPriority ? 'high' : 'auto',
    } as Record<string, string>;

    return (
      <img
        src={src}
        alt={alt ?? ''}
        loading={loading ?? (isHighPriority ? 'eager' : 'lazy')}
        decoding="async"
        {...priorityProps}
        {...props}
      />
    );
  }

  const fallbackSize = pickFallbackSize(entry, variant);
  const isHighPriority = priority || variant === 'hero';
  const priorityProps = {
    fetchPriority: isHighPriority ? 'high' : 'auto',
  } as Record<string, string>;

  return (
    <img
      src={`${entry.basePath}-${fallbackSize}.${entry.format}`}
      srcSet={entry.sizes
        .map((size) => `${entry.basePath}-${size}.${entry.format} ${size}w`)
        .join(', ')}
      sizes={sizes ?? DEFAULT_SIZES[variant]}
      alt={alt ?? entry.alt}
      loading={loading ?? (isHighPriority ? 'eager' : 'lazy')}
      decoding="async"
      width={props.width ?? entry.width ?? undefined}
      height={props.height ?? entry.height ?? undefined}
      {...priorityProps}
      {...props}
    />
  );
}
