/** Fields someone may be typing in, or choosing from, when the prompt would interrupt them. */
const FIELD = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

function scrolled(): number {
  const room = document.documentElement.scrollHeight - innerHeight;
  // A page too short to scroll counts as read to the end.
  return room <= 0 ? 1 : scrollY / room;
}

/**
 * Calls `fire` once someone has spent a while on the page and scrolled some of it: never in a
 * hidden tab, while a form field has focus, or while another modal dialog is open. It waits for
 * those to pass instead.
 * @param seconds - Time on the page first.
 * @param share - How much of the page to scroll first, from 0 to 1.
 * @param fire - What to do then.
 * @returns A function that stops waiting.
 */
export function whenEngaged(seconds: number, share: number, fire: () => void): () => void {
  let waited = false;
  let stopped = false;
  let later: ReturnType<typeof setTimeout> | undefined;

  const busy = (): boolean =>
    document.hidden || !!document.activeElement?.closest(FIELD) || !!document.querySelector('dialog:modal');
  const check = (): void => {
    if (stopped || !waited || scrolled() < share || busy()) return;
    stop();
    fire();
  };
  // Focus moves after focusout, so look again once it has landed.
  const settle = (): void => {
    clearTimeout(later);
    later = setTimeout(check, 50);
  };
  const stop = (): void => {
    stopped = true;
    clearTimeout(timer);
    clearTimeout(later);
    removeEventListener('scroll', check);
    document.removeEventListener('visibilitychange', check);
    document.removeEventListener('focusout', settle);
    document.removeEventListener('close', settle, true);
  };

  const timer = setTimeout(() => {
    waited = true;
    check();
  }, seconds * 1000);
  addEventListener('scroll', check, { passive: true });
  document.addEventListener('visibilitychange', check);
  document.addEventListener('focusout', settle);
  // A dialog's close event doesn't bubble, so catch it on the way down.
  document.addEventListener('close', settle, true);
  return stop;
}
