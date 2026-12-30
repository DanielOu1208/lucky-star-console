import type { ThreadStructureVisibleTurnItem } from "@t3tools/client-runtime/state/models";
import type { RunId } from "@t3tools/contracts/baseSchemas";
import * as DateTime from "effect/DateTime";

import { girlOf, type Girl } from "./girls";
import {
  toLuckyStep,
  withoutTerminalTwins,
  type LuckyItem,
  type LuckyStep,
  type LuckyStepState,
} from "./luckySteps";

export interface LuckyActivity {
  readonly steps: Readonly<Record<Girl, ReadonlyArray<LuckyStepState>>>;
  readonly girl: Girl;
  /** What the agent is doing now; null when it has nothing open. */
  readonly verb: string | null;
  /** When that began, or when the agent last did anything. */
  readonly since: number | null;
  /** The tool calls that have not returned, oldest first. */
  readonly open: ReadonlyArray<LuckyStep>;
}

function openVerb(item: LuckyItem): string | null {
  if (item.type === "reasoning") return "THINK";
  if (item.type === "assistant_message") return "WRITE";
  if (item.type === "compaction") return "COMPACT";
  return null;
}

export function deriveLuckyActivity(
  rows: ReadonlyArray<ThreadStructureVisibleTurnItem>,
  runId: RunId | null,
): LuckyActivity {
  const steps: Record<Girl, LuckyStepState[]> = {
    konata: [],
    kagami: [],
    miyuki: [],
    tsukasa: [],
  };
  const open: LuckyStep[] = [];
  let verb: string | null = null;
  let since: number | null = null;
  let last: number | null = null;
  for (const { item } of withoutTerminalTwins(rows)) {
    if (item.runId !== runId) continue;
    const at = item.completedAt ?? item.startedAt;
    if (at !== null) last = Math.max(last ?? 0, DateTime.toEpochMillis(at));
    const step = toLuckyStep(item);
    if (step !== null) steps[girlOf(step.verb)].push(step.state);
    if (step?.state === "running") {
      // A task list stays open for the whole turn; it is not what the agent is doing.
      if (item.type === "todo_list") continue;
      open.push(step);
    } else if (item.status !== "running" && item.status !== "pending") {
      continue;
    }
    const running = step?.verb ?? openVerb(item);
    if (running !== null) {
      verb = running;
      since = item.startedAt === null ? null : DateTime.toEpochMillis(item.startedAt);
    }
  }
  return { steps, girl: girlOf(verb), verb, since: verb === null ? last : since, open };
}
