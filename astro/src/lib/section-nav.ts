/**
 * The jump strip, one rule for every page: a page with at least two top-level
 * sections that carry an <h2> gets a strip of links to them at the foot of its
 * first section (the page head), and that head fills the first screen so the
 * strip closes it. Nothing is configured per page: the entries are the headings
 * the sections already show.
 *
 * Base.astro runs this over the rendered page body at build time. Anchors reuse
 * an id already on the <h2> or the <section>; a section with neither gets one
 * made from its heading.
 */

const MIN_SECTIONS = 2;

type Block = { start: number; openEnd: number; end: number; open: string; body: string };

/** Top-level <section> elements of the body, nested ones skipped. */
function topLevelSections(html: string): Block[] {
  const tag = /<(\/?)section\b[^>]*>/g;
  const blocks: Block[] = [];
  let depth = 0;
  let start = 0;
  let openEnd = 0;
  let open = '';
  for (let m; (m = tag.exec(html)); ) {
    if (m[1] === '') {
      if (depth === 0) { start = m.index; openEnd = tag.lastIndex; open = m[0]; }
      depth++;
    } else if (depth > 0 && --depth === 0) {
      blocks.push({ start, openEnd, end: m.index, open, body: html.slice(openEnd, m.index) });
    }
  }
  return blocks;
}

const text = (s: string) =>
  s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const slug = (s: string) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const idOf = (tag: string) => tag.match(/\sid="([^"]+)"/)?.[1];
const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function addSectionNav(html: string): string {
  const blocks = topLevelSections(html);
  if (blocks.length < 2) return html;

  // Every section after the page head whose own first <h2> gives it a title.
  const targets: { block: Block; title: string; id: string; addId: boolean }[] = [];
  for (const block of blocks.slice(1)) {
    const h2 = block.body.match(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/);
    if (!h2) continue;
    const title = text(h2[2]);
    const existing = idOf(h2[0]) ?? idOf(block.open);
    targets.push({ block, title, id: existing ?? slug(title), addId: !existing });
  }
  if (targets.length < MIN_SECTIONS) return html;

  const nav =
    '<nav class="section-nav" aria-label="On this page"><ul class="container">' +
    targets.map((t) => `<li><a href="#${escape(t.id)}">${escape(t.title)}</a></li>`).join('') +
    '</ul></nav>';

  // Splice from the back so earlier offsets stay valid.
  const head = blocks[0];
  let out = html;
  for (const t of [...targets].reverse()) {
    if (!t.addId) continue;
    const at = t.block.start + '<section'.length;
    out = out.slice(0, at) + ` id="${escape(t.id)}"` + out.slice(at);
  }
  out = out.slice(0, head.end) + nav + out.slice(head.end);
  const classAt = head.open.match(/\sclass="/);
  out = classAt
    ? out.slice(0, head.start + classAt.index! + classAt[0].length) + 'page-head ' +
      out.slice(head.start + classAt.index! + classAt[0].length)
    : out.slice(0, head.start + '<section'.length) + ' class="page-head"' +
      out.slice(head.start + '<section'.length);
  return out;
}
