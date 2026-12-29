// Core block serialization, shared by the offline preview and the one-time seed.
const { route } = require('./profile.cjs');
const escape = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
function block(name, html, attrs) {
  const data = attrs
    ? ' ' + JSON.stringify(attrs).replaceAll('--', '\\u002d\\u002d').replaceAll('&', '\\u0026')
    : '';
  return '<!-- wp:' + name + data + ' -->\n' + html + '\n<!-- /wp:' + name + ' -->\n';
}
const group = (cls, children) =>
  block('group', '<div class="wp-block-group ' + cls + '">' + children + '</div>', { className: cls });
const heading = (text, n) =>
  block(
    'heading',
    '<h' + n + ' class="wp-block-heading">' + escape(text) + '</h' + n + '>',
    n === 2 ? undefined : { level: n },
  );
const para = (text, cls) =>
  block(
    'paragraph',
    '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + escape(text) + '</p>',
    cls ? { className: cls } : undefined,
  );
const action = ({ label, href }) =>
  block(
    'buttons',
    '<div class="wp-block-buttons">' +
      block(
        'button',
        '<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="' +
          escape(href) +
          '">' +
          escape(label) +
          '</a></div>',
      ) +
      '</div>',
  );
function blocks(page, p, pages) {
  const home = page.kind === 'home';
  const intro =
    (page.eyebrow ? para(page.eyebrow, 'rs-label') : '') +
    heading(page.title, 1) +
    para(page.intro, 'rs-lede');
  const art = page.art
    ? block(
        'image',
        '<figure class="wp-block-image"><img src="/brand-assets/' +
          page.art +
          '" alt="' +
          escape(page.alt) +
          '"/></figure>',
      )
    : '';
  const offer = pages.find((v) => v.kind === 'offer');
  let html = group(
    (home ? 'rs-hero' : 'rs-intro') + (p.sample ? ' rs-sample' : ''),
    group(
      'rs-copy',
      intro +
        (home
          ? group(
              'rs-actions',
              action(p.cta) +
                (offer ? action({ label: offer.nav || offer.title, href: route(offer) }) : ''),
            )
          : ''),
    ) + art,
  );
  if (page.body.length) html += group('rs-body', page.body.map((t) => para(t)).join(''));
  for (const s of page.sections || []) {
    html += group(
      'rs-section rs-' + s.type,
      heading(s.title, 2) +
        group(
          'rs-grid',
          s.items
            .map((i) =>
              group('rs-card', heading(i.title, 3) + para(i.body) + (i.link ? action(i.link) : '')),
            )
            .join(''),
        ),
    );
  }
  if (page.kind === 'contact' && !p.sample) {
    const { email, phone } = p.publicContact;
    if (email || phone)
      html += group(
        'rs-end',
        action(
          email
            ? { label: email, href: 'mailto:' + email }
            : { label: phone, href: 'tel:' + phone.replaceAll(' ', '') },
        ),
      );
  }
  if (!['contact', 'privacy', 'listing'].includes(page.kind)) html += group('rs-end', action(p.cta));
  return html;
}
module.exports = { blocks };
