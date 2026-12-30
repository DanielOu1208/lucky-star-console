import { useAtomValue } from "@effect/atom-react";
import { resolveProvidersForCwd } from "@t3tools/client-runtime/providerSkills";
import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import type { EnvironmentId, RunId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { OrchestrationV2PendingBackgroundTask } from "@t3tools/contracts/orchestrationV2";
import type { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import type { UsageLimitSourceSnapshots } from "@t3tools/contracts/providerUsageLimits";
import type { PullRequestChecksState } from "@t3tools/contracts/pullRequest";
import { formatModelSlugName } from "@t3tools/shared/model";
import { useEffect } from "react";

import { limitReading } from "../components/chat/ThreadDetailsUsage";
import { resolveThreadDetailsLimits } from "../components/chat/ThreadDetailsUsage.logic";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { useNowMinute } from "../hooks/useNowMinute";
import { useNowSecond } from "../hooks/useNowSecond";
import { useClientSettings } from "../hooks/useSettings";
import { useOwnerWindow } from "../lib/ownerWindow";
import type { TaskListPlan } from "../session-logic";
import { useQuietThreadVisibleTurnItems } from "../state/entities";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "../state/server";
import { GIRL_NAME, GIRLS, verbWords, type Girl, type Mood } from "./girls";
import { deriveLuckyActivity, type LuckyActivity } from "./luckyActivity";
import { LuckyGirl } from "./LuckyGirl";
import { LuckyOperations } from "./LuckyOperations";
import { useLuckySideStore, type LuckyAgentState } from "./luckyStage";
import { shortTime } from "./luckyTime";

export interface LuckySideProps {
  readonly environmentId: EnvironmentId;
  readonly threadRef: ScopedThreadRef | null;
  readonly runId: RunId | null;
  readonly host: string | null;
  readonly changedFiles: number;
  readonly pullRequest: {
    readonly number: number;
    readonly checks: PullRequestChecksState | null;
  } | null;
  readonly agent: LuckyAgentState;
  readonly plan: TaskListPlan | null;
  readonly background: ReadonlyArray<OrchestrationV2PendingBackgroundTask>;
  readonly contextWindow: ContextWindowSnapshot | null;
  readonly providerInstanceId: ProviderInstanceId | null;
  readonly model: string | null;
  readonly sources: UsageLimitSourceSnapshots;
  readonly cwd: string | null;
  /** The right panel is open, which leaves room for the strip only. */
  readonly crowded: boolean;
}

const SILENT_AFTER_SECONDS = 120;
const COUNT_WORDS: Record<Girl, readonly [one: string, many: string]> = {
  konata: ["run", "runs"],
  kagami: ["edit", "edits"],
  miyuki: ["lookup", "lookups"],
  tsukasa: ["update", "updates"],
};

interface Presence {
  readonly mood: Mood;
  readonly status: string;
  readonly active: boolean;
}

function presenceOf(girl: Girl, agent: LuckyAgentState, activity: LuckyActivity): Presence {
  if (agent === "approval" && girl === "kagami") {
    return { mood: "cross", status: "Waiting for your answer", active: true };
  }
  if (agent === "input" && girl === "tsukasa") {
    return { mood: "cross", status: "Has a question for you", active: true };
  }
  const steps = activity.steps[girl];
  if (agent === "running" && activity.girl === girl) {
    const step = activity.open.at(-1);
    const verb = step?.verb ?? activity.verb ?? "THINK";
    return {
      mood: "on",
      status:
        step === undefined ? verbWords(verb, true) : `${verbWords(verb, true)} ${step.target}`,
      active: true,
    };
  }
  if (steps.length === 0) return { mood: "sleep", status: "Away", active: false };
  const failed = steps.filter((state) => state === "failed").length;
  const stopped = steps.filter((state) => state === "stopped").length;
  const words = COUNT_WORDS[girl][steps.length === 1 ? 0 : 1];
  return {
    mood: failed > 0 ? "cross" : agent === "done" ? "happy" : "on",
    status: `${steps.length} ${words}${failed === 0 ? "" : `, ${failed} failed`}${stopped === 0 ? "" : `, ${stopped} stopped`}`,
    active: false,
  };
}

/** Its own component, so the clock ticks only while a turn runs. */
function LiveTime({ since }: { readonly since: number }) {
  const seconds = Math.max(0, Math.floor((useNowSecond() - since) / 1000));
  return (
    <span className="lucky-who-time">
      {seconds >= SILENT_AFTER_SECONDS ? "quiet " : ""}
      {shortTime(seconds)}
    </span>
  );
}

function WhosOnline({
  agent,
  activity,
  onFold,
}: {
  readonly agent: LuckyAgentState;
  readonly activity: LuckyActivity;
  readonly onFold: () => void;
}) {
  return (
    <section className="lucky-box" aria-label="Who's online">
      <h3>
        Who&apos;s online
        <SharedTooltipTrigger
          label="Shrink this column (⌘⇧M)"
          render={
            <button
              type="button"
              className="lucky-fold"
              onClick={onFold}
              aria-label="Shrink this column"
            />
          }
        >
          _
        </SharedTooltipTrigger>
      </h3>
      <ul className="lucky-who">
        {GIRLS.map((girl) => {
          const { mood, status, active } = presenceOf(girl, agent, activity);
          return (
            <li key={girl} data-active={active ? "" : undefined}>
              <LuckyGirl girl={girl} mood={mood} />
              <b>
                {GIRL_NAME[girl]}
                {active && agent === "running" && activity.since !== null ? (
                  <LiveTime since={activity.since} />
                ) : null}
              </b>
              <SharedTooltipTrigger side="left" label={status} render={<span />}>
                {status}
              </SharedTooltipTrigger>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Gauge({
  label,
  value,
  alarm,
}: {
  readonly label: string;
  readonly value: number | null;
  readonly alarm: boolean;
}) {
  return (
    <div className="lucky-gauge" data-alarm={alarm ? "" : undefined}>
      <span>
        <span>{label}</span>
        <b>{value === null ? "--" : `${value}%`}</b>
      </span>
      <i aria-hidden>
        <i style={{ width: `${value ?? 0}%` }} />
      </i>
    </div>
  );
}

function windowLabel(kind: string, label: string): string {
  if (kind === "session") return "5-hour limit";
  if (kind === "weekly" && /^(weekly|week|7.?day|all models)/i.test(label)) return "Weekly limit";
  return label;
}

function DiskSpace({
  environmentId,
  providerInstanceId,
  model,
  sources,
  cwd,
  contextWindow,
}: Pick<
  LuckySideProps,
  "environmentId" | "providerInstanceId" | "model" | "sources" | "cwd" | "contextWindow"
>) {
  const providers = resolveProvidersForCwd(
    useAtomValue(serverEnvironment.providersValueAtom(environmentId)) ?? EMPTY_SERVER_PROVIDERS,
    cwd,
  );
  const showUsed = useClientSettings((settings) => settings.usageLimitsShowUsed);
  const now = Date.parse(`${useNowMinute()}:00Z`);
  const limits = resolveThreadDetailsLimits(providerInstanceId, model, providers, sources, now);
  const windows =
    limits === null ? [] : limits.kind === "pool" ? limits.windows : limits.limits.windows;
  const context = contextWindow?.usedPercentage ?? null;
  return (
    <section className="lucky-box" aria-label="Disk space">
      <h3>Disk space</h3>
      <div className="lucky-gauges">
        <Gauge
          label="Context used"
          value={context === null ? null : Math.round(Math.min(100, Math.max(0, context)))}
          alarm={context !== null && context >= 85}
        />
        {windows.slice(0, 3).map((window) => {
          const reading = limitReading(window, now, showUsed);
          return (
            <Gauge
              key={`${window.kind}:${window.id}`}
              label={`${windowLabel(window.kind, window.label)} ${showUsed ? "used" : "left"}`}
              value={reading.displayed}
              alarm={reading.tone === "error"}
            />
          );
        })}
      </div>
    </section>
  );
}

const CHECKS: Record<PullRequestChecksState, string> = {
  passing: "Checks pass",
  failing: "Checks fail",
  pending: "Checks run",
};

/** The little link banners at the bottom of every fansite, showing facts about this thread. */
function Badges({
  model,
  host,
  changedFiles,
  pullRequest,
}: Pick<LuckySideProps, "model" | "host" | "changedFiles" | "pullRequest">) {
  return (
    <div className="lucky-badges">
      {model === null ? null : (
        <span data-kind="model">
          Powered by
          <b>{formatModelSlugName(model)}</b>
        </span>
      )}
      {host === null ? null : (
        <span data-kind="host">
          Hosted on
          <b>{host}</b>
        </span>
      )}
      <span data-kind="files">
        <b>{changedFiles}</b>
        {changedFiles === 1 ? "file changed" : "files changed"}
      </span>
      <span data-kind="pr" data-checks={pullRequest?.checks ?? undefined}>
        {pullRequest === null ? (
          <>
            No pull
            <b>request yet</b>
          </>
        ) : (
          <>
            <b>PR #{pullRequest.number}</b>
            {pullRequest.checks === null ? "Linked" : CHECKS[pullRequest.checks]}
          </>
        )}
      </span>
    </div>
  );
}

export function LuckySide(props: LuckySideProps) {
  const folded = useLuckySideStore((state) => state.folded) || props.crowded;
  const toggle = useLuckySideStore((state) => state.toggle);
  const view = useOwnerWindow();
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- window keydown listener that folds the column on its shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || !event.shiftKey || event.altKey || event.code !== "KeyM") return;
      if (event.metaKey === event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      toggle();
    };
    view.addEventListener("keydown", onKeyDown, true);
    return () => view.removeEventListener("keydown", onKeyDown, true);
  }, [toggle, view]);
  const { agent } = props;
  const activity = deriveLuckyActivity(
    useQuietThreadVisibleTurnItems(props.threadRef),
    props.runId,
  );
  return (
    <aside aria-label="Who's online" className="lucky-side" data-folded={folded ? "" : undefined}>
      <SharedTooltipTrigger
        side="left"
        label="Show this column (⌘⇧M)"
        render={
          <button
            type="button"
            className="lucky-strip"
            onClick={toggle}
            disabled={props.crowded}
            aria-label="Show who's online"
          />
        }
      >
        {GIRLS.map((girl) => {
          const { mood, active } = presenceOf(girl, agent, activity);
          return (
            <span key={girl} data-active={active ? "" : undefined}>
              <LuckyGirl girl={girl} mood={mood} />
            </span>
          );
        })}
      </SharedTooltipTrigger>
      <div className="lucky-side-body">
        <WhosOnline agent={agent} activity={activity} onFold={toggle} />
        <LuckyOperations
          threadRef={props.threadRef}
          runId={props.runId}
          plan={props.plan}
          background={props.background}
        />
        <DiskSpace
          environmentId={props.environmentId}
          providerInstanceId={props.providerInstanceId}
          model={props.model}
          sources={props.sources}
          cwd={props.cwd}
          contextWindow={props.contextWindow}
        />
        <Badges
          model={props.model}
          host={props.host}
          changedFiles={props.changedFiles}
          pullRequest={props.pullRequest}
        />
      </div>
    </aside>
  );
}
