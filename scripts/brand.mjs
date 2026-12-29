import spec from '../src/lib/profile.cjs';
import { spawn } from 'node:child_process';
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { z } from 'zod';
const [, , command, id] = process.argv;
if (command === 'schema') {
  for (const key of ['profile', 'content'])
    writeFileSync(
      'config/' + key + '.schema.json',
      JSON.stringify(z.toJSONSchema(spec[key]), null, 2) + '\n',
    );
  process.exit();
}
const p = spec.loadProfile(id);
const pages = spec.loadPages(id, p);
const files = spec.checkAssets(id, p, pages);
for (const file of files) {
  const meta = await sharp(spec.read(id, file)).metadata();
  if (meta.format !== (file.split('.').pop() === 'jpg' ? 'jpeg' : file.split('.').pop()))
    throw Error('Wrong file type ' + file);
}
console.log(
  p.name,
  p.cta.label,
  '→',
  p.cta.href,
  '\n',
  pages.map(spec.route).join(' '),
  '\n',
  files.join(', '),
  '\n',
  pages.flatMap((v) => v.sections?.map((s) => s.type) || []).join(', '),
);
if (command === 'plan') {
  const needs = {
    home: 'Recognise the offer and audience',
    offer: 'Understand scope and fit',
    contact: 'Take action',
    article: 'Answer a specific question',
    listing: 'Choose an article',
    privacy: 'Understand data use',
    page: 'Assess fit and credibility',
  };
  console.log(
    '\n# ' + p.name + ' · ' + p.market + '\n\n' + p.audience + '\n\n' + p.positioning + '\n\n' + p.voice,
  );
  console.log(
    '\nNavigation · ' +
      pages
        .filter((v) => v.nav)
        .map((v) => v.nav)
        .join(' → '),
  );
  for (const page of pages) {
    console.log(
      '\n## ' + spec.route(page) + ' · ' + page.title + '\n\n' + needs[page.kind] + ' — ' + page.intro,
    );
    console.log(
      '\nEvidence to review · ' +
        (page.sections?.map((s) => s.title).join(', ') || page.body[0] || 'Owner input needed'),
    );
    const destination =
      page.kind === 'listing'
        ? pages
            .filter((v) => v.kind === 'article')
            .map(spec.route)
            .join(', ')
        : page.kind === 'contact'
          ? Object.values(p.publicContact).join(' / ')
          : page.kind === 'privacy'
            ? '/'
            : p.cta.href;
    console.log('\nDestination · ' + destination);
  }
  console.log('\nDesign tokens', p.style, '\nApprovals', p.approvals);
}
if (command === 'preview') {
  const env = {
    ...process.env,
    BRAND_ID: id,
    BRAND_PREVIEW: '1',
    SITE_ENV: 'staging',
    SITE_URL: 'http://127.0.0.1:' + (process.env.PORT || 3000),
    DEPLOYMENT_URL: '',
    WORDPRESS_GRAPHQL_URL: '',
    CRM_SIGNUP_ENABLED: 'false',
  };
  for (const name of [
    'NEXT_PUBLIC_GA4_ID',
    'NEXT_PUBLIC_GTM_ID',
    'NEXT_PUBLIC_MAPS_EMBED_URL',
    'NEXT_PUBLIC_GOOGLE_REVIEW_URL',
    'GOOGLE_SITE_VERIFICATION',
    'BING_SITE_VERIFICATION',
  ])
    env[name] = '';
  const child = spawn(
    process.execPath,
    [
      'node_modules/next/dist/bin/next',
      'dev',
      '--webpack',
      '--hostname',
      '127.0.0.1',
      '--port',
      env.PORT || '3000',
    ],
    { env, stdio: 'inherit' },
  );
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
  child.on('exit', (code) => process.exit(code ?? 0));
}
