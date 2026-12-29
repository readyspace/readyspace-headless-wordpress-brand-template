# Editor guide

## Ownership

| Field | Authority | What happens on conflict |
| --- | --- | --- |
| Symbol, type, colours, site name, primary language, global CTA, public footer contacts and privacy link | Versioned brand profile | The profile controls the shell. Change it in a reviewed PR. Additional locales are planning inputs until routing and translation are implemented |
| Page heading, introductory copy, buttons inside the page, section order, images and alternative text | WordPress block editor | After import, the saved blocks win. Adjust the page button when a global destination changes |
| Menu labels, links and nesting | WordPress classic menu at PRIMARY | The preview uses draft nav fields only. Unassigned locations need configuration |
| Articles, featured media, categories, tags and author | WordPress | Put editorial content in the post. Ordinary posts without a designed introduction use the WordPress title and featured image |
| SEO | Rank Math via the ReadySpace directory bridge over WPGraphQL | Editorial values win. The social image falls back to the profile. Missing or mismatched metadata prevents indexing. Staging and previews are always noindex |
| Layout, accessibility, card behaviour, allowed HTML and integration state | Code and private server settings | Unsafe tags, event handlers and inline styling are stripped. Unsupported markup may retain safe text. Rebuild unsupported interactive blocks explicitly |

## First import

Use an empty, isolated, disposable WordPress installation with mail, jobs and external automations isolated. Configure a local environment type, post-name permalinks and a theme registering a classic menu location named `primary`. Install the [CMS stack](wordpress.md). Keep the default latest-posts setting for this first import. Back up the database, media and theme settings and verify restore. Use a local administrator only for this setup.

From the template root, with WP-CLI installed and WP_ROOT set to your local WordPress directory, run

```sh
npm run seed -- wheelhouse
wp --path="$WP_ROOT" --user=1 eval-file "$PWD/wordpress/seed.php" "$PWD/tmp/wheelhouse-seed.json"
```

Review the page and image list and dry-run output. The importer refuses conflicting slugs, an existing front page or occupied menu. The export refuses to overwrite a changed file. Move it aside after review to regenerate. For this disposable example only, apply with

```sh
wp --path="$WP_ROOT" --user=1 eval-file "$PWD/wordpress/seed.php" "$PWD/tmp/wheelhouse-seed.json" apply-disposable
```

The importer publishes **inside the disposable instance**. It imports images into Media, adds pages and posts, sets the static home and posts index, assigns the menu and records created IDs under `rs_brand_seed`. The same brand then returns that record without writing. It preserves edited, renamed and deleted items. A different brand or interrupted import requires a separate fresh instance or a restore of the private pre-import snapshot. Do not remove the marker and run again over editors’ changes. Remove default installation content separately after reviewing it. For a real site import only approved original content into a fresh isolated project, then use a reviewed CMS promotion plan. Sample blocks carry a marker rejected by public page resolution.

## Change a headline and image

1. Open Pages, choose the front page and use List View. Expand the first Group, then its copy Group. Select Heading level 1. Change the visible heading. The page title and Rank Math title are independent.
2. Select the Image inside the first Group, choose Replace, then Media Library. Select an approved crop and describe it in the alternative text. Keep the group classes.
3. Save and preview with the configured signed editor flow. For a disposable local exercise update the published page and compare the anonymous `ReadySpaceUri` result for `/` before and after. Check the heading, image URL and alt text in content. Confirm the same changes in the protected site with real editorial material. Undo with a WordPress revision and restore the earlier Media selection if necessary.

## Section recipes

Use Core Group, Heading, Paragraph, Image, Buttons and Button. The public GraphQL operation reads rendered `content`. A designed home starts with Group `rs-hero`, inner Group `rs-copy`, optional Paragraph `rs-label`, one H1, Paragraph `rs-lede` and Group `rs-actions` containing Buttons. The image is a sibling of the copy group. Inner pages use `rs-intro` and `rs-body`. A closing button goes inside `rs-end`.

Duplicate a section Group with classes `rs-section rs-offers`, an H2 and a nested `rs-grid` Group. Each `rs-card` inside it has an H3, Paragraph and optional linked Button. Use the matching suffix below. Delete empty cards and links. Reorder complete sections in List View. The profile module list filters the starting draft only.

| Class | Example card content |
| --- | --- |
| rs-offers | A flat tyre · describe the inspection and link to Services |
| rs-process | Trace · map the order from acceptance to the factory floor |
| rs-team | Approved role · remit and public biography |
| rs-locations | Service area · coverage and contact link |
| rs-cases | Approved project · problem, method and sourced result |
| rs-pricing | Offer name · current approved fee, scope and terms link |
| rs-events | Session title · date, timezone and dedicated registration |
| rs-faq | Do I need a bike stand? · We bring the stand and tools |
| rs-bookings | Visit type · preparation and approved booking destination |
| rs-newsletter | Publication name · frequency and a separate opt-in destination |

These groups present content. They do not register attendees, reserve slots or confirm subscriptions. Test each destination separately. A posts index uses WordPress query results and may ignore the assigned page body. Taxonomy and paginated archives are noindex by default.

## Disposable integration tests

Run from the project root with Node 22 and PHP 8.3. Downloads are pinned for reproducibility. No hosted credentials are used.

```sh
set -e
mkdir -p tmp
for id in wheelhouse foldline; do
  node scripts/directory-blueprint.mjs "$id" > "tmp/$id.json"
  node scripts/lint-blueprint.mjs "tmp/$id.json"
  npx --yes @wp-playground/cli@3.1.51 run-blueprint --blueprint="tmp/$id.json" --site-url=https://cms.example.com --wp=6.8.3 --php=8.3
done
```

Each run starts fresh. It uses the frontend query documents, performs an import and a second apply, and simulates a heading and image URL edit with WordPress functions. The replacement URL is synthetic. Check actual image delivery, browser editing and permissions on a protected site.
