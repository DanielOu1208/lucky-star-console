import { useNavigate, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useNowSecond } from "../hooks/useNowSecond";
import { selectActiveRightPanelSurface, useRightPanelStore } from "../rightPanelStore";
import { buildThreadRouteParams } from "../threadRoutes";
import type { Mood } from "./girls";
import { LuckyGirl } from "./LuckyGirl";
import { useLuckyStage, type LuckyStage } from "./luckyStage";
import { useLuckyThreadNumbers } from "./luckyThreadNumbers";

function Digits({ value, before, after }: { value: number; before: string; after: string }) {
  const text = String(Math.min(Math.max(0, Math.floor(value)), 999_999)).padStart(6, "0");
  return (
    <div
      className="lucky-counter"
      role="img"
      aria-label={`${before} ${Math.floor(value)} ${after}`}
    >
      <span aria-hidden>{before}</span>
      <span aria-hidden className="lucky-digits">
        {[...text].map((digit, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- six fixed places
          <b key={index}>{digit}</b>
        ))}
      </span>
      <span aria-hidden>{after}</span>
    </div>
  );
}

function LiveDigits({ since, before }: { since: string; before: string }) {
  const seconds = (useNowSecond() - Date.parse(since)) / 1000;
  return <Digits value={seconds} before={before} after="seconds" />;
}

function Counter({ stage }: { readonly stage: LuckyStage | null }) {
  const threads = useLuckyThreadNumbers((state) => state.numbers.size);
  if (stage?.agent === "running" && stage.workStartedAt !== null) {
    return <LiveDigits since={stage.workStartedAt} before="This turn has taken" />;
  }
  if (stage?.waitingSince != null) {
    return (
      <LiveDigits
        since={stage.waitingSince}
        before={stage.agent === "approval" ? "Kagami has waited" : "Tsukasa has waited"}
      />
    );
  }
  if (stage?.lastRunMs != null) {
    return <Digits value={stage.lastRunMs / 1000} before="The last turn took" after="seconds" />;
  }
  return (
    <Digits value={threads} before="This site has" after={threads === 1 ? "thread" : "threads"} />
  );
}

function NavButton({
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  readonly active?: boolean;
  readonly disabled?: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Nav({ stage }: { readonly stage: LuckyStage | null }) {
  const navigate = useNavigate();
  const inSettings = useLocation({ select: ({ pathname }) => pathname.startsWith("/settings") });
  const ref = stage?.threadRef ?? null;
  const surface = useRightPanelStore((state) =>
    ref === null ? null : (selectActiveRightPanelSurface(state.byThreadKey, ref)?.kind ?? null),
  );
  const blocked = ref === null || stage?.hasProject !== true;
  const panel = (kind: "files" | "diff" | "preview") => {
    if (ref === null) return;
    const store = useRightPanelStore.getState();
    if (surface === kind) store.close(ref);
    else if (kind === "preview") store.openBrowser(ref, null);
    else store.open(ref, kind);
  };
  return (
    <nav className="lucky-nav" aria-label="Site">
      <NavButton
        active={!inSettings && surface === null}
        onClick={() => {
          if (ref === null) void navigate({ to: "/" });
          else {
            useRightPanelStore.getState().close(ref);
            void navigate({ to: "/$environmentId/$threadId", params: buildThreadRouteParams(ref) });
          }
        }}
      >
        BBS
      </NavButton>
      <NavButton active={surface === "files"} disabled={blocked} onClick={() => panel("files")}>
        Files
      </NavButton>
      <NavButton active={surface === "diff"} disabled={blocked} onClick={() => panel("diff")}>
        Diff
      </NavButton>
      <NavButton
        active={stage?.terminalOpen === true}
        disabled={blocked}
        onClick={() => stage?.toggleTerminal()}
      >
        Terminal
      </NavButton>
      <NavButton active={surface === "preview"} disabled={blocked} onClick={() => panel("preview")}>
        Browser
      </NavButton>
      <NavButton active={inSettings} onClick={() => void navigate({ to: "/settings" })}>
        Settings
      </NavButton>
      <span className="lucky-place">{stage?.place}</span>
    </nav>
  );
}

const MOOD: Partial<Record<LuckyStage["agent"], Mood>> = { done: "happy", failed: "cross" };

/** The top of the site: the logo, the four girls, the access counter and the page links. */
export function LuckyBanner() {
  const stage = useLuckyStage((state) => state.stage);
  const mood = (stage && MOOD[stage.agent]) ?? "on";
  return (
    <div className="lucky-top">
      <div className="lucky-banner">
        <div className="lucky-logo" role="img" aria-label="T3 Code">
          <span aria-hidden>T3</span>
          <i aria-hidden />
          <span aria-hidden>Code</span>
        </div>
        <div aria-hidden className="lucky-line-up">
          <LuckyGirl girl="tsukasa" mood={stage?.agent === "input" ? "cross" : mood} />
          <LuckyGirl girl="konata" mood={mood} />
          <LuckyGirl girl="kagami" mood={stage?.agent === "approval" ? "cross" : mood} />
          <LuckyGirl girl="miyuki" mood={mood} />
        </div>
        <Counter stage={stage} />
      </div>
      <Nav stage={stage} />
    </div>
  );
}
