/** Names a key next to the control it works. Touch screens without a keyboard do not show it. */
export function KeyHint({ children }: { children: string }) {
  return (
    <kbd
      aria-hidden
      className="hidden border border-current px-1.5 font-mono text-xs/5 font-normal pointer-fine:inline"
    >
      {children}
    </kbd>
  );
}
