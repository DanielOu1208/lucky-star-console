import type { SidebarTopStatusKind } from "../components/Sidebar.logic";

type TopStatusIconKind = SidebarTopStatusKind | "action" | "connection" | "goal";
export type LuckyRowTone = "hold" | "run" | "ok" | "off";

const TONE: Partial<Record<TopStatusIconKind, LuckyRowTone>> = {
  approval: "hold",
  input: "hold",
  action: "hold",
  request: "hold",
  failed: "hold",
  limited: "hold",
  working: "run",
  goal: "run",
  done: "ok",
  woke: "ok",
};

const SHORT: Partial<Record<TopStatusIconKind, string>> = {
  approval: "Needs you!",
  input: "Asks you!",
  action: "Asks you!",
  request: "Asks you!",
  failed: "Error",
  limited: "Limit",
  working: "Updating",
  goal: "Updating",
  waiting: "Waiting",
  done: "NEW!",
  woke: "Woke",
};

export function luckyRowTone(icon: TopStatusIconKind | undefined): LuckyRowTone {
  return (icon === undefined ? undefined : TONE[icon]) ?? "off";
}

/** The label at the end of a thread row. The row label carries the full status. */
export function LuckyStatusChip({
  icon,
  label,
}: {
  readonly icon: TopStatusIconKind;
  readonly label: string;
}) {
  return (
    <span className="lucky-row-chip" data-tone={luckyRowTone(icon)}>
      {SHORT[icon] ?? label}
    </span>
  );
}
