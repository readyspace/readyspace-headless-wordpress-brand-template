import { notFound } from 'next/navigation';
import { brand, drafts, local } from '@/lib/brand';
import { route } from '@/lib/profile.cjs';
import Practice from '@/components/Practice';
export const metadata = { title: 'Design review', robots: { index: false, follow: false } };
export default function Review() {
  if (!local) notFound();
  const p = brand();
  return (
    <article className="reading">
      <h1>Design review</h1>
      <p>
        {p.name} · {p.voice}
      </p>
      <h2>Colour and type</h2>
      {Object.entries(p.style)
        .filter(([, v]) => String(v).startsWith('#'))
        .map(([k, v]) => (
          <p key={k}>
            <span className="swatch" style={{ background: String(v) }} />
            {k} {v}
          </p>
        ))}
      <h2>Page sequence</h2>
      <ol>
        {drafts().map((v) => (
          <li key={v.slug}>
            <a href={route(v)}>{v.title}</a> · {v.kind}
          </li>
        ))}
      </ol>
      <h2>Controls</h2>
      <a className="button" href={p.cta.href}>
        {p.cta.label}
      </a>{' '}
      <button disabled>Unavailable</button>
      <Practice booking={p.cta.action === 'booking'} />
    </article>
  );
}
