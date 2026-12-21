import type { ImageMetadata } from 'astro';

/**
 * Screenshots named in data/ (desktops.toml, packages.toml) by file name.
 * Globbed rather than imported one by one so adding a screenshot is a file plus
 * a data entry, with no code change. A name with no file throws, which fails
 * the build instead of shipping a broken image.
 */
const files = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/screenshots/*.{png,jpg,jpeg,webp}', { eager: true },
);

export function screenshot(name: string): ImageMetadata {
  const hit = files[`../assets/screenshots/${name}`];
  if (!hit) throw new Error(`screenshot "${name}" is named in data/ but missing from astro/src/assets/screenshots/`);
  return hit.default;
}
