<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/mtblck/tipjar/main/brand/logo-horizontal-dark.svg">
    <img src="https://raw.githubusercontent.com/mtblck/tipjar/main/brand/logo-horizontal.svg" alt="tipjar" height="56">
  </picture>
</h1>

A small floating tip button for Ko-fi, Buy Me a Coffee, GitHub Sponsors or any link, or a "Star on GitHub" button with a live count.

[![npm version](https://img.shields.io/npm/v/tipjar)](https://www.npmjs.com/package/tipjar)
[![CI status](https://github.com/mtblck/tipjar/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mtblck/tipjar/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/npm/l/tipjar)](LICENSE)

[Live demo](https://mattblack.space/tools/tipjar/) · [API reference](https://mattblack.space/tools/tipjar/docs/) · [Recipes](docs/recipes.md) · [Changelog](CHANGELOG.md)

It sits in a corner of the page, folds to just its icon on a phone, and can tuck itself away when your footer, with its own support link, scrolls into view.

- **Zero dependencies, about 13 kB gzipped** with the stylesheet. A function that returns an HTML string, one CSS file, and an optional `mount()` for the browser.
- **Works under a strict CSP.** No inline scripts, and no inline styles unless you ask for them. Theme it with CSS custom properties.
- **Its own icons.** Ten of them, each drawn flat, pixel or outline, all in `currentColor`, and each with a part that moves on hover. Or bring your own SVG.
- **Accessible.** A real link with a name that includes its visible text, a 44px target, a visible focus ring, and no motion for people who ask for less.

![Three tipjar buttons on a light page: "Support" with a heart, "Buy me a coffee" with a pixel cup, and a compact star](docs/images/theme-light.png)

## Install

```sh
npm i tipjar
```

ESM only, with TypeScript types. The button is a plain link and styles, so it works in any browser; the [menu](#a-menu-of-ways-to-support) and the [support prompt](#ask-once-a-support-prompt) use the browser's popover, in every major browser since 2024 (Chrome and Edge 114, Firefox 125, Safari 17).

## Use it

In the browser:

```js
import { mount } from 'tipjar';
import 'tipjar/style.css';

mount({
  href: 'https://ko-fi.com/you',
  description: 'this project on Ko-fi', // read after "Support" by screen readers
  icon: 'coffee',
  iconStyle: 'pixel',
  hideWhenVisible: 'footer',
});
```

On the server, or in any template, `tipjar()` returns the markup:

```js
import { tipjar } from 'tipjar';

const html = tipjar({ href: 'https://github.com/sponsors/you', label: 'Sponsor', icon: 'heart' });
```

Copy `node_modules/tipjar/style.css` next to your other stylesheets if you don't use a bundler.

[docs/recipes.md](docs/recipes.md) has short recipes for React, Vue, Svelte, Astro, Next.js and plain HTML with no build step, and notes for sites with a strict CSP.

## Options

| Option | Default | |
| --- | --- | --- |
| `href` | (required) | http, https, mailto or a relative URL. Anything else throws, so the button can't run script. Not needed with `links`. |
| `links` | none | Ways to support, in a [menu](#a-menu-of-ways-to-support) the button opens: a list of `{ href, label, icon?, description?, count? }`. |
| `menuId` | `tipjar-menu-N` | With `links`, the list's id. Set it if more than one process renders buttons for the same page. |
| `label` | `"Support"` | The visible text. |
| `description` | none | Extra words for screen readers, read after the label. |
| `count` | none | A number after the label, such as a repo's stars from [`githubStars()`](#star-on-github). Numbers are shortened the way GitHub does (`1,204`, `12.3k`, `1.2M`); a string is shown as is. |
| `icon` | `"heart"` | `heart`, `coffee`, `star`, `gift`, `sparkle`, `jar`, `coin`, `tea`, `pizza`, `music`; `false` for none; or `{ svg: '<svg…>' }` for your own. Custom SVG is inserted as is, so only pass markup you trust. |
| `iconStyle` | `"flat"` | `flat`, `pixel` or `outline`. |
| `position` | `"bottom-right"` | `bottom-left`, `top-right`, `top-left`, or `inline` to flow with the page. |
| `compact` | `"auto"` | When to show only the icon: `auto` (under 600px wide), `always`, `never`, or `hover`: a circle that opens into the full button on hover or keyboard focus, and stays a circle on touch screens. |
| `hover` | `"lift"` | What the whole button does on hover: `lift`, `pop` (a springy grow), `wiggle` (a quick tilt), `shine` (a highlight sweeps across), `fill` (a second colour wipes in) or `none`. The icon's own movement is `animate`. With `compact: 'hover'`, opening is the hover effect, so the button doesn't lift, pop or wiggle; shine and fill still play. |
| `animate` | `"hover"` | When an icon's moving parts play (the heart's beat, the coffee's steam and so on): `hover` (also on keyboard focus), `loop` (three times when the page loads, and on hover) or `none`. |
| `enter` | `"none"` | An entrance when the page loads: `fade`, `slide` or `pop`, after `--tipjar-enter-delay` (0.6s). |
| `newTab` | `false` | Open the link in a new tab, with `rel="noopener"`. Screen readers hear the `newTabHint` after the label. |
| `newTabHint` | `"(opens in a new tab)"` | With `newTab`, words read to screen readers so people know a tab will open. Translate it, or `''` for none. |
| `look` | none | `{ background, label, icon, radius }` written as inline custom properties. Leave it out on strict-CSP sites. |
| `className` | none | More classes for the link. |

`mount()` also takes `target` (default `document.body`), `hideWhenVisible` and `nudgeAfter`. It returns `{ element, destroy }`.

## Star on GitHub

The same button can ask people to star your repo. `githubStars()` asks GitHub for the count and `count` shows it:

```js
import { githubStars, mount } from 'tipjar';
import 'tipjar/style.css';

mount({
  href: 'https://github.com/you/project',
  label: 'Star on GitHub',
  icon: 'star',
  count: await githubStars('you/project'),
});
```

A button can't star the repo for the visitor: GitHub needs them signed in, so the link takes them to the repo and they click Star there. The icon is tipjar's own star, not GitHub's logo.

`githubStars(repo, options)` takes `"owner/name"` or the repo's URL. If GitHub can't answer (no network, a rate limit, a missing repo) it resolves to `undefined` and the button shows no count, so it never breaks the page.

A new repo can wait for its first stars before showing a count: with `min`, `githubStars()` resolves to `undefined` below that many stars, so the button shows no count until then.

```js
count: await githubStars('you/project', { min: 10 }),
```

Where you can, fetch the count once, at build time or on the server, and pass the number to `tipjar()`. Without a token GitHub allows each address 60 requests an hour, and a request from the browser needs `connect-src https://api.github.com` in a CSP. In the browser the count is kept in `sessionStorage` for an hour (`cacheFor`, in seconds), so one visitor asks once per visit. On a build server that shares its address, pass `token` (only there, never in the browser). Fetching at build time is also the private choice: a request from the browser tells GitHub each visitor's IP address, much as a CDN would.

## A menu of ways to support

Give `links` instead of `href`, and the button opens a list of them. It rises above a button in a bottom corner and drops below one in a top corner, lined up with its edge.

```js
mount({
  label: 'Support',
  icon: 'jar',
  links: [
    { href: 'https://ko-fi.com/you', label: 'Buy me a coffee', icon: 'coffee' },
    { href: 'https://github.com/sponsors/you', label: 'GitHub Sponsors', icon: 'heart' },
    { href: 'https://github.com/you/project', label: 'Star on GitHub', icon: 'star', count: await githubStars('you/project') },
  ],
});
```

<img src=".github/readme/menu.gif" alt="A click on the Support button opens a menu above it with Buy me a coffee, GitHub Sponsors and Star on GitHub with a count of 1,204; each icon moves as the pointer passes, then Escape closes it" width="400">

The list is the browser's own [popover](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API), so there is no script in it: it works under a strict CSP and in markup rendered on the server, and the browser handles Escape, a click outside, focus and telling screen readers it's open. Each link takes the button's `iconStyle` and `newTab`, and plays its icon on hover. A list under an `inline` button opens below it, or above when there's no room, in browsers with CSS anchor positioning; others open it in the middle of the screen.

The list sits in the browser's top layer, outside the button, so set `--tipjar-*` properties on an ancestor such as `:root` or `.tipjar-menu`, not on `.tipjar`. `--tipjar-menu-radius` and `--tipjar-menu-gap` (the space between button and list) shape it.

## Ask once: a support prompt

`supportPrompt()` shows the same kind of links in a small card, once, after someone has spent a while with your site. It's off unless you call it, and it lives in its own export and stylesheet, so a site that doesn't use it ships none of it.

```js
import { githubStars, supportPrompt } from 'tipjar';
import 'tipjar/style.css';
import 'tipjar/prompt.css';

supportPrompt({
  title: 'Enjoying this?',
  message: 'If it helps you, here are a few ways to support it.',
  links: [
    { href: 'https://github.com/you/project', label: 'Star on GitHub', icon: 'star', count: await githubStars('you/project') },
    { href: 'https://ko-fi.com/you', label: 'Tip on Ko-fi', icon: 'coffee' },
  ],
});
```

<img src=".github/readme/prompt.gif" alt="While someone reads a page, a small card slides into the corner asking for support, with Star on GitHub and Tip on Ko-fi; they close it and it stays closed" width="800">

It's built to be polite:

- **Once.** Closing it (the close button, Escape, a click on a link, or a modal's backdrop) is remembered in `localStorage`, and it doesn't come back. `cooldownDays: 90` lets it ask again after 90 days. Where `localStorage` is blocked it never shows, since it couldn't remember being closed.
- **After engagement, not a timer.** It waits for `delay` seconds on the page (30) and `scroll` of the page read (a quarter), and never shows on a visitor's first page view (`pageViews: 2`). It waits while a form field has focus, the tab is hidden or another modal dialog is open.
- **A card by default.** A small card in a bottom corner (`position: 'bottom-left'` for the other one) that doesn't take focus from what someone is reading. `display: 'modal'` centres it in a dialog over a dimmed page instead, which takes focus, keeps Tab inside it and gives focus back when it closes.
- **Accessible.** It's named by its title, has a labelled close button (`closeLabel` to translate it), closes on Escape, and doesn't slide in for people who ask for less motion.
- **No tracking.** It keeps a page-view count and when it was closed under one `localStorage` key (`storageKey`, `tipjar-prompt` by default), and sends nothing anywhere.

It returns `{ element, show, close, destroy }`: `show()` opens it now, whatever the conditions, for a preview or your own trigger. Theme it with the same `--tipjar-*` properties as the button, plus `--tipjar-prompt-bg`, `--tipjar-prompt-label`, `--tipjar-prompt-width`, `--tipjar-prompt-radius`, `--tipjar-prompt-title-size` and `--tipjar-backdrop`, set on `:root` or another ancestor, since the prompt sits in the browser's top layer.

## Tuck it away

<img src=".github/readme/tuck.gif" alt="Scrolling down a blog post: the Support button in the corner slides away when the footer with its own Ko-fi link comes into view, and comes back on the way up" width="800">

`hideWhenVisible` hides the button while any of the elements it names is on screen, usually a footer with its own support link. It takes an element, a selector (every match is watched) or a list of elements. A selector is looked up once, when the button mounts, so run it after the footer is on the page; if nothing matches, tipjar warns in the console and the button keeps showing.

For a button that's already on the page, such as `tipjar()` markup rendered on the server or by a static site generator, use `tuck()`:

```js
import { tuck } from 'tipjar';

const untuck = tuck(document.querySelector('.tipjar'), 'footer, .support-links');
// Later, to stop watching and show it again:
untuck();
```

A tucked button gets `data-tucked`, which hides it and takes it out of the tab order.

## Icons

Ten icons, each drawn three ways, all in `currentColor`:

![heart, coffee, star, gift, sparkle, jar, coin, tea, pizza and music, each drawn flat, pixel and outline](docs/images/icons.png)

Pixel icons sit on a 12×12 grid, so they're sharpest at 12, 24 or 48px. At the default 16px each cell is a pixel and a third, so on a sharp-edged pixel icon the steps come out a little uneven; set `--tipjar-icon-size: 24px` if you use them.

Every icon has a moving part, which plays on hover by default (see `animate`): the heart beats, wisps of steam sway over the coffee, the star turns, the gift's lid hops, the sparkles twinkle (the big one on its own, slower beat), a coin drops into the jar, the coin spins on its edge and shines, the tea bag's tag sways over the side of the cup, a slice slides out of the pizza, and the music's notes bop to a beat. Pixel icons move a whole cell at a time, so a pixel star pulses instead of turning, and a pixel coin turns through frames. In a compact button, a bigger icon such as `--tipjar-icon-size: 28px` shows them off, and `--tipjar-accent` colours the moving parts.

`icon(name, style)` returns a single icon as an SVG string, and `ICON_NAMES` and `ICON_STYLES` list them.

## Nudge

`nudgeAfter: 20` gives the button one small wiggle after 20 seconds, with its icon's part playing once, to catch the eye. It happens at most once per visit (it notes this in `sessionStorage`, only for this tab), never while the button is tucked away or the tab is hidden, never once someone has hovered or focused the button, and never for people who ask for less motion.

For a button that's already on the page, use `nudge()`, which returns a function that cancels it:

```js
import { nudge } from 'tipjar';

const cancel = nudge(document.querySelector('.tipjar'), 20);
```

## Referrer

The link doesn't add `rel="noreferrer"`, so Ko-fi, Buy Me a Coffee and the like can see which site a tip came from, which many people want. What they see follows your site's referrer policy; browsers default to sending only your origin (`https://you.dev/`), never the full page URL. To send nothing, set a `Referrer-Policy: no-referrer` header or `<meta name="referrer" content="no-referrer">` on your site.

## Theme it

Set any of these on `.tipjar` or an ancestor, such as `:root`:

```css
:root {
  --tipjar-bg: #3a26c9;         /* fill */
  --tipjar-label: #fff;         /* text */
  --tipjar-icon: currentColor;  /* icon */
  --tipjar-ring: #f6f3ec;       /* ring of page colour around the button */
  --tipjar-radius: 999px;
  --tipjar-font: inherit;
  --tipjar-font-size: 0.875rem;
  --tipjar-weight: 600;
  --tipjar-size: 44px;          /* height, and width when compact */
  --tipjar-icon-size: 16px;
  --tipjar-offset: 16px;        /* distance from the screen edges */
  --tipjar-z: 50;
}
```

There are also `--tipjar-gap`, `--tipjar-pad`, `--tipjar-tracking`, `--tipjar-border`, `--tipjar-shadow` and `--tipjar-focus`. `--tipjar-count-bg` and `--tipjar-count-label` colour the count (by default a tint of the label colour, and the label colour). For the motion options: `--tipjar-accent` (the colour of an icon's moving parts, such as steam or a coin; by default the icon's), `--tipjar-shine` (the `shine` highlight), `--tipjar-fill` (the `fill` colour, by default the fill mixed with a little of the label) and `--tipjar-enter-delay`.

### Motion

<img src=".github/readme/hover.gif" alt="A pointer moves along six buttons, each showing a hover setting: lift rises, pop springs bigger, wiggle tilts, shine sweeps a highlight across, fill wipes in a second colour, and a compact circle opens into the full Support button" width="680">

Hover effects only run on devices that can hover, so nothing sticks after a tap; a tap gets a small squish instead. Everything is CSS, so it works under a strict CSP. For people who turn on reduced motion there is no lift, pop, wiggle, sweep, squish or entrance, and a `compact: 'hover'` button opens at once instead of sliding.

### Dark mode

Out of the box the button is dark on a light page and light on a dark one, following `prefers-color-scheme`. The dark defaults only replace tipjar's own fallbacks, so any `--tipjar-*` value you set still wins in both.

| Light | Dark |
| --- | --- |
| ![The button on a light page: dark fill, white label, white ring](docs/images/theme-light.png) | ![The button on a dark page: light fill, dark label, dark ring](docs/images/theme-dark.png) |

If your site themes with a class or attribute instead of the media query, set the variables there:

```css
/* Your dark theme */
[data-theme="dark"] {
  --tipjar-bg: #f4f1ea;
  --tipjar-label: #1f1d2b;
  --tipjar-ring: #15141c; /* your page colour */
}
/* Keep the light look even when the visitor's system is dark */
[data-theme="light"] {
  --tipjar-bg: #1f1d2b;
  --tipjar-label: #ffffff;
  --tipjar-ring: #ffffff;
}
```

Both default looks pass WCAG AA with room to spare: the label is 16.6:1 on light and 14.7:1 on dark.

In forced-colours mode (Windows High Contrast), where fills and shadows are removed, the button gets a border and its icon and label take the system link colour.

## Stability

From 1.0, tipjar follows [semver](https://semver.org): anything that could break a working button needs a major version. That covers:

- **Exports:** `tipjar`, `mount`, `tuck`, `nudge`, `githubStars`, `supportPrompt`, `icon`, `ICON_NAMES`, `ICON_STYLES`, and the exported types.
- **Options:** their names, accepted values and defaults, including the fixed 600px `compact: 'auto'` breakpoint.
- **Markup:** the `.tipjar`, `.tipjar-icon`, `.tipjar-label`, `.tipjar-count`, `.tipjar-sr`, `.tipjar-menu`, `.tipjar-list`, `.tipjar-item`, `.tipjar-prompt`, `.tipjar-prompt-title`, `.tipjar-prompt-message`, `.tipjar-prompt-links` and `.tipjar-prompt-close` classes, and the `data-position`, `data-display`, `data-compact`, `data-hover`, `data-enter`, `data-animate`, `data-nudge` and `data-tucked` attributes, so your CSS can rely on them.
- **Custom properties:** every `--tipjar-*` name in [Theme it](#theme-it) and [Ask once](#ask-once-a-support-prompt).
- **Icon drawings:** redrawing a built-in icon is a major version. Fixing a rendering bug in one, such as a stray pixel, is a patch, and both are noted in CHANGELOG.

Not covered, and free to change in a minor or patch release with a CHANGELOG note:

- Exact default colours, shadow, spacing and font size, as long as contrast stays at WCAG AA or better. Set the `--tipjar-*` properties to pin a look.
- Anything else in the markup, such as attribute order, the private `--_*` properties, or the icon's SVG path data.
- The wording of error and warning messages.
- New options, icons, exports and custom properties, which come in minor versions.

## Contributing

Issues and pull requests are welcome; for anything bigger than a fix, open an issue first. [CONTRIBUTING.md](CONTRIBUTING.md) has the house rules and how releases work, and [SECURITY.md](SECURITY.md) says how to report a security problem privately. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

```sh
git clone https://github.com/mtblck/tipjar
cd tipjar
npm ci
npm test
```

## Licence

MIT. The icons are tipjar's own drawings and ship under the same licence. Brand logos are left out on purpose; pass them with `icon: { svg }` if their owners allow it.

The tipjar name and logos, and everything in `brand/`, are not covered by the MIT licence; see [brand/LICENSE](brand/LICENSE) and [brand/TRADEMARKS.md](brand/TRADEMARKS.md).
