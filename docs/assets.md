# Asset preparation

Keep contracts, owner contact information, licenses with personal details and untouched originals outside the public repository. Record creator, source, licence or permission, allowed channels, attribution, expiry, crops and owner approval for each file. Only distribute public derivatives covered by those rights. Review data embedded in images. Do not fetch unapproved public references.

Each brand directory owns its own files. Reference exact filenames with letters, digits, underscores or hyphens and a lowercase .png, .jpg or .webp extension. Run `npm run validate -- ID` to check formats and missing files. The asset handler serves only the selected profile's allowed files, plus its page artwork in a development preview. CMS editorial images use WordPress media URLs.

| Role | Preparation |
| --- | --- |
| logo and inverse | Optional square symbol on light and dark fields respectively. The text wordmark remains available. Preserve clear space, with inset transparent padding if required |
| icon and touch | Square PNG, 64px and 180px in the demos. Test the browser tab and home screen |
| social | 1200 × 630 PNG with safe central crop. Editorial Rank Math images take priority |
| art and alt | Hero uses a 76 to 60 centre crop. Supply a high resolution approved image and a concise description. Use an empty alt only for decorative marks, which the layout provides |
| type | DM Sans body, Fraunces or Space Grotesk headings, system fallback. Check glyph coverage for each language and license web embedding separately for any additions |

The demo symbols, drawings and derivatives are original MIT examples. `node scripts/illustrate.mjs` fills missing demo artwork and preserves existing files. The bundled Fontsource packages each include an OFL license in their installed directory. Retain these notices when redistributing fonts. Check text and focus contrast again on every actual crop and theme. Avoid text baked into the artwork.
