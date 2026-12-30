import { useNowSecond } from "../hooks/useNowSecond";
import { cn } from "../lib/utils";
import { shortTime } from "./luckyTime";
import { toolStateLabel, type LuckyToolState } from "./luckyToolRow";

export function LuckyToolLabel({ verb, rest }: { readonly verb: string; readonly rest: string }) {
  return (
    <>
      <span className="lucky-tool-verb">{verb}</span>
      <span className="lucky-tool-target">{rest}</span>
    </>
  );
}

const CHIP: Record<Exclude<LuckyToolState, "running">, string> = {
  failed: "lucky-chip-bad",
  done: "lucky-chip-ok",
};

function RunningChip({ since }: { readonly since: string }) {
  const seconds = Math.max(0, Math.floor((useNowSecond() - Date.parse(since)) / 1000));
  return (
    <span aria-hidden className="lucky-chip lucky-tool-chip lucky-chip-live">
      Running {shortTime(seconds)}
    </span>
  );
}

export function LuckyToolChip({
  state,
  since,
  output,
}: {
  readonly state: LuckyToolState;
  readonly since: string;
  readonly output: string | undefined;
}) {
  if (state === "running") return <RunningChip since={since} />;
  const label = toolStateLabel(state, output);
  return (
    <span
      aria-hidden
      className={cn(
        "lucky-chip lucky-tool-chip",
        label === "Done" ? "lucky-chip-quiet" : CHIP[state],
      )}
    >
      {label}
    </span>
  );
}
