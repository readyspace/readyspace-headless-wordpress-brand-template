import spec from '../src/lib/profile.cjs';
import core from '../src/lib/blocks.cjs';
export function seed(id) {
  const p = spec.loadProfile(id),
    pages = spec.loadPages(id, p);
  spec.checkAssets(id, p, pages);
  return {
    id,
    items: pages.map((v) => ({
      slug: v.slug,
      title: v.title,
      kind: v.kind,
      nav: v.nav,
      art: v.art,
      alt: v.alt,
      image: v.art ? spec.read(id, v.art).toString('base64') : undefined,
      html: core.blocks(v, p, pages),
    })),
  };
}
