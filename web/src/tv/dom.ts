/** Small helpers shared by the TV modules. */

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
};

export const all = <T extends HTMLElement = HTMLElement>(selector: string): T[] => [
  ...document.querySelectorAll<T>(selector),
];

/** The closest element to an event's target that matches, for handlers on a parent. */
export const hit = (event: Event, selector: string): HTMLElement | null =>
  (event.target as Element).closest<HTMLElement>(selector);

/** Escapes text for HTML. Use it on everything a player typed. */
export const esc = (value: unknown): string => String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Runs the action on the second press within three seconds. */
export function confirmTwice(button: HTMLElement, question: string, action: () => void) {
  const reset = () => {
    if (button.dataset.label === undefined) return;
    button.textContent = button.dataset.label;
    delete button.dataset.label;
  };
  if (button.dataset.label !== undefined) {
    reset();
    action();
    return;
  }
  button.dataset.label = button.textContent ?? '';
  button.textContent = question;
  setTimeout(reset, 3000);
}
