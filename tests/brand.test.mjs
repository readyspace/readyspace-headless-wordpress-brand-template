import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import spec from '../src/lib/profile.cjs';
import { seed } from '../scripts/seed.mjs';
import { blocks } from '../src/lib/blocks.cjs';
const load = () => spec.loadProfile('wheelhouse');
test('schemas reflect the runtime contract and reject internal keys', () => {
  for (const key of ['profile', 'content'])
    assert.deepEqual(
      z.toJSONSchema(spec[key]),
      JSON.parse(readFileSync('config/' + key + '.schema.json')),
    );
  assert.throws(() => spec.validate({ ...load(), notes: 'internal' }));
  assert.throws(() => spec.validate({ ...load(), cta: { ...load().cta, href: 'javascript:alert(0)' } }));
});
test('invalid colours and low contrast combinations fail', () => {
  for (const ink of ['blue', '#fff', '#FFF9EC', '#12FG00']) {
    const p = load();
    p.style.ink = ink;
    assert.throws(() => spec.validate(p));
  }
  assert.equal(spec.contrast('#ffffff', '#000000'), 21);
});
test('missing, foreign and traversing artwork fail', () => {
  const p = load();
  for (const file of ['absent.png', '../foldline/foldline-logo.png', 'foldline-icon.png']) {
    p.assets.icon = file;
    assert.throws(() => spec.checkAssets('wheelhouse', p));
  }
  assert.throws(() => spec.directory('../other'));
});
test('empty selection removes optional groups and their links', () => {
  const p = load();
  p.modules = [];
  const pages = spec.loadPages('wheelhouse', p);
  assert.equal(pages[0].sections.length, 0);
  assert.doesNotMatch(blocks(pages[0], p, pages), /rs-section|See tyre repairs/);
  p.cta.href = '/missing/';
  assert.throws(() => spec.loadPages('wheelhouse', p), /Missing page/);
});
test('both design paths create independent deterministic core block imports', () => {
  const a = seed('wheelhouse'),
    b = seed('foldline');
  assert.deepEqual(a, seed('wheelhouse'));
  for (const [d, other, action] of [
    [a, b, '/visit/'],
    [b, a, '/consultation/'],
  ]) {
    const html = d.items[0].html;
    assert.match(html, /wp:heading/);
    assert.match(html, /wp:image/);
    assert(html.includes(action));
    assert(html.includes('rs-sample'));
    assert(!JSON.stringify(d).toLowerCase().includes(other.id));
  }
  assert(a.items[0].html.indexOf('rs-offers') < a.items[0].html.indexOf('rs-process'));
  assert(b.items[0].html.indexOf('rs-offers') > b.items[0].html.indexOf('rs-process'));
});
test('no sample, copied assets, missing approval or incomplete environment can launch', () => {
  const p = load();
  assert.throws(() => spec.checkIdentity('wheelhouse', p), /Sample/);
  p.sample = false;
  p.name = 'Different';
  p.publicContact.email = 'test@host.invalid';
  assert.throws(() => spec.checkIdentity('wheelhouse', p), /pending/);
  for (const key in p.approvals) p.approvals[key] = 'approved';
  assert.throws(() => spec.checkIdentity('wheelhouse', p), /artwork/);
  assert.throws(() => spec.validateLaunch('wheelhouse', p, { SITE_ENV: 'production' }), /secret/);
  delete p.privacy;
  assert.throws(() => spec.checkIdentity('wheelhouse', p), /privacy/);
});
test('core block text is escaped and optional module examples use only presentation blocks', () => {
  const p = load(),
    pages = spec.loadPages('wheelhouse', p);
  const home = pages[0];
  home.title = '<script>invalid()</script>';
  for (const type of [
    'team',
    'locations',
    'cases',
    'pricing',
    'events',
    'faq',
    'bookings',
    'newsletter',
  ]) {
    home.sections = [{ type, title: 'Example', items: [{ title: 'One', body: 'Example paragraph' }] }];
    const html = blocks(home, p, pages);
    assert(html.includes('rs-' + type));
    assert.doesNotMatch(html, /<script>|<form/);
  }
});
