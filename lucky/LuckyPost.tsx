import { resolveUserMessagePresentation } from "@t3tools/client-runtime/user-message";
import { use, type ReactNode } from "react";

import { TimelineRowCtx, type TimelineRow } from "../components/chat/timelineRowContext";
import { LUCKY_CONSOLE, LUCKY_OPERATOR } from "./console";

const pad = (value: number) => String(value).padStart(2, "0");

function postDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function authorOf(row: Extract<TimelineRow, { kind: "message" }>): string {
  if (row.message.role !== "user") return "T3 ★";
  const { attribution, guestName } = resolveUserMessagePresentation(row.message);
  if (attribution === "guest") return guestName ?? "Guest";
  if (attribution === "agent") return "Another thread";
  if (attribution === "automation") return "Automation";
  if (attribution === "t3code") return "T3 Code";
  return LUCKY_OPERATOR;
}

/** One message as a bulletin-board post. Your posts carry the turn's number; replies point at it. */
export function LuckyPost({
  row,
  children,
}: {
  readonly row: Extract<TimelineRow, { kind: "message" }>;
  readonly children: ReactNode;
}) {
  const { runs } = use(TimelineRowCtx);
  if (!LUCKY_CONSOLE) return children;
  const mine = row.message.role === "user";
  const runId = row.message.runId ?? row.projectedItem?.item.runId ?? null;
  const number = runId === null ? undefined : runs.find((run) => run.id === runId)?.ordinal;
  return (
    <div
      className="lucky-post"
      data-mine={mine ? "" : undefined}
      data-final={!mine && row.showAssistantMeta ? "" : undefined}
    >
      <div aria-hidden className="lucky-post-head">
        {number === undefined ? null : <span>{mine ? `[${number}]` : `>>${number}`}</span>}
        <span>
          Name: <b>{authorOf(row)}</b>
        </span>
        <time>{postDate(row.message.createdAt)}</time>
      </div>
      {children}
    </div>
  );
}
