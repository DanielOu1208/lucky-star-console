import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LuckyAgentState = "running" | "approval" | "input" | "failed" | "done" | "idle";

/** What the open thread tells the banner, which sits outside the chat. */
export interface LuckyStage {
  readonly threadRef: ScopedThreadRef | null;
  readonly agent: LuckyAgentState;
  readonly workStartedAt: string | null;
  readonly waitingSince: string | null;
  readonly lastRunMs: number | null;
  readonly place: string;
  readonly hasProject: boolean;
  readonly terminalOpen: boolean;
  readonly toggleTerminal: () => void;
}

export const useLuckyStage = create<{
  stage: LuckyStage | null;
  publish: (stage: LuckyStage | null) => void;
}>()((set) => ({
  stage: null,
  publish: (stage) => set({ stage }),
}));

/** Whether the right column is folded to its strip. Remembered on this device. */
export const useLuckySideStore = create<{ folded: boolean; toggle: () => void }>()(
  persist(
    (set) => ({
      folded: false,
      toggle: () => set((state) => ({ folded: !state.folded })),
    }),
    { name: "t3code:lucky:side", version: 1 },
  ),
);
