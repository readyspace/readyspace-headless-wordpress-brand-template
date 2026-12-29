import { seed } from './seed.mjs';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
const data = seed(process.argv[2]);
const file = 'tmp/' + data.id + '-seed.json',
  body = JSON.stringify(data);
mkdirSync('tmp', { recursive: true });
console.table(data.items.map(({ slug, title, art, kind }) => ({ slug, kind, title, art })));
if (existsSync(file)) {
  if (readFileSync(file, 'utf8') !== body)
    throw Error(
      'Seed differs. Review the proposed list, then move the previous export aside and repeat.',
    );
  console.log('Unchanged', file);
} else {
  writeFileSync(file, body, { flag: 'wx', mode: 0o600 });
  console.log('Created', file);
}
