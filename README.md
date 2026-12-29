# ReadySpace · Brand websites with headless WordPress

Start with a business idea or an established identity. Preview a site locally, agree on its design and content, then give editors control through WordPress. No previous site, hosting, CMS, environment file or API key is needed for the local preview.

## First preview

Use Node 22 with npm. The project supports Node 22 through 24. From a clean checkout run

```sh
npm ci
npm run preview -- wheelhouse
```

Open [the home page](http://127.0.0.1:3000/) and [the component review](http://127.0.0.1:3000/brand-review/). Stop with Ctrl+C. Run `npm run preview -- foldline` to switch. Set `PORT=3100` before the command to use another port. The preview binds to loopback, reads exactly one directory and never overwrites content. Restart after editing JSON. Practice forms validate locally and send nothing.

| Fictional example | Journey | Screenshots |
| --- | --- | --- |
| [Wheelhouse](brands/wheelhouse/profile.json) · new mobile bicycle workshop | Select a repair and rehearse a visit request | [Desktop](docs/screens/wheelhouse-desktop.png) · [Phone](docs/screens/wheelhouse-mobile.png) |
| [Foldline](brands/foldline/profile.json) · established manufacturing consultancy | Review the method, then describe a delayed handover | [Desktop](docs/screens/foldline-desktop.png) · [Phone](docs/screens/foldline-mobile.png) |

## Create one site

1. Copy the [blank brief](docs/brand-identity-brief.md) to a private file. Use the [new-site prompt](docs/new-site-handoff.md) and [worked brand decisions](docs/design.md). Keep existing sites untouched. Only a replacement needs [migration discovery and cutover](docs/migration.md).
2. In a private site repository create a fresh `brands/<id>/` directory. Use lowercase letters, digits and hyphens, starting with a letter. Model `profile.json` and `content.json` on one example. Supply [permitted artwork](docs/assets.md) and replace all demo material. Keep the sample flag true during exploration. Record approval evidence privately.
3. Run `npm run validate -- <id>`, `npm run plan -- <id>` and `npm run preview -- <id>`. Review the plan and devices with the owner. Compare changes with Git. The [profile schema](config/profile.schema.json) and [page schema](config/content.schema.json) are generated from [the runtime validator](src/lib/profile.cjs). Use `npm run schema` after changing it.
4. Once the content is ready, follow [editor setup](docs/editor.md) and [WordPress and SEO](docs/wordpress.md). The seed creates native blocks once. Subsequent edits live in WordPress. Set `sample` to false only for original site material before creating its own seed. Never promote the sample databases.
5. Follow [launch checks](docs/launch.md), [integration controls](docs/integrations.md) and [cPanel deployment and recovery](docs/deployment.md). Use feature → staging → reviewed main. Creating a repository, publishing, merging, changing DNS, integrations and deployment each need appropriate authorization.

## Verification

Run in a clean, disposable checkout with no live settings. The two fixture build commands each run Next's optimized build and the HTTP suite against a local WPGraphQL stub. Their temporary identities are deleted afterward. They are unsuitable for deployment.

```sh
npm run check
npm audit --audit-level=high
npm run verify:build -- staging
npm run verify:build -- production
npm run browser
```

The browser test needs Chrome or `CHROME_PATH`. Screenshots go to `tmp/screens/`. Run [the separate Playground integration checks](docs/editor.md#disposable-integration-tests) for real WordPress and plugin coverage. See [validation evidence](docs/validation.md) for limits. For an approved site build, configure private server variables, including `BRAND_ID`, then run `npm run build`. Drafts, missing approvals, sample marks and incomplete origins block the build. The local review route returns 404 in release builds.

## Provenance

Derived from [readyspace/readyspace-headless-wordpress-template at 8a18b64](https://github.com/readyspace/readyspace-headless-wordpress-template/tree/8a18b64cc62026e8a97b90616d1dd5722af8dd26), default branch `main`, commit `8a18b64cc62026e8a97b90616d1dd5722af8dd26`. Retains the [ReadySpace MIT license](LICENSE), App Router, WPGraphQL operations, privacy and SEO checks, preview signing, optional integrations, CI and release tooling. This version adds a brand-first workflow, native block seeding, protected readiness, a design system and two local examples. Historical audit records and compulsory migration intake are omitted. Install and license the CMS plugins separately.
