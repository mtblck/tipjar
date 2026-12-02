/** What the support prompt remembers in `localStorage`: no ids, nothing sent anywhere. */
export interface PromptMemory {
  /** Page views so far, counted each time the prompt is set up. */
  views: number;
  /** When the prompt was last closed, in milliseconds since 1970. */
  closed?: number;
}

function store(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    // Reading localStorage throws when the site's data is blocked.
    return undefined;
  }
}

/**
 * Reads what the prompt remembers.
 * @param key - The `localStorage` key.
 * @returns The memory, a fresh one if there is none or it is unreadable, or `undefined` when
 * there is no `localStorage` to keep it in.
 */
export function recall(key: string): PromptMemory | undefined {
  const storage = store();
  if (!storage) return undefined;
  try {
    const saved = JSON.parse(storage.getItem(key) ?? 'null') as { views?: unknown; closed?: unknown } | null;
    const views = typeof saved?.views === 'number' && saved.views >= 0 ? saved.views : 0;
    return typeof saved?.closed === 'number' ? { views, closed: saved.closed } : { views };
  } catch {
    return { views: 0 };
  }
}

/**
 * Saves what the prompt remembers.
 * @param key - The `localStorage` key.
 * @param memory - What to save.
 * @returns Whether it was saved: a full or blocked store says no.
 */
export function keep(key: string, memory: PromptMemory): boolean {
  try {
    const storage = store();
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(memory));
    return true;
  } catch {
    return false;
  }
}
