import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useNavigate } from "@tanstack/react-router";

import { useQuietThreadShells } from "../state/entities";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { buildThreadRouteParams } from "../threadRoutes";
import { useLuckyThreadNumbers } from "./luckyThreadNumbers";

/** The notice over the chat while a different thread waits for the user. */
export function LuckyAlertBanner({
  currentThreadKey,
}: {
  readonly currentThreadKey: string | null;
}) {
  const navigate = useNavigate();
  const numbers = useLuckyThreadNumbers((state) => state.numbers);
  const waiting = useQuietThreadShells(true)
    .filter((thread) => thread.hasPendingApprovals || thread.hasPendingUserInput)
    .map((thread) => ({
      ref: scopeThreadRef(thread.environmentId, thread.id) satisfies ScopedThreadRef,
      approval: thread.hasPendingApprovals,
      title: thread.title,
      number: numbers.get(scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))),
    }))
    // Only listed threads: a settled or filtered one has no row to point at.
    .filter(
      (thread) => thread.number !== undefined && scopedThreadKey(thread.ref) !== currentThreadKey,
    )
    .toSorted((a, b) => (a.number ?? 0) - (b.number ?? 0));
  const first = waiting[0];
  if (first === undefined) return null;
  return (
    <SharedTooltipTrigger
      side="bottom"
      label={first.title}
      render={
        <button
          type="button"
          className="lucky-alert"
          onClick={() =>
            void navigate({
              to: "/$environmentId/$threadId",
              params: buildThreadRouteParams(first.ref),
            })
          }
        />
      }
    >
      <b>★ NEW!</b>
      <u dir="auto">{first.title}</u>
      <span>
        {first.approval ? "needs your approval" : "has a question for you"}
        {waiting.length > 1 ? `, and ${waiting.length - 1} more` : ""}
      </span>
    </SharedTooltipTrigger>
  );
}
