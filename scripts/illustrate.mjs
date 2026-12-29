// Original, programmatically drawn example artwork. Only writes missing assets.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
const green = '#103F34',
  red = '#EB5433',
  yellow = '#FFB344',
  cream = '#FFF9EC',
  mint = '#A3F1DA';
const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const svg = (w, h, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  );
const path = (d, fill = 'none', stroke = 'none', width = 0) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const circle = (x, y, r, c, s = 'none', w = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const wheel = (x) =>
  circle(x, 402, 117, cream, green, 16) +
  circle(x, 402, 104, 'none', green, 3) +
  series(
    16,
    (i) =>
      `<path d="M${x} 402v104" stroke="${green}" stroke-width="2" transform="rotate(${i * 22.5 + 8} ${x} 402)"/>`,
  ) +
  circle(x, 402, 13, green);
const bike = `<defs><clipPath id="frame"><rect x="33" y="25" width="694" height="552" rx="270"/></clipPath></defs>
<g clip-path="url(#frame)">
<rect width="760" height="600" fill="#A9DDD5"/>${circle(505, 180, 114, yellow)}
${path('M0 227Q172 122 397 279T800 195V610H0Z', '#7FAF83')}
${path('M0 266Q85 232 214 303T465 306T800 278V610H0Z', '#36785D')}
${path('M0 315H760V610H0Z', '#71B5A8')}
${series(9, (i) => path('M' + (i * 91 - 12) + ' ' + (338 + (i % 3) * 24) + 'h48', 'none', cream, 4))}
${path('M0 405Q180 377 384 429T760 391V600H0Z', '#F5C96E')}
${path('M0 466Q235 428 385 469T760 446V600H0Z', '#FBE2AC')}
<ellipse cx="384" cy="527" rx="266" ry="13" fill="#D89D53"/>
${path('M95 179h192M135 156h96M528 118h131', 'none', cream, 15)}
${path('M332 100q17 -6 25 13q6 -18 24 -19 M283 78q12 -4 18 10q4 -12 16 -13', 'none', green, 4)}
</g>
${wheel(191) + wheel(564)}
${path('M64 378a130 130 0 0 1 245 -30M437 378a130 130 0 0 1 237 -46', 'none', red, 8)}
${path('M191 402L296 265L346 402Z M304 287H485L346 402 M472 246L514 353Q530 392 564 402', 'none', red, 16)}
${path('M296 267l-19 -56 M473 246l-12 -37h38q35 0 41 -31 M462 206l-29 -15', 'none', green, 10)}
${path('M241 199q-8 30 30 25l48 -8q18 -14 -13 -16Z', green)}
${path('M433 191l-26 -9 M540 179l9 -21', 'none', red, 15)}
${path('M191 389L346 372a30 30 0 1 1 0 60L191 415a13 13 0 0 1 0 -26', cream, green, 5)}
${circle(346, 402, 23, green) + circle(346, 402, 8, yellow)}
${path('M346 402l33 41h22 M379 443h-17', 'none', green, 8)}
${path('M517 254h110l-14 60h-82Z', yellow, green, 6)}
${series(5, (i) => path('M' + (536 + i * 18) + ' 263v42', 'none', '#A8692A', 3))}
${path('M560 250q-54 -27 -44 -57q36 2 44 57 M575 248q-22 -54 8 -84q23 43 -8 84 M585 248q12 -50 64 -45q-6 40 -64 45', green)}
${series(3, (i) => path('M' + (32 + 10 * i) + ' ' + (220 + i * 20) + 'h63', 'none', green, 5))}
${path('M669 101v51M644 127h50 M70 108v32 M54 124h32', 'none', green, 7)}`;
const fold = `<defs><linearGradient id="a" x2=".9" y2="1"><stop stop-color="#80DFFF"/><stop offset=".54" stop-color="#2465F9"/><stop offset="1" stop-color="#113392"/></linearGradient>
<linearGradient id="b" x2="1" y2=".25"><stop stop-color="#163BAF"/><stop offset="1" stop-color="#508FFF"/></linearGradient></defs>
<g opacity=".34">${series(40, (i) => path('M' + (i * 48 - 960) + ' 0l1100 610M' + (i * 48 - 240) + ' 0l-1100 610', 'none', '#4875B4', 1))}</g>
${series(
  3,
  (i) => `<g transform="translate(${i * 27 - 27} ${396 - i * 132})">
${path('M98 0L380 144L662 0v29L380 173L98 29Z', 'url(#b)', '#639BFF', 1)}
${path('M380 144L662 0v29L380 173Z', '#163282')}
${path('M98 0L380 -133L662 0L380 144Z', 'url(#a)', '#99D7FF', 2)}
${series(8, (j) => path('M' + (133 + 31 * j) + ' ' + (-16 - 14.6 * j) + 'l280 142', 'none', '#9EDEFF', 0.9))}
${path('M98 0L380 144L662 0', 'none', mint, 2)}
${path('M256 3L380 -57L504 3L380 66Z', '#0C2459', mint, 2)}
${path('M256 3L380 -57L504 3L475 18L380 -27L286 18Z', '#061738')}
${circle(183, 0, 6, mint) + circle(577, 0, 6, mint)}
</g>`,
)}
<g stroke="${mint}" stroke-width="1.5" stroke-dasharray="5 6"><path d="M125 132L71 396 M689 132L635 396 M407 276L353 540"/></g>
${[
  [71, 396],
  [125, 132],
  [689, 132],
  [635, 396],
  [353, 540],
  [407, 276],
]
  .map(([x, y]) => circle(x, y, 6, mint))
  .join('')}
${path('M38 84h23M49 73v23M687 497h24M699 485v24', 'none', mint, 2)}`;
for (const [id, hero, logo, bg, fg] of [
  [
    'wheelhouse',
    bike,
    (c) => circle(50, 50, 43, 'none', c, 8) + path('M12 36l17 34l21 -38l20 38l18 -34', 'none', c, 9),
    green,
    cream,
  ],
  [
    'foldline',
    fold,
    (c) =>
      path(
        'M5 29L51 6L96 29L51 52Z M5 50L19 43L51 60L82 43L96 50L51 74Z M5 71L19 64L51 82L82 64L96 71L51 95Z',
        c,
      ),
    '#08162D',
    mint,
  ],
]) {
  async function save(key, buf) {
    const file = 'brands/' + id + '/' + id + '-' + key;
    try {
      await writeFile(file, buf, { flag: 'wx' });
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      console.log('Preserved', file);
    }
  }
  await save(
    'hero.webp',
    await sharp(svg(760, 600, hero), { density: 180 })
      .webp({ quality: 95 })
      .toBuffer(),
  );
  await save(
    'social.png',
    await sharp(
      svg(
        1200,
        630,
        `<rect width="1200" height="630" fill="${bg}"/><g transform="translate(100 200) scale(2.2)">${logo(fg)}</g><g transform="translate(380 15)">${hero}</g>`,
      ),
    )
      .png()
      .toBuffer(),
  );
  for (const [key, size, c] of [
    ['logo', 240, bg],
    ['inverse', 240, fg],
    ['icon', 64, fg],
    ['touch', 180, fg],
  ]) {
    const body =
      size === 240
        ? logo(c)
        : `<rect width="100" height="100" fill="${bg}"/><g transform="translate(8 8) scale(.84)">${logo(c)}</g>`;
    await save(
      key + '.png',
      await sharp(svg(100, 100, body), { density: 216 })
        .resize(size)
        .png()
        .toBuffer(),
    );
  }
}
