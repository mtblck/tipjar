import { escapeHtml } from './escape.js';
import type { IconStyle } from './icons.js';
import { linkItem, type TipjarLink } from './menu.js';
import { keep, recall } from './prompt-memory.js';
import { whenEngaged } from './prompt-trigger.js';
import { iconMarkup } from './tipjar.js';

/** How the support prompt shows: a small card in a bottom corner (the default), or a centred modal dialog. */
export type PromptDisplay = 'card' | 'modal';

/** Options for {@link supportPrompt}. */
export interface SupportPromptOptions {
  /** The ways to support, as in the button's `links`: icons, descriptions and counts work the same. */
  links: readonly TipjarLink[];
  /** The heading. Defaults to "Enjoying this?". */
  title?: string;
  /** A line under the heading. Defaults to "If it helps you, here are a few ways to support it." Pass `''` for none. */
  message?: string;
  /** A corner `card` (the default) or a centred `modal`, which holds focus until it closes. */
  display?: PromptDisplay;
  /** The card's corner. Defaults to bottom-right. */
  position?: 'bottom-right' | 'bottom-left';
  /** Seconds on the page before it may show. Defaults to 30. */
  delay?: number;
  /** How much of the page to scroll before it may show, from 0 to 1. Defaults to 0.25. */
  scroll?: number;
  /** It may show from this page view on, counted per browser. Defaults to 2, so never on a first visit. */
  pageViews?: number;
  /** Days after it is closed before it may show again. Defaults to `Infinity`: once closed, never again. */
  cooldownDays?: number;
  /** The `localStorage` key it remembers views and its closing under. Defaults to `tipjar-prompt`. */
  storageKey?: string;
  /** The close button's accessible name. Defaults to "Close". */
  closeLabel?: string;
  /** How the links' built-in icons are drawn. Defaults to flat. */
  iconStyle?: IconStyle;
  /** Open the links in a new tab. Defaults to false. */
  newTab?: boolean;
  /** With `newTab`, words read to screen readers after each link. Defaults to "(opens in a new tab)". */
  newTabHint?: string;
  /** The element to append the prompt to. Defaults to `document.body`. */
  target?: Element;
}

/** What {@link supportPrompt} returns. */
export interface SupportPrompt {
  /** The prompt: an `<aside>` for a card, a `<dialog>` for a modal. */
  element: HTMLElement;
  /** Shows it now, whatever the conditions: for a preview or your own trigger. */
  show: () => void;
  /** Closes it, and remembers that it was closed. */
  close: () => void;
  /** Removes it and stops waiting to show it. */
  destroy: () => void;
}

const DAY = 86_400_000;
const CROSS =
  '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">' +
  '<path d="M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
let made = 0;

function check<T extends string>(name: string, value: T, allowed: readonly T[]): T {
  if (!allowed.includes(value)) throw new TypeError(`tipjar: unknown ${name} "${String(value)}"`);
  return value;
}

function markup(options: SupportPromptOptions, display: PromptDisplay, id: string): string {
  if (!Array.isArray(options.links) || options.links.length === 0) {
    throw new TypeError('tipjar: `links` needs at least one link');
  }
  const position = check('position', options.position ?? 'bottom-right', ['bottom-right', 'bottom-left']);
  const target = options.newTab ? ' target="_blank" rel="noopener"' : '';
  const hint = options.newTab ? (options.newTabHint ?? '(opens in a new tab)') : '';
  const parts = { target, hint, drawIcon: iconMarkup, iconStyle: options.iconStyle ?? 'flat' };
  const message = options.message ?? 'If it helps you, here are a few ways to support it.';
  const body =
    `<button type="button" class="tipjar-prompt-close">${CROSS}` +
    `<span class="tipjar-sr">${escapeHtml(options.closeLabel ?? 'Close')}</span></button>` +
    `<p class="tipjar-prompt-title" id="${id}-title">${escapeHtml(options.title ?? 'Enjoying this?')}</p>` +
    (message ? `<p class="tipjar-prompt-message" id="${id}-message">${escapeHtml(message)}</p>` : '') +
    `<ul class="tipjar-prompt-links">${options.links.map((link) => linkItem(link, parts)).join('')}</ul>`;
  const labels = ` aria-labelledby="${id}-title"${message ? ` aria-describedby="${id}-message"` : ''}`;
  return display === 'modal'
    ? `<dialog class="tipjar-prompt" data-display="modal"${labels}>${body}</dialog>`
    : `<aside class="tipjar-prompt" data-display="card" data-position="${position}" popover="manual"${labels}>${body}</aside>`;
}

/**
 * Asks for support once, after someone has spent a while on the page: a small card in a corner, or
 * a centred modal. It shows from the second page view on (`pageViews`), after `delay` seconds and
 * `scroll` of the page, never in a hidden tab or while a form field has focus, and once closed it
 * stays closed for `cooldownDays` (forever by default). It counts views and remembers closing in
 * `localStorage` only; where that is blocked it never shows, so it can't nag. Needs a browser and
 * `tipjar/prompt.css` next to `tipjar/style.css`.
 * @param options - The links, the words, how it shows and when.
 * @returns The prompt, and ways to show, close or remove it.
 */
export function supportPrompt(options: SupportPromptOptions): SupportPrompt {
  const display = check('display', options.display ?? 'card', ['card', 'modal']);
  const key = options.storageKey ?? 'tipjar-prompt';
  made += 1;
  const holder = document.createElement('template');
  holder.innerHTML = markup(options, display, `tipjar-prompt-${made}`);
  const element = holder.content.firstElementChild as HTMLElement;
  const dialog = element as HTMLDialogElement;
  (options.target ?? document.body).append(element);
  let back: Element | null = null;
  let stop = (): void => {};

  const isOpen = (): boolean => (display === 'modal' ? dialog.open : element.matches(':popover-open'));
  const show = (): void => {
    if (isOpen()) return;
    // Shown by hand or by the trigger, it no longer waits to show itself.
    stop();
    back = document.activeElement;
    if (display === 'modal') dialog.showModal();
    else element.showPopover();
  };
  const close = (): void => {
    if (!isOpen()) return;
    if (display === 'modal') dialog.close();
    else element.hidePopover();
  };
  // However it closed (the button, Esc, a link, the backdrop), remember it and put focus back.
  const closed = (event: Event): void => {
    if (event.type === 'toggle' && (event as ToggleEvent).newState !== 'closed') return;
    keep(key, { views: recall(key)?.views ?? 0, closed: Date.now() });
    const focus = document.activeElement;
    if ((!focus || focus === document.body || element.contains(focus)) && back instanceof HTMLElement) back.focus();
    back = null;
  };
  const onClick = (event: MouseEvent): void => {
    const hit = event.target as Element;
    if (hit.closest('.tipjar-prompt-close, a')) close();
    // A click on a modal's backdrop lands on the dialog itself, outside its box.
    else if (hit === dialog && display === 'modal') {
      const box = dialog.getBoundingClientRect();
      const { clientX: x, clientY: y } = event;
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) close();
    }
  };
  // A card has no Esc of its own: close it when focus is in it or nowhere in particular.
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || !isOpen()) return;
    const focus = document.activeElement;
    if (!focus || focus === document.body || element.contains(focus)) close();
  };
  // A modal keeps Tab inside it, rather than letting focus out to the browser's own controls.
  const onTab = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab') return;
    const stops = element.querySelectorAll<HTMLElement>('button, a[href]');
    const [first, last] = [stops[0], stops[stops.length - 1]];
    if (document.activeElement !== (event.shiftKey ? first : last)) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  };

  element.addEventListener(display === 'modal' ? 'close' : 'toggle', closed);
  element.addEventListener('click', onClick);
  if (display === 'card') document.addEventListener('keydown', onKey);
  else element.addEventListener('keydown', onTab);

  const memory = recall(key);
  if (memory) {
    const views = memory.views + 1;
    const cooldown = (options.cooldownDays ?? Number.POSITIVE_INFINITY) * DAY;
    const due = memory.closed === undefined || Date.now() - memory.closed >= cooldown;
    const saved = keep(key, { ...memory, views });
    if (saved && due && views >= (options.pageViews ?? 2)) {
      stop = whenEngaged(options.delay ?? 30, options.scroll ?? 0.25, show);
    }
  }

  return {
    element,
    show,
    close,
    destroy: () => {
      stop();
      document.removeEventListener('keydown', onKey);
      element.remove();
    },
  };
}
