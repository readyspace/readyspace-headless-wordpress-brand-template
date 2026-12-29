const fs = require('node:fs');
const path = require('node:path');
const { z } = require('zod');
const text = z.string().trim().min(1).max(2000);
const hex = z.string().regex(/^#[a-fA-F0-9]{6}$/);
const slug = z.string().regex(/^[a-z][a-z0-9-]{0,60}$/);
const image = z.string().regex(/^[a-zA-Z0-9_-]+\.(png|webp|jpg)$/);
const link = z.string().regex(/^(\/(?:[a-z0-9-]+\/)*|https:\/\/[a-z0-9.-]+(?:\/[^\s\\]*)?)$/);
const approval = z.enum(['proposed', 'approved', 'missing']);
const modules = [
  'offers',
  'process',
  'team',
  'locations',
  'cases',
  'pricing',
  'events',
  'faq',
  'bookings',
  'newsletter',
];
const profile = z.strictObject({
  sample: z.boolean(),
  path: z.enum(['new', 'established']),
  name: text,
  positioning: text,
  audience: text,
  market: text,
  differentiators: z.array(text).min(1),
  voice: text,
  offers: z.array(text).min(1),
  locales: z.array(z.string().regex(/^[a-z]{2,3}(-[A-Za-z]{2,8})*$/)).min(1),
  publicContact: z.strictObject({
    email: z.email().optional(),
    phone: z
      .string()
      .regex(/^\+[\d ]+$/)
      .optional(),
  }),
  cta: z.strictObject({
    action: z.enum(['booking', 'consultation', 'enquiry', 'purchase', 'subscribe']),
    label: text,
    href: link,
  }),
  style: z.strictObject({
    composition: z.enum(['split', 'panorama']),
    heading: z.enum(['serif', 'grotesk', 'system']),
    paper: hex,
    ink: hex,
    accent: hex,
    onAccent: hex,
    surface: hex,
    round: z.number().int().min(0).max(60),
  }),
  assets: z.strictObject({
    logo: image.optional(),
    inverse: image.optional(),
    icon: image,
    touch: image,
    social: image,
  }),
  rights: text,
  approvals: z.strictObject({
    identity: approval,
    copy: approval,
    assets: approval,
    privacy: approval,
    destination: approval,
  }),
  modules: z.array(z.enum(modules)),
  privacy: link.optional(),
});
const card = z.strictObject({
  title: text,
  body: text,
  link: z.strictObject({ label: text, href: link }).optional(),
});
const section = z.strictObject({ type: z.enum(modules), title: text, items: z.array(card) });
const page = z.strictObject({
  slug,
  kind: z.enum(['home', 'page', 'offer', 'article', 'listing', 'privacy', 'contact']),
  title: text,
  eyebrow: text.optional(),
  intro: text,
  body: z.array(text),
  nav: text.optional(),
  art: image.optional(),
  alt: text.optional(),
  sections: z.array(section).optional(),
});
const content = z.array(page).min(1);
function contrast(a, b) {
  function light(c) {
    const [r, g, b] = c
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return r * 0.2126 + g * 0.7152 + b * 0.0722;
  }
  const l = light(a),
    r = light(b);
  return (Math.max(l, r) + 0.05) / (Math.min(l, r) + 0.05);
}
function validate(raw) {
  const p = profile.parse(raw),
    s = p.style;
  for (const [a, b] of [
    [s.ink, s.paper],
    [s.ink, s.surface],
    [s.accent, s.onAccent],
  ]) {
    if (contrast(a, b) < 4.5) throw Error('Insufficient text contrast ' + a + ' ' + b);
  }
  if (
    s.composition === 'panorama' &&
    (contrast(s.accent, s.paper) < 4.5 || contrast(s.accent, s.surface) < 4.5)
  )
    throw Error('Insufficient label contrast');
  return p;
}
function directory(id) {
  return path.join(process.cwd(), 'brands', slug.parse(id));
}
function read(id, file) {
  if (file !== path.basename(file)) throw Error('Invalid asset name');
  const root = directory(id),
    target = path.join(root, file);
  if (fs.realpathSync(target) !== target) throw Error('Use regular files under brands/');
  return fs.readFileSync(target);
}
function loadProfile(id) {
  return validate(JSON.parse(read(id, 'profile.json').toString()));
}
function route(p) {
  return p.kind === 'home' ? '/' : '/' + p.slug + '/';
}
function loadPages(id, p) {
  const pages = content.parse(JSON.parse(read(id, 'content.json').toString()));
  const kinds = pages.map((v) => v.kind);
  for (const kind of ['home', 'contact', 'listing', 'privacy'])
    if (kinds.filter((k) => k === kind).length !== 1) throw Error('Require exactly one ' + kind);
  if (new Set(pages.map((v) => v.slug)).size !== pages.length) throw Error('Duplicate slug');
  for (const page of pages) {
    if (page.art && !page.alt) throw Error('Missing alt for ' + page.art);
    page.sections = page.sections?.filter((s) => p.modules.includes(s.type) && s.items.length);
    const links = page.sections?.flatMap((s) => s.items.map((i) => i.link?.href)) || [];
    for (const url of [p.cta.href, p.privacy, ...links])
      if (url?.startsWith('/') && !pages.some((v) => route(v) === url))
        throw Error('Missing page ' + url);
  }
  const first = {
    booking: 'offers',
    consultation: 'process',
    purchase: 'pricing',
    subscribe: 'newsletter',
    enquiry: 'offers',
  }[p.cta.action];
  const home = pages.find((v) => v.kind === 'home');
  home.sections?.sort((a, b) => Number(b.type === first) - Number(a.type === first));
  const lead =
    p.cta.action === 'subscribe'
      ? 'listing'
      : p.cta.action === 'consultation'
        ? 'offer'
        : p.cta.action === 'booking'
          ? 'offer'
          : null;
  if (lead)
    pages.sort(
      (a, b) =>
        Number(b.kind === 'home') - Number(a.kind === 'home') ||
        Number(b.kind === lead) - Number(a.kind === lead),
    );
  return pages;
}
function checkAssets(id, p, pages = []) {
  const files = [...Object.values(p.assets), ...pages.map((v) => v.art).filter(Boolean)];
  for (const file of new Set(files)) read(id, image.parse(file));
  return [...new Set(files)];
}
function validateLaunch(id, p, env) {
  if (!['production', 'staging'].includes(env.SITE_ENV) || env.BRAND_PREVIEW)
    throw Error('Build requires staging or production CMS settings');
  if (!/^[A-Za-z0-9_-]{32,}$/.test(env.READINESS_SECRET || ''))
    throw Error('Private readiness secret required');
  if (
    !env.WPGRAPHQL_GATEWAY_TOKEN?.trim() ||
    !/^\/(?!\/)[^?#\\\s]*$/.test(env.WORDPRESS_SEO_PROBE_URI || '')
  )
    throw Error('Missing gateway or readiness path');
  const pub = new URL(env.SITE_URL),
    deploy = new URL(env.DEPLOYMENT_URL),
    cms = new URL(env.WORDPRESS_GRAPHQL_URL);
  for (const u of [pub, deploy, cms])
    if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash)
      throw Error('Use clean HTTPS origins');
  if (
    pub.pathname !== '/' ||
    deploy.pathname !== '/' ||
    !/^\/graphql\/?$/.test(cms.pathname) ||
    [pub.origin, deploy.origin].includes(cms.origin) ||
    (env.SITE_ENV === 'production') !== (pub.origin === deploy.origin)
  )
    throw Error('Invalid release origins');
  if (
    /(^|\.)example\.(com|org|net)$|\.example$|localhost$/.test(pub.hostname) ||
    /\.example\b/i.test(JSON.stringify(p))
  )
    throw Error('Replace placeholders');
  checkIdentity(id, p);
}
function checkIdentity(id, p) {
  if (
    p.sample ||
    Object.values(p.approvals).some((v) => v !== 'approved') ||
    !p.privacy ||
    !Object.keys(p.publicContact).length
  )
    throw Error('Sample, missing public contact or privacy, or pending approvals');
  const files = checkAssets(id, p);
  const refs = require('../../config/example-identities.json');
  const hashes = files.map((file) =>
    require('node:crypto').createHash('sha256').update(read(id, file)).digest('hex'),
  );
  if (
    refs.some(
      (ref) =>
        JSON.stringify(p).toLowerCase().includes(ref.name.toLowerCase()) ||
        hashes.some((h) => ref.art.includes(h)),
    )
  )
    throw Error('Replace demo identity and artwork');
}
module.exports = {
  checkIdentity,
  profile,
  content,
  validate,
  contrast,
  directory,
  loadProfile,
  loadPages,
  checkAssets,
  read,
  route,
  validateLaunch,
};
