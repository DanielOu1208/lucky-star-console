import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { shortCommand } from "./luckySteps";
import {
  formatSubagentDisplayTitle,
  subagentCardDetail,
  subagentDetailPreview,
} from "@t3tools/client-runtime/state/subagent-display";
import { promptTitle, type RuntimeSubagent } from "@t3tools/client-runtime/state/subagentRuntime";
import {
  deriveThreadSubagentsOverview,
  type ThreadSubagentOverviewRow,
} from "@t3tools/client-runtime/state/thread-subagents";
import { subagentRequest, threadFamilyRead } from "@t3tools/client-runtime/state/threads";
import type { RunId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { OrchestrationV2PendingBackgroundTask } from "@t3tools/contracts/orchestrationV2";
import { threadKey } from "@t3tools/client-runtime/state/entities";
import { useNavigate } from "@tanstack/react-router";
import * as DateTime from "effect/DateTime";
import { useState, type ReactNode } from "react";

import { AgentElapsed } from "../components/chat/AgentElapsed";
import { toSubagentElapsedInput } from "../components/chat/threadSubagentsPanel.logic";
import { useOpenThreadFamily } from "../components/ThreadRouteView";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { useSideThreadTrigger } from "../hooks/useSideThreadTrigger";
import { openSideThread } from "../lib/sideChatPane";
import { cn } from "../lib/utils";
import { useRightPanelStore } from "../rightPanelStore";
import type { TaskListPlan } from "../session-logic";
import {
  useDescendantSubagentShells,
  useHiddenThreadKeys,
  useQuietThreadProjection,
  useReopenedRemoteTasks,
} from "../state/entities";
import { threadFamilies } from "../state/threads";
import { textDirection } from "../textDirection";
import { buildThreadRouteParams } from "../threadRoutes";
import { formatThreadNumber } from "./luckyThreadNumbers";

/** Finished agents shown next to the live ones; the Subagents panel lists every one. */
const SETTLED_AGENTS = 6;

type AgentStatus = ThreadSubagentOverviewRow["status"] | RuntimeSubagent["status"];
type CellState = "ok" | "run" | "bad" | "off";

function cellOf(status: AgentStatus): CellState {
  if (status === "completed") return "ok";
  if (status === "failed") return "bad";
  return status === "running" ? "run" : "off";
}

function chipOf(status: AgentStatus): { readonly label: string; readonly className: string } {
  switch (status) {
    case "running":
      return { label: "Run", className: "lucky-chip-run" };
    case "completed":
      return { label: "Done", className: "lucky-chip-ok" };
    case "failed":
      return { label: "Fail", className: "lucky-chip-bad" };
    case "cancelled":
    case "interrupted":
      return { label: "Stop", className: "lucky-chip-off" };
    case "idle":
      return { label: "Idle", className: "lucky-chip-off" };
    default:
      return { label: "Wait", className: "lucky-chip-off" };
  }
}

function Section({
  label,
  count,
  action,
  children,
}: {
  readonly label: string;
  readonly count?: string | undefined;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section className="lucky-box" aria-label={label}>
      <h3>
        {label}
        {count === undefined ? null : <span className="lucky-orders-count">{count}</span>}
        {action}
      </h3>
      {children}
    </section>
  );
}

type OpenAgent = (
  id: ThreadId | string | null,
) => ReturnType<ReturnType<typeof useSideThreadTrigger>> | null;

function AgentRow({
  title,
  detail,
  status,
  attention,
  timing,
  depth,
  trigger,
}: {
  readonly title: string;
  readonly detail: string | null;
  readonly status: AgentStatus;
  readonly attention?: string | null;
  readonly timing: Parameters<typeof AgentElapsed>[0]["agent"];
  readonly depth: number;
  readonly trigger: ReturnType<OpenAgent>;
}) {
  const chip = attention ? { label: attention, className: "lucky-chip-bad" } : chipOf(status);
  const body = (
    <>
      <span className="lucky-agent-title" dir={textDirection(title)}>
        {title}
      </span>
      <span className="lucky-agent-time">
        <AgentElapsed agent={timing} compact />
      </span>
      <span className={cn("lucky-chip", chip.className)}>{chip.label}</span>
      {detail === null ? null : (
        <span className="lucky-agent-detail" dir="auto">
          {detail}
        </span>
      )}
    </>
  );
  const props = {
    className: "lucky-agent",
    "data-state": attention ? "bad" : cellOf(status),
    style: { paddingLeft: Math.min(depth, 3) * 14 },
  };
  return (
    <li>
      <SharedTooltipTrigger
        side="left"
        label={title}
        render={
          trigger === null ? <div {...props} /> : <button type="button" {...trigger} {...props} />
        }
      >
        {body}
      </SharedTooltipTrigger>
    </li>
  );
}

function MemberRows({
  members,
  open,
}: {
  readonly members: ReadonlyArray<RuntimeSubagent>;
  readonly open: OpenAgent;
}) {
  return (
    <ol>
      {members.map((member) => (
        <AgentRow
          key={member.id}
          title={member.title}
          detail={member.status === "failed" ? subagentCardDetail(member.error) : null}
          status={member.status}
          timing={member}
          depth={1}
          trigger={open(member.childThreadId)}
        />
      ))}
    </ol>
  );
}

/** One cell per agent of a phase, colored by how it went. */
function PhaseCells({ members }: { readonly members: ReadonlyArray<RuntimeSubagent> }) {
  return (
    <span aria-hidden className="lucky-phase-cells">
      {members.slice(0, 24).map((member) => (
        <span key={member.id} data-state={cellOf(member.status)} />
      ))}
    </span>
  );
}

function WorkflowSection({
  row,
  group,
  open,
}: {
  readonly row: ThreadSubagentOverviewRow;
  readonly group: NonNullable<ThreadSubagentOverviewRow["workflowGroup"]>;
  readonly open: OpenAgent;
}) {
  const [toggled, setToggled] = useState<ReadonlyMap<number, boolean>>(() => new Map());
  const phases = group.phases.filter(
    (phase) => phase.members.length > 0 || phase.state === "pending",
  );
  return (
    <div className="lucky-workflow">
      <ol>
        <AgentRow
          title={formatSubagentDisplayTitle(group.workflow.workflowName ?? group.workflow.title)}
          detail={row.active ? subagentCardDetail(group.workflow.progress) : null}
          status={row.status}
          timing={toSubagentElapsedInput(row)}
          depth={0}
          trigger={open(row.childThreadId)}
        />
      </ol>
      {phases.map((phase, position) => {
        const failed = phase.members.filter((member) => member.status === "failed");
        const choice = toggled.get(phase.index);
        // By itself the running phase shows everyone, and a finished one only what went wrong.
        const members =
          choice === false || (choice === undefined && !row.subtreeActive)
            ? []
            : choice === true || phase.state === "running"
              ? phase.members
              : failed;
        const expanded = members.length > 0;
        return (
          <div key={phase.index}>
            <button
              type="button"
              className="lucky-phase"
              data-state={phase.state}
              aria-expanded={expanded}
              onClick={() =>
                setToggled((current) =>
                  new Map(current).set(phase.index, members.length < phase.members.length),
                )
              }
            >
              <span className="lucky-label">{formatThreadNumber(position + 1)}</span>
              <span className="lucky-phase-title" dir="auto">
                {phase.title}
              </span>
              <PhaseCells members={phase.members} />
              <span className="lucky-phase-count">
                {phase.members.length === 0
                  ? "--"
                  : `${phase.settledCount}/${phase.members.length}`}
              </span>
            </button>
            {expanded ? <MemberRows members={members} open={open} /> : null}
          </div>
        );
      })}
      {group.unphasedMembers.length > 0 ? (
        <MemberRows members={group.unphasedMembers} open={open} />
      ) : null}
    </div>
  );
}

const ATTENTION = { approval: "OK?", user_input: "Ask" } as const;

function agentTitle(row: ThreadSubagentOverviewRow): string {
  const title = [row.childShell?.title, row.subagent?.title].find((value) => value?.trim());
  const prompt = row.subagent?.prompt.trim();
  return formatSubagentDisplayTitle(title ?? (prompt ? promptTitle(prompt) : "Subagent"));
}

function agentDetail(row: ThreadSubagentOverviewRow): string | null {
  if (row.subagent === null || row.status === "completed") return null;
  return subagentCardDetail(subagentDetailPreview(row.subagent));
}

function Agents({
  threadRef,
  runId,
}: {
  readonly threadRef: ScopedThreadRef;
  readonly runId: RunId | null;
}) {
  const { environmentId, threadId } = threadRef;
  const navigate = useNavigate();
  const sideTrigger = useSideThreadTrigger();
  const openPanel = useRightPanelStore((state) => state.open);
  useOpenThreadFamily(threadRef, true);
  const family = threadFamilyRead(useAtomValue(threadFamilies.familyAtom(environmentId, threadId)));
  const projection = useQuietThreadProjection(threadRef)?.projection ?? null;
  const shells = useDescendantSubagentShells(threadRef);
  const hidden = useHiddenThreadKeys();
  const reopened = useReopenedRemoteTasks(threadRef);
  const { rows, totalCount } = deriveThreadSubagentsOverview({
    currentThreadId: threadId,
    projection,
    shells,
    reopenedRemoteTaskIds: reopened,
    isThreadHidden: (id) => hidden.has(threadKey({ environmentId, threadId: id })),
    childShellsComplete: family === "settled",
  });
  if (rows.length === 0) return null;

  const run = projection?.runs.find((candidate) => candidate.id === runId);
  const runStart = run === undefined ? null : DateTime.toEpochMillis(run.requestedAt);
  const isLive = (row: ThreadSubagentOverviewRow) => row.active || row.subtreeActive;
  // An agent woken again in a later turn keeps its record's first run, so its start decides.
  const isCurrent = (row: ThreadSubagentOverviewRow) =>
    isLive(row) ||
    (runStart !== null &&
      row.startedAt !== null &&
      DateTime.toEpochMillis(row.startedAt) >= runStart);
  const current = rows.filter(isCurrent);
  const workflows = current.filter((row) => row.workflowGroup !== null);
  const agents = current.filter((row) => row.workflowGroup === null);
  const settled = agents.filter((row) => !isLive(row)).slice(0, SETTLED_AGENTS);
  const listed = agents.filter((row) => isLive(row) || settled.includes(row));
  const live = agents.filter((row) => row.active).length;

  const open: OpenAgent = (id) =>
    id === null
      ? null
      : sideTrigger((intent) =>
          openSideThread({
            threadRef: scopeThreadRef(environmentId, id as ThreadId),
            panelRef: threadRef,
            intent,
            navigate: (ref) =>
              void navigate({
                to: "/$environmentId/$threadId",
                params: buildThreadRouteParams(ref),
              }),
          }),
        );
  const all = (
    <button
      type="button"
      className="lucky-orders-all"
      onClick={() => openPanel(threadRef, "subagents")}
    >
      All {totalCount}
    </button>
  );

  return (
    <>
      {workflows.length === 0 ? null : (
        <Section label="Workflow" action={agents.length === 0 ? all : undefined}>
          {workflows.map((row) =>
            row.workflowGroup === null ? null : (
              <WorkflowSection key={row.key} row={row} group={row.workflowGroup} open={open} />
            ),
          )}
        </Section>
      )}
      {agents.length === 0 && workflows.length > 0 ? null : (
        <Section
          label="Subagents"
          count={
            agents.length === 0
              ? "None this turn"
              : live > 0
                ? `${live} live`
                : `${agents.length} this turn`
          }
          action={all}
        >
          {listed.length === 0 ? null : (
            <ol>
              {listed.map((row) => {
                const request = row.childShell === null ? null : subagentRequest(row.childShell);
                return (
                  <AgentRow
                    key={row.key}
                    title={agentTitle(row)}
                    detail={agentDetail(row)}
                    status={
                      row.status === "idle" && row.rawSubagent?.parked === true
                        ? "waiting"
                        : row.status
                    }
                    attention={request === null ? null : ATTENTION[request]}
                    timing={toSubagentElapsedInput(row)}
                    depth={row.depth}
                    trigger={open(row.childThreadId)}
                  />
                );
              })}
            </ol>
          )}
        </Section>
      )}
    </>
  );
}

const TASK_KIND: Record<string, string> = { command: "Run", monitor: "Watch" };

function BackgroundJobs({
  jobs,
}: {
  readonly jobs: ReadonlyArray<OrchestrationV2PendingBackgroundTask>;
}) {
  return (
    <Section label="Background" count={`${jobs.length} live`}>
      <ol>
        {jobs.map((job) => {
          const command = "command" in job ? job.command : undefined;
          const title =
            job.description?.trim() || (command ? shortCommand(command) : "Background job");
          return (
            <li key={job.taskId} className="lucky-job">
              <SharedTooltipTrigger
                side="left"
                label={title}
                render={<span className="lucky-agent-title" dir="auto" />}
              >
                {title}
              </SharedTooltipTrigger>
              <span className="lucky-chip lucky-chip-run">{TASK_KIND[job.kind] ?? "Run"}</span>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

const STEP_STATE = {
  completed: { label: "Done", className: "lucky-chip-ok" },
  running: { label: "Run", className: "lucky-chip-run" },
  pending: { label: "Wait", className: "lucky-chip-off" },
} as const;

function TaskOrders({ plan }: { readonly plan: TaskListPlan }) {
  const done = plan.steps.filter((step) => step.status === "completed").length;
  return (
    <Section label="To do" count={`${done}/${plan.steps.length}`}>
      <ol>
        {plan.steps.map((step, index) => (
          <li key={step.id} className="lucky-task" data-state={step.status}>
            <span className="lucky-label">{formatThreadNumber(index + 1)}</span>
            <span className="min-w-0 wrap-anywhere" dir={textDirection(step.text)}>
              {step.text}
            </span>
            <span className={cn("lucky-chip", STEP_STATE[step.status].className)}>
              {STEP_STATE[step.status].label}
            </span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Who else is working and what is left to do. */
export function LuckyOperations({
  threadRef,
  runId,
  plan,
  background,
}: {
  readonly threadRef: ScopedThreadRef | null;
  readonly runId: RunId | null;
  readonly plan: TaskListPlan | null;
  readonly background: ReadonlyArray<OrchestrationV2PendingBackgroundTask>;
}) {
  const jobs = background.filter((task) => task.kind !== "subagent");
  return (
    <div className="lucky-operations">
      {threadRef === null ? null : (
        <Agents key={threadRef.threadId} threadRef={threadRef} runId={runId} />
      )}
      {jobs.length === 0 ? null : <BackgroundJobs jobs={jobs} />}
      {plan === null ? null : <TaskOrders plan={plan} />}
    </div>
  );
}
