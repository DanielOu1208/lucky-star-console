import type { ReactNode } from "react";

import { useNowSecond } from "../hooks/useNowSecond";
import type { WorkLogEntry } from "../session-logic";
import { failedWords, GIRL_NAME, girlOf, verbWords } from "./girls";
import { LuckyGirl } from "./LuckyGirl";
import {
  summarizeLuckySteps,
  type LuckyPhase,
  type LuckyReply,
  type LuckyStepSummary,
} from "./luckyStepLines";
import { shortTime } from "./luckyTime";

const SHOWN_TARGETS = 3;

function Reply({
  verb,
  mood,
  state,
  time,
  children,
}: {
  readonly verb: string;
  readonly mood?: "on" | "cross";
  readonly state: "done" | "failed" | "running" | "held";
  readonly time: string;
  readonly children: ReactNode;
}) {
  const girl = girlOf(verb);
  return (
    <span className="lucky-reply" data-state={state}>
      <LuckyGirl girl={girl} mood={mood ?? "on"} />
      <b>{GIRL_NAME[girl]}</b>
      <span className="lucky-reply-text">{children}</span>
      <span className="lucky-reply-time">{time}</span>
    </span>
  );
}

function DoneReply({ reply }: { readonly reply: LuckyReply }) {
  const shown = reply.targets.slice(0, SHOWN_TARGETS);
  const more = reply.targets.length - shown.length;
  return (
    <Reply
      verb={reply.verb}
      mood={reply.failure === null ? "on" : "cross"}
      state={reply.allFailed ? "failed" : "done"}
      time={reply.seconds >= 1 ? shortTime(reply.seconds) : ""}
    >
      {reply.stopped
        ? `Stopped while ${verbWords(reply.verb, true).toLowerCase()}`
        : reply.allFailed
          ? failedWords(reply.verb)
          : verbWords(reply.verb, false)}{" "}
      <code>{shown.join(", ")}</code>
      {more > 0 ? ` and ${more} more` : null}
      {reply.note === null ? null : <em>{reply.note}</em>}
      {reply.failure === null ? null : <em data-bad>{reply.failure}</em>}
    </Reply>
  );
}

function RunningReply({ step }: { readonly step: NonNullable<LuckyStepSummary["open"]> }) {
  const seconds = Math.max(0, Math.floor((useNowSecond() - Date.parse(step.startedAt)) / 1000));
  return (
    <Reply verb={step.verb} state="running" time={shortTime(seconds)}>
      {verbWords(step.verb, true)} <code>{step.target}</code>
      {step.others > 0 ? ` and ${step.others} more` : null}
    </Reply>
  );
}

function HeldReply({ step }: { readonly step: NonNullable<LuckyStepSummary["open"]> }) {
  return (
    <Reply verb={step.verb} mood="cross" state="held" time="">
      Waiting for your answer about <code>{step.target}</code>
    </Reply>
  );
}

/** What the agent did between two posts, as one short reply from each girl. Opens to the full list. */
export function LuckyStepGroup({
  entries,
  phase = "ended",
  note,
  label,
  expanded,
  onToggle,
}: {
  readonly entries: ReadonlyArray<WorkLogEntry>;
  readonly phase?: LuckyPhase;
  readonly note?: string | undefined;
  /** What a screen reader calls the group. */
  readonly label: string;
  readonly expanded: boolean;
  readonly onToggle: () => void;
}) {
  const { replies, open } = summarizeLuckySteps(entries, phase);
  const thoughtOnly = replies.length === 0 && open === null;
  if (thoughtOnly && !entries.some((entry) => entry.itemType === "reasoning")) return null;
  return (
    <button
      type="button"
      className="lucky-steps"
      aria-label={label}
      aria-expanded={expanded}
      data-scroll-anchor-ignore
      onClick={onToggle}
    >
      {thoughtOnly ? (
        <Reply verb="THINK" state="done" time="">
          {verbWords("THINK", phase === "live")}
        </Reply>
      ) : null}
      {replies.map((reply) => (
        <DoneReply key={`${reply.verb} ${reply.stopped}`} reply={reply} />
      ))}
      {open === null ? null : phase === "held" ? (
        <HeldReply step={open} />
      ) : (
        <RunningReply key={open.id} step={open} />
      )}
      <span className="lucky-steps-foot">
        <span>{note}</span>
        <u>{expanded ? "Hide the full log" : "Read the full log"}</u>
      </span>
    </button>
  );
}
