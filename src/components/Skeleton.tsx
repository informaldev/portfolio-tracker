// A grey placeholder shape that gently pulses while numbers load (SPEC.md F8).
// Screen readers skip it (aria-hidden); the page announces "Loading…" separately.
type Props = { className?: string }; // set the size with Tailwind, e.g. "h-4 w-20"

export function Skeleton({ className = "h-4 w-16" }: Props) {
  // Sits inline (like a word) unless the className asks for "block" (its own line).
  const display = /\bblock\b/.test(className) ? "" : "inline-block ";
  return <span aria-hidden="true" className={`${display}animate-pulse rounded bg-neutral-200 dark:bg-neutral-800 ${className}`} />;
}
