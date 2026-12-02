// Tells the person where their wallets are kept (SPEC.md F1).
type Props = { storageAvailable: boolean };

export function StorageNote({ storageAvailable }: Props) {
  if (storageAvailable) {
    return <p className="text-sm text-neutral-500 dark:text-neutral-400">Your wallets are saved in this browser only.</p>;
  }
  return (
    <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
      This browser won't let us save your wallets, so they'll be forgotten when you leave.
    </p>
  );
}
