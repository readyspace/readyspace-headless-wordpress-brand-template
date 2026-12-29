import { local, drafts, brand, asset } from '@/lib/brand';
import { route } from '@/lib/profile.cjs';
import { blocks } from '@/lib/blocks.cjs';
import Practice from '@/components/Practice';
import { cache } from 'react';
import { cookies, draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { resolveUri, postsPage, previewNode } from '@/lib/content';
import { siteConfig } from '@/lib/config';
import { archivePath, routePath, publicUrl } from '@/lib/paths';
import { verifyPreview } from '@/lib/security';
import { seoMetadata } from '@/lib/seo';
import { cleanHtml, plainText, serializeSchema } from '@/lib/html';
import type { Node } from '@/lib/types';
export const dynamic = 'force-dynamic';
const load = cache(async (path: string) => {
  const config = siteConfig();
  if (local) {
    const pages = drafts(),
      p = brand(),
      item = pages.find((v) => route(v).replace(/\/$/, '') === (path === '/' ? '' : path));
    if (!item) notFound();
    const node: Node = {
      __typename: item.kind === 'article' ? 'Post' : 'Page',
      title: item.title,
      content: blocks(item, p, pages),
    };
    const posts =
      item.kind === 'listing'
        ? {
            nodes: pages
              .filter((v) => v.kind === 'article')
              .map((v) => ({
                __typename: 'Post',
                title: v.title,
                uri: route(v),
                excerpt: v.intro,
                status: 'publish',
                isRestricted: false,
                hasPassword: false,
              })),
            pageInfo: { hasNextPage: false, endCursor: null },
          }
        : null;
    return { node, posts, preview: false, page: 1, base: path, seo: null };
  }
  if (!config.endpoint) notFound();
  const draft = (await draftMode()).isEnabled;
  if (draft) {
    const claims = verifyPreview(
      (await cookies()).get('readyspace_preview')?.value || '',
      process.env.PREVIEW_SECRET || '',
    );
    if (!claims || claims.path.replace(/\/$/, '') !== path.replace(/\/$/, '')) notFound();
    const node = await previewNode(claims.id);
    if (!node) notFound();
    return { node, seo: null, preview: true, page: 1, base: path, posts: null };
  }
  const { uri, page } = archivePath(path);
  // An actual page/post ending in /page/N wins over inferred archive pagination.
  if (page > 1) {
    const direct = await resolveUri(path);
    if (direct?.node && ['Page', 'Post'].includes(direct.node.__typename))
      return { ...direct, preview: false, page: 1, base: path, posts: null };
  }
  const result = await resolveUri(uri, page);
  if (!result) notFound();
  let posts = result.node?.posts || null;
  if (result.node?.__typename === 'ContentType') posts = await postsPage(page);
  if (!result.node && !posts) notFound();
  if (page > 1 && !posts) notFound();
  return { ...result, preview: false, page, base: uri, posts };
});
export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }) {
  const path = routePath((await params).slug);
  const data = await load(path);
  const p = brand();
  const meta = seoMetadata(data.seo, data.node || null, path, data.preview);
  if (local) {
    meta.title = data.node?.title + ' | ' + p.name;
    meta.description = p.positioning;
  }
  if (meta.openGraph && !data.seo?.openGraph?.some((tag) => tag.property === 'og:image'))
    meta.openGraph.images = [asset(p.assets.social)];
  if (meta.twitter && !data.seo?.twitter?.some((tag) => tag.name === 'twitter:image'))
    meta.twitter.images = [asset(p.assets.social)];
  return meta;
}
function PostList({ nodes }: { nodes: Node[] }) {
  const config = siteConfig();
  return (
    <ul className="post-list">
      {nodes
        .filter(
          (node) =>
            node.uri &&
            node.title &&
            node.isRestricted === false &&
            node.hasPassword === false &&
            node.status === 'publish',
        )
        .map((node) => (
          <li key={node.uri}>
            <a href={publicUrl(node.uri || '/', config.deploymentUrl, config.cmsOrigin)}>
              {plainText(node.title || 'Untitled')}
            </a>
            <div
              dangerouslySetInnerHTML={{
                __html: cleanHtml(node.excerpt || '', config.deploymentUrl, config.cmsOrigin),
              }}
            />
          </li>
        ))}
    </ul>
  );
}
export default async function WordPressPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const path = routePath((await params).slug),
    config = siteConfig(),
    data = await load(path);

  const { node, seo, preview, posts, page, base } = data;
  if (node && !['Post', 'Page', 'Category', 'Tag', 'User', 'ContentType'].includes(node.__typename))
    notFound();
  const html = cleanHtml(
    node?.content || node?.description || '',
    config.deploymentUrl,
    config.cmsOrigin,
  );
  const designed = /<div class="[^"]*\brs-(hero|intro)\b/.test(html) && html.includes('<h1');
  const listing = local && drafts().find((v) => v.kind === 'listing');
  const practice = local && drafts().some((v) => v.kind === 'contact' && route(v) === path + '/');
  const graphs = preview
    ? []
    : (seo?.jsonLd ?? []).map((json) => serializeSchema(json, config.siteUrl, config.cmsOrigin));
  return (
    <>
      {preview && (
        <aside className="preview">
          Editor preview · <a href="/api/exit-preview">Exit preview</a>
        </aside>
      )}
      {graphs.map(
        (schema, index) =>
          schema && (
            <script
              key={index}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: schema }}
            />
          ),
      )}
      <article className={designed ? 'designed' : 'reading'}>
        {!designed && (
          <h1>
            {plainText(
              node?.__typename === 'ContentType'
                ? config.name
                : node?.title || node?.name || config.name,
            )}
            {page > 1 ? ` — Page ${page}` : ''}
          </h1>
        )}
        {node?.__typename === 'Post' && !designed && (
          <p>
            {node.date && <time dateTime={node.date}>{node.date.slice(0, 10)}</time>}{' '}
            {node.author && (
              <>
                {' '}
                · <a href={node.author.node.uri}>{node.author.node.name}</a>
              </>
            )}
          </p>
        )}
        {!designed && node?.featuredImage && (
          <img
            className="featured"
            src={node.featuredImage.node.sourceUrl}
            alt={node.featuredImage.node.altText || ''}
          />
        )}
        <div className="wp-content" dangerouslySetInnerHTML={{ __html: html }} />
        {practice && <Practice booking={brand().cta.action === 'booking'} />}
        {listing && node?.__typename === 'Post' && (
          <p className="reading">
            <a href={route(listing)}>All articles</a>
          </p>
        )}
        {node?.categories && (
          <p>
            Categories:{' '}
            {node.categories.nodes.map((category) => (
              <a key={category.uri} href={category.uri}>
                {category.name}{' '}
              </a>
            ))}
          </p>
        )}
        {node?.tags && (
          <p>
            Tags:{' '}
            {node.tags.nodes.map((tag) => (
              <a key={tag.uri} href={tag.uri}>
                {tag.name}{' '}
              </a>
            ))}
          </p>
        )}
        {posts && (
          <>
            <PostList nodes={posts.nodes} />
            <nav aria-label="Archive pages">
              {page > 1 && (
                <a href={page === 2 ? base : `${base.replace(/\/$/, '')}/page/${page - 1}/`}>Previous</a>
              )}{' '}
              {posts.pageInfo.hasNextPage && (
                <a href={`${base.replace(/\/$/, '')}/page/${page + 1}/`}>Next</a>
              )}
            </nav>
          </>
        )}
      </article>
    </>
  );
}
