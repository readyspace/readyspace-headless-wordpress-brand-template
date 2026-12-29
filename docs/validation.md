# Local verification · 29 December 2026

Tested with Node 22.23.1 and PHP 8.3.33 on macOS. The clean run used a fresh export of the Git index and a locked npm install. The reference repository remained unchanged.

| Check | Result |
| --- | --- |
| Install and audit | npm ci completed. npm audit reported zero vulnerabilities |
| Profile validation and export | Both profiles passed. A repeat Wheelhouse export reported unchanged |
| TypeScript and regression tests | Passed, 47 of 47. Includes invalid colours, contrast, missing and foreign assets, empty modules, sample identity, incomplete approvals, signing, privacy, staging and rollback |
| Release modes | Staging and production optimized builds and local HTTP smoke suites passed with a temporary non-deployable profile and loopback GraphQL fixture. Both production attempts using demo profiles were rejected |
| HTTP coverage | Matched SEO identity and rejection on mismatch, protected readiness, commit, local and CMS canonicals, noindex archives, social tags, JSON-LD, media, sitemap, unavailable review and demo assets, 404 and disabled signup |
| Browser | Headless Chrome ran Wheelhouse → Foldline → Wheelhouse. Seven routes per profile, review page, missing route, profile metadata, artwork, footer contact, CTA links, keyboard skip, menu, practice interaction and no outside requests passed |
| Accessibility | No violations returned by the configured axe A/AA rules on the tested routes and mobile home pages. Checked home overflow at 320, 390, 768 and 1440 pixels, plus a longer name with 200% root text at 320. Review [screenshots](screens/) alongside manual checks |
| Disposable WordPress | Both Playground runs exited successfully. PHP checks linted. A separate deliberate failure returned exit 1. WordPress 6.8.3, PHP 8.3, WPGraphQL 2.23.1, Rank Math 1.0.280 and the directory bridge 0.4.0. Tested the shared operations, public status, preview, private, password, draft and trash, menu, seed dry run and repeat import after a synthetic headline and image URL edit |
| Release tooling | Bootstrap and both shell scripts passed syntax checks. Rollback exercised with simulated host tools. After adding an anonymous liveness check independent of the readiness 403, the complete 47-test suite passed again |

The checks use synthetic data. They do not certify full WCAG conformance, interactive editing in wp-admin, an actual replacement image download, hosted access controls, real cPanel routing, live integrations, delivery or search indexing. No real messages were sent. The WordPress tests use the importer directly inside Playground. The standalone WP-CLI invocation remains a site setup step.

The reference commit, commands and links are in [README](../README.md). The local feature branch has no published remote or hosted Actions run. Remote creation, marking a GitHub repository as a template, owner sign-off, staging acceptance and live deployment remain separate decisions.
