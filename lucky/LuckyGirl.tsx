import type { Girl, Mood } from "./girls";

export function LuckyGirl({ girl, mood = "on" }: { readonly girl: Girl; readonly mood?: Mood }) {
  return <span aria-hidden className="lucky-girl" data-girl={girl} data-mood={mood} />;
}
