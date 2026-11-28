# tipjar brand

The tipjar logo and brand kit, made with the [brand-kit](https://github.com/mtblck/brand-kit) plugin (1.8.0). Not covered by the code's MIT licence: see [LICENSE](LICENSE) and [TRADEMARKS.md](TRADEMARKS.md).

- `mark.svg`, `logo-horizontal.svg`, `logo-stacked.svg`, `wordmark.svg`: the logos, each with `-dark` (for dark grounds) and `-black` (one colour) versions. `favicon.svg` is the small-size icon on its green tile.
- `draw.mjs` draws them all, `portfolio/draw.mjs` draws the case-study and Ko-fi covers, and `brand.json` describes the brand for the export.
- `rounds/` keeps the sketch rounds the logo was chosen from.

The full kit (PNGs, PDFs, icons and webmanifest, brand guidelines, website palette, social images, templates, portfolio art and a zip of all of it) is built into `dist/`, which isn't committed:

```sh
git clone https://github.com/mtblck/brand-kit
export BRAND_KIT="$PWD/brand-kit/skills/logo"
cd brand && node draw.mjs && node portfolio/draw.mjs && node "$BRAND_KIT/scripts/export.mjs" brand.json
```

The logo hasn't been checked for trademark conflicts, and the licence files are a sensible default, not legal advice.
