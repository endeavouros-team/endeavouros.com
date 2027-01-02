import { defineCollection, z } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { parse as parseToml } from 'smol-toml';
import { footerIconNames } from './lib/footer-icons';
import { packageIconNames } from './lib/package-icons';

/**
 * The shared ../data directory is the single source of truth: the file() loader
 * reads it in place, outside the project root, so there is no copy of it inside
 * astro/ to drift from the one people edit.
 *
 * TOML's top level is always a table, so `[[mirrors]]` parses to
 * { mirrors: [...] }. The loader wants one entry per row carrying an `id`.
 *
 * smol-toml is already a direct dependency of astro, so declaring it adds no
 * packages to the lockfile.
 */
const tomlRows = (path: string, key: string) =>
  file(path, {
    parser: (text) => {
      const doc = parseToml(text) as Record<string, unknown>;
      const rows = (doc[key] ?? []) as Record<string, unknown>[];
      // getCollection() returns entries sorted by id, which would silently
      // reorder editorial lists (Firefox first, systemd-boot before GRUB).
      // Carry the declaration index so callers can restore file order.
      return rows.map((row, order) => ({ ...row, order, id: String(row.id ?? row.name) }));
    },
  });

export const CONTINENTS = [
  'Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania',
] as const;

const mirrors = defineCollection({
  loader: tomlRows('../data/mirrors.toml', 'mirrors'),
  schema: z.object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'id must be lowercase alphanumeric and hyphens'),
    continent: z.enum(CONTINENTS),
    country: z.string().min(2),
    countryCode: z.string().regex(/^[A-Z]{2}$/, 'countryCode must be two uppercase letters'),
    order: z.number().int(),
    name: z.string().min(2),
    // The directory holding the ISO. The three per-mirror URLs are composed
    // from this plus release.iso, never stored.
    base: z.string().url()
      .refine((u) => u.startsWith('https://'), 'mirrors must be served over https')
      .refine((u) => !u.endsWith('/'), 'drop the trailing slash, URLs are composed'),
    active: z.boolean().default(true),
  }),
});

/**
 * A truncated or mistyped checksum must fail the build rather than ship: it is
 * the value users verify their download against.
 */
const release = defineCollection({
  loader: file('../data/release.toml'),
  schema: z.object({
    codename: z.string().min(2),
    date: z.coerce.date(),
    iso: z.string().regex(
      /^EndeavourOS_[A-Za-z][A-Za-z-]*-\d{4}\.\d{2}\.\d{2}\.iso$/,
      'iso must match the release naming convention',
    ),
    sha512: z.string().regex(/^[0-9a-f]{128}$/, 'sha512 must be 128 lowercase hex characters'),
    sizeBytes: z.number().int().positive(),
    sha512Suffix: z.string().startsWith('.'),
    sigSuffix: z.string().startsWith('.'),
    magnet: z.string().startsWith('magnet:?xt=urn:btih:'),
    torrent: z.string().url(),
    signing: z.object({
      name: z.string(),
      email: z.string().email(),
      fingerprint: z.string().regex(
        /^([0-9A-F]{4} ){9}[0-9A-F]{4}$/,
        'fingerprint must be 40 hex characters in 10 space-separated groups',
      ),
      shortKey: z.string().regex(/^[0-9A-F]{8}$/),
      keyserver: z.string(),
    }),
    // Minimum values live in [current.requirements] and suggested ones in
    // [current.requirements.recommended]. Both are required because the
    // component renders both rows, and an optional table it reads anyway is a
    // TypeError at build time rather than a message naming the field.
    // `cores` is the number the CPU card shows.
    requirements: z.object({
      diskGb: z.number().int().positive(),
      ramGb: z.number().int().positive(),
      cores: z.number().int().positive(),
      cpu: z.string(),
      note: z.string(),
      recommended: z.object({
        diskGb: z.number().int().positive(),
        ramGb: z.number().int().positive(),
        cores: z.number().int().positive(),
        cpu: z.string(),
      }),
    }),
  }),
});

/**
 * site.toml is a flat table, and the file() loader would otherwise split each
 * top-level key into its own entry. Wrap it as a single row instead.
 */
const navItem = z.object({
  name: z.string(),
  url: z.string(),
  external: z.boolean().default(false),
  cta: z.boolean().default(false),
});

const site = defineCollection({
  loader: file('../data/site.toml', {
    parser: (text) => [{ id: 'site', ...(parseToml(text) as Record<string, unknown>) }],
  }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    tagline: z.string(),
    subtitle: z.string(),
    description: z.string(),
    url: z.string().url(),
    contentOrigins: z.array(z.string().url()).default([]),
    nav: z.array(navItem).min(1),
    footer: z.array(z.object({
      heading: z.string(),
      links: z.array(z.object({ name: z.string(), url: z.string().url(), icon: z.enum(footerIconNames).optional() })).min(1),
    })).min(1),
    community: z.array(z.object({ title: z.string(), text: z.string(), link: z.enum(footerIconNames) })).min(1),
  })
    .superRefine((s, ctx) => {
      const footerIcons = new Set(s.footer.flatMap((c) => c.links.map((l) => l.icon)));
      for (const t of s.community) {
        if (!footerIcons.has(t.link)) ctx.addIssue({ code: z.ZodIssueCode.custom,
          message: `community "${t.title}": no footer link has icon "${t.link}"` });
      }
      for (const n of s.nav) {
        const ok = n.external ? n.url.startsWith('https://') : n.url.startsWith('/');
        if (!ok) ctx.addIssue({ code: z.ZodIssueCode.custom,
          message: `nav "${n.name}": ${n.external ? 'external links must be https' : 'internal links must be root-relative'}` });
      }
    }),
});

/**
 * EndeavourOS ARM images. One row for the whole file, like site.toml: the
 * top-level `base` and `sha512Suffix` are the composition rule and belong with
 * the devices they apply to, not split into a separate entry.
 *
 * The image filenames are `-latest` release assets, so they are stable across
 * rebuilds. `make arm` HEADs every composed URL, which is the ARM equivalent of
 * `make mirrors` and the only thing that can prove this file still describes
 * what upstream actually publishes.
 */
const arm = defineCollection({
  loader: file('../data/arm-images.toml', {
    parser: (text) => [{ id: 'arm', ...(parseToml(text) as Record<string, unknown>) }],
  }),
  schema: z.object({
    id: z.string(),
    base: z.string().url().refine((u) => !u.endsWith('/'), 'drop the trailing slash, URLs are composed'),
    sha512Suffix: z.string().startsWith('.'),
    devices: z.array(z.object({
      id: z.string().regex(/^[a-z0-9-]+$/),
      name: z.string().min(2),
      tag: z.string().min(2),
      image: z.string().regex(/\.img\.xz$/, 'image must be an .img.xz filename'),
      server: z.boolean().default(false),
      kind: z.enum(['board', 'laptop', 'server']).default('board'),
      specs: z.array(z.string().min(2)).min(2).max(4),
      photo: z.string().regex(/^[a-z0-9][a-z0-9-]*\.(png|jpe?g|webp)$/,
        'a file name in astro/src/assets/arm/, lowercase, e.g. rpi-5b.jpg').optional(),
      photoAlt: z.string().min(1).optional(),
    }).refine((d) => !d.photo || d.photoAlt, { message: 'a device with a photo needs photoAlt' })).min(1),
  }),
});

const packages = defineCollection({
  loader: tomlRows('../data/packages.toml', 'packages'),
  schema: z.object({
    id: z.string(),
    order: z.number().int(),
    name: z.string(),
    desc: z.string(),
    url: z.string().url().optional(),
    icon: z.enum(packageIconNames).optional(),
  }),
});

/** A file name in astro/src/assets/screenshots/; lib/screenshots.ts resolves it. */
const screenshotFile = z.string().regex(/^[a-z0-9][a-z0-9-]*\.(png|jpe?g|webp)$/,
  'a file name in astro/src/assets/screenshots/, lowercase, e.g. desktop-gnome-dark.png');

const bootloaders = defineCollection({
  loader: tomlRows('../data/packages.toml', 'bootloaders'),
  schema: z.object({
    id: z.string(), order: z.number().int(), name: z.string(), desc: z.string(),
    image: screenshotFile.optional(),
    alt: z.string().min(1).optional(),
  }).refine((b) => !b.image || b.alt, { message: 'a bootloader with an image needs alt text' }),
});

const desktops = defineCollection({
  loader: tomlRows('../data/desktops.toml', 'desktops'),
  schema: z.object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'lowercase id, used in the element id'),
    order: z.number().int(),
    name: z.string().min(1),
    dark: screenshotFile,
    light: screenshotFile.optional(),
    alt: z.string().min(1),
  }),
});

/**
 * News announcements, imported from WordPress by scripts/import-news.py.
 *
 * The only authored-Markdown collection on the site; everything else is TOML
 * out of ../data. Hero images go through image() so Astro's pipeline owns the
 * resizing and format negotiation rather than shipping the 2560px original.
 *
 * Alt text is a three-state decision, not a two-state one. A hero is described,
 * or it is deliberately decorative and correctly carries no description, or
 * nobody has looked at it yet. heroDecorative separates the middle case from
 * the last, which is why heroAlt is not .min(1): most of these heroes are
 * release artwork sitting directly under a heading that already names the
 * release, and describing them would make a screen reader announce the same
 * thing twice. An empty alt is the correct treatment there, not a gap.
 */
const news = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/news' }),
  schema: ({ image }) => z.object({
    title: z.string().min(4),
    description: z.string().min(20).max(200),
    date: z.coerce.date(),
    author: z.string().min(2),
    hero: image(),
    heroAlt: z.string(),
    heroDecorative: z.boolean().default(false),
  }),
});

export const collections = { mirrors, release, site, packages, bootloaders, desktops, news, arm };
