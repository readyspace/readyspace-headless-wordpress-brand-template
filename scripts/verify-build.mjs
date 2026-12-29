// Exercise the real release gate in an isolated build with no demo profiles selected.
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
if (
  ['.env', '.env.production', '.env.local', '.env.production.local', '.release-commit'].some((f) =>
    existsSync(f),
  )
)
  throw Error('Run fixture builds in a clean checkout without site settings.');
const mode = process.argv[2] || process.env.SITE_ENV;
if (!['staging', 'production'].includes(mode)) throw Error('Choose staging or production');
const id = 'check-' + randomUUID();
mkdirSync('brands/' + id);
const env = {
  ...process.env,
  BRAND_ID: id,
  READINESS_SECRET: randomUUID(),
  SITE_ENV: mode,
  SMOKE_ENV: mode,
  SITE_URL: 'https://frontend.invalid',
  DEPLOYMENT_URL: mode === 'production' ? 'https://frontend.invalid' : 'https://review.invalid',
  WORDPRESS_GRAPHQL_URL: 'https://cms.invalid/graphql',
  WPGRAPHQL_GATEWAY_TOKEN: 'fixture-local-only',
  WORDPRESS_SEO_PROBE_URI: '/',
  NEXT_TELEMETRY_DISABLED: '1',
};
try {
  const profile = {
    sample: false,
    path: 'new',
    name: 'Contract check',
    positioning: 'Rendering fixture',
    audience: 'Testers',
    market: 'CI',
    differentiators: ['Isolated'],
    voice: 'Plain',
    offers: ['Review'],
    locales: ['en'],
    publicContact: { email: 'check@frontend.invalid' },
    cta: { action: 'enquiry', label: 'Contact', href: '/contact/' },
    style: {
      composition: 'split',
      heading: 'system',
      paper: '#ffffff',
      surface: '#dddddd',
      ink: '#131313',
      accent: '#000000',
      onAccent: '#ffffff',
      round: 0,
    },
    assets: { icon: 'test.png', touch: 'test.png', social: 'test.png' },
    rights: 'Generated test pixel',
    approvals: {
      identity: 'approved',
      copy: 'approved',
      assets: 'approved',
      privacy: 'approved',
      destination: 'approved',
    },
    modules: [],
    privacy: '/privacy/',
  };
  writeFileSync('brands/' + id + '/profile.json', JSON.stringify(profile));
  await sharp({ create: { width: 16, height: 16, channels: 3, background: '#444' } })
    .png()
    .toFile('brands/' + id + '/test.png');
  for (const cmd of ['build', 'smoke']) execFileSync('npm', ['run', cmd], { env, stdio: 'inherit' });
} finally {
  rmSync('brands/' + id, { recursive: true, force: true });
}
