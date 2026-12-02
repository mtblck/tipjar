// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { icon } from '../src/icons.js';
import { type SupportPromptOptions, supportPrompt } from '../src/prompt.js';

const links = [
  { href: 'https://ko-fi.com/you', label: 'Tip on Ko-fi', icon: 'coffee' as const },
  { href: 'https://github.com/you/project', label: 'Star on GitHub', icon: 'star' as const, count: 1204 },
];
const KEY = 'tipjar-prompt';
const DAY = 86_400_000;
/** An icon as the DOM writes it back out. */
const iconElement = (name: 'coffee', style: 'flat' | 'pixel'): string => {
  const holder = document.createElement('template');
  holder.innerHTML = icon(name, style);
  return (holder.content.firstElementChild as Element).outerHTML;
};

/**
 * Sets the page up as a returning visitor's, then sets up the prompt. These tests use the modal,
 * since happy-dom has no popover; the browser tests cover the card.
 */
function returning(options: Partial<SupportPromptOptions> = {}, saved: object = { views: 1 }) {
  localStorage.setItem(KEY, JSON.stringify(saved));
  return supportPrompt({ links, display: 'modal', ...options });
}
const memory = (): { views: number; closed?: number } => JSON.parse(localStorage.getItem(KEY) ?? 'null');
const scrollTo = (y: number): void => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  window.dispatchEvent(new Event('scroll'));
};
const open = (el: HTMLElement): boolean => (el as HTMLDialogElement).open;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  // A page twice the window's height, scrolled to the top.
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 2 * innerHeight, configurable: true });
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('supportPrompt markup', () => {
  it('builds a labelled corner card holding the links, with no script or inline style', () => {
    const { element } = returning({ display: 'card' });
    const html = element.outerHTML;
    expect(element.tagName).toBe('ASIDE');
    expect(element.getAttribute('popover')).toBe('manual');
    expect(element.dataset).toMatchObject({ display: 'card', position: 'bottom-right' });
    const title = element.querySelector('.tipjar-prompt-title');
    expect(title?.textContent).toBe('Enjoying this?');
    expect(element.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(element.getAttribute('aria-describedby')).toBe(element.querySelector('.tipjar-prompt-message')?.id);
    expect(element.querySelector('.tipjar-icon')?.outerHTML).toBe(iconElement('coffee', 'flat'));
    expect(element.querySelector('.tipjar-count')?.textContent).toBe('1,204');
    expect(element.querySelector('.tipjar-prompt-close')?.textContent).toBe('Close');
    expect(html).not.toMatch(/<script|style=/);
  });

  it('builds a modal dialog, and takes the words, corner, icon style and new tab', () => {
    const { element } = returning({
      display: 'modal',
      title: 'Like it?',
      message: '',
      closeLabel: 'Fermer',
      iconStyle: 'pixel',
      newTab: true,
    });
    expect(element.tagName).toBe('DIALOG');
    expect(element.querySelector('.tipjar-prompt-title')?.textContent).toBe('Like it?');
    expect(element.querySelector('.tipjar-prompt-message')).toBeNull();
    expect(element.hasAttribute('aria-describedby')).toBe(false);
    expect(element.querySelector('.tipjar-prompt-close')?.textContent).toBe('Fermer');
    expect(element.querySelector('.tipjar-icon')?.outerHTML).toBe(iconElement('coffee', 'pixel'));
    expect(element.querySelector('a')?.getAttribute('target')).toBe('_blank');
    expect(element.querySelector('a')?.textContent).toContain('(opens in a new tab)');
    expect(returning({ display: 'card', position: 'bottom-left' }).element.dataset.position).toBe('bottom-left');
  });

  it('escapes its words and refuses unsafe links and unknown options', () => {
    const { element } = returning({ title: '<b>hi</b>' });
    expect(element.querySelector('b')).toBeNull();
    expect(() => supportPrompt({ links: [] })).toThrow('at least one link');
    expect(() => supportPrompt({ links: [{ href: 'javascript:alert(1)', label: 'x' }] })).toThrow('unsupported link');
    expect(() => supportPrompt({ links, display: 'popup' as 'card' })).toThrow('unknown display');
    expect(() => supportPrompt({ links, position: 'top-left' as 'bottom-left' })).toThrow('unknown position');
  });
});

describe('supportPrompt timing', () => {
  it('shows after the delay and the scroll, both', () => {
    const { element } = returning({ delay: 10, scroll: 0.5 });
    vi.advanceTimersByTime(10_000);
    expect(open(element)).toBe(false);
    scrollTo(innerHeight * 0.4);
    expect(open(element)).toBe(false);
    scrollTo(innerHeight * 0.5);
    expect(open(element)).toBe(true);
  });

  it('counts a page too short to scroll as scrolled', () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: innerHeight, configurable: true });
    const { element } = returning();
    vi.advanceTimersByTime(30_000);
    expect(open(element)).toBe(true);
  });

  it('never shows on a first page view, and counts views', () => {
    const { element } = supportPrompt({ links, display: 'modal', scroll: 0 });
    vi.advanceTimersByTime(60_000);
    expect(open(element)).toBe(false);
    expect(memory()).toEqual({ views: 1 });
    const later = returning({ pageViews: 3, scroll: 0 }, { views: 1 });
    vi.advanceTimersByTime(60_000);
    expect(open(later.element)).toBe(false);
    expect(memory()).toEqual({ views: 2 });
  });

  it('waits while a form field has focus', () => {
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    const { element } = returning({ scroll: 0 });
    vi.advanceTimersByTime(30_000);
    expect(open(element)).toBe(false);
    input.blur();
    vi.advanceTimersByTime(50);
    expect(open(element)).toBe(true);
  });

  it('waits for a hidden tab to come back', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const { element } = returning({ scroll: 0 });
    vi.advanceTimersByTime(30_000);
    expect(open(element)).toBe(false);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(open(element)).toBe(true);
  });

  it('never shows where localStorage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('blocked');
      },
    });
    const { element } = supportPrompt({ links, display: 'modal', scroll: 0, pageViews: 1 });
    vi.advanceTimersByTime(60_000);
    expect(open(element)).toBe(false);
  });

  it('stops waiting once destroyed', () => {
    const { element, destroy } = returning({ scroll: 0 });
    destroy();
    vi.advanceTimersByTime(60_000);
    expect(open(element)).toBe(false);
    expect(element.isConnected).toBe(false);
  });
});

describe('supportPrompt closing', () => {
  it('stays closed after the close button, forever by default', () => {
    const { element, show } = returning();
    show();
    (element.querySelector('.tipjar-prompt-close') as HTMLButtonElement).click();
    expect(open(element)).toBe(false);
    expect(memory().closed).toBe(Date.now());
    document.body.innerHTML = '';
    const again = supportPrompt({ links, display: 'modal', scroll: 0 });
    vi.advanceTimersByTime(10 * 365 * DAY);
    expect(open(again.element)).toBe(false);
  });

  it('shows again after cooldownDays', () => {
    const closed = Date.now() - 31 * DAY;
    const due = returning({ scroll: 0, cooldownDays: 30 }, { views: 5, closed });
    vi.advanceTimersByTime(30_000);
    expect(open(due.element)).toBe(true);
    document.body.innerHTML = '';
    const soon = returning({ scroll: 0, cooldownDays: 60 }, { views: 5, closed });
    vi.advanceTimersByTime(30_000);
    expect(open(soon.element)).toBe(false);
  });

  it('closes when a link is followed, and puts focus back', () => {
    const before = document.createElement('button');
    document.body.append(before);
    before.focus();
    const { element, show } = returning();
    show();
    const link = element.querySelector('a') as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.focus();
    link.click();
    expect(open(element)).toBe(false);
    expect(document.activeElement).toBe(before);
  });

  it('no longer waits to show itself once it has been shown and closed', () => {
    const { element, show, close } = returning({ scroll: 0 });
    show();
    close();
    vi.advanceTimersByTime(60_000);
    expect(open(element)).toBe(false);
  });

  it('closes a modal and remembers it', () => {
    const { element, show, close } = returning();
    show();
    expect(open(element)).toBe(true);
    close();
    expect(open(element)).toBe(false);
    expect(memory().closed).toBe(Date.now());
  });
});
