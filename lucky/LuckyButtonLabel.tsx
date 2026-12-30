export function LuckyButtonLabel({ word }: { readonly word: string }) {
  return (
    <span aria-hidden className="lucky-button-label">
      {word}
    </span>
  );
}
