import type { ImageMetadata } from 'astro';

/**
 * Device photos named in data/arm-images.toml by file name. Globbed so adding a
 * photo is a file plus a data entry, with no code change. A name with no file
 * throws, which fails the build instead of shipping a broken image.
 */
const files = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/arm/*.{png,jpg,jpeg,webp}', { eager: true },
);

export function armPhoto(name: string): ImageMetadata {
  const hit = files[`../assets/arm/${name}`];
  if (!hit) throw new Error(`ARM photo "${name}" is named in data/arm-images.toml but missing from astro/src/assets/arm/`);
  return hit.default;
}
