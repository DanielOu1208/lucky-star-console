import { useEffect } from "react";

import { useLuckyStage, type LuckyStage } from "./luckyStage";

export function LuckyStagePublisher(props: LuckyStage) {
  const publish = useLuckyStage((state) => state.publish);
  const {
    threadRef,
    agent,
    workStartedAt,
    waitingSince,
    lastRunMs,
    place,
    hasProject,
    terminalOpen,
    toggleTerminal,
  } = props;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- hands the open thread's state to the banner, which renders outside the chat
  useEffect(() => {
    publish({
      threadRef,
      agent,
      workStartedAt,
      waitingSince,
      lastRunMs,
      place,
      hasProject,
      terminalOpen,
      toggleTerminal,
    });
  }, [
    publish,
    threadRef,
    agent,
    workStartedAt,
    waitingSince,
    lastRunMs,
    place,
    hasProject,
    terminalOpen,
    toggleTerminal,
  ]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- clears the banner when the chat closes
  useEffect(() => () => publish(null), [publish]);
  return null;
}
