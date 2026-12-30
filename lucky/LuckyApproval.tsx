import type { RuntimeRequestId } from "@t3tools/contracts/baseSchemas";
import type {
  ProviderApprovalDecision,
  ProviderApprovalOption,
} from "@t3tools/contracts/providerPolicy";

import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { LuckyGirl } from "./LuckyGirl";

export function LuckyApprovalHead({ question }: { readonly question: string }) {
  return (
    <>
      <div aria-hidden className="lucky-ap-head">
        Waiting for the webmaster
      </div>
      <div aria-hidden className="lucky-ap-ask">
        <LuckyGirl girl="kagami" mood="cross" />
        <p>
          <b>Kagami</b> needs your answer
          <span>{question}</span>
        </p>
      </div>
    </>
  );
}

const KEYS: Partial<Record<ProviderApprovalDecision, { word: string; tone: string }>> = {
  accept: { word: "Approve", tone: "ok" },
  acceptForSession: { word: "Always approve", tone: "plain" },
  decline: { word: "Refuse", tone: "bad" },
};
const ORDER: ReadonlyArray<ProviderApprovalDecision> = ["accept", "acceptForSession", "decline"];

export function LuckyApprovalKeys({
  requestId,
  options,
  disabled,
  onRespond,
}: {
  readonly requestId: RuntimeRequestId;
  readonly options: ReadonlyArray<ProviderApprovalOption>;
  readonly disabled: boolean;
  readonly onRespond: (
    requestId: RuntimeRequestId,
    decision: ProviderApprovalDecision,
  ) => Promise<unknown>;
}) {
  return (
    <>
      {ORDER.flatMap((decision) => {
        const option = options.find((candidate) => candidate.decision === decision);
        const key = KEYS[decision];
        if (option === undefined || key === undefined) return [];
        return [
          <SharedTooltipTrigger
            key={decision}
            label={option.warning ?? option.label}
            render={
              <button
                type="button"
                className="lucky-key"
                data-tone={key.tone}
                disabled={disabled}
                aria-label={option.label}
                aria-description={option.warning}
                onClick={() => void onRespond(requestId, decision)}
              />
            }
          >
            {key.word}
          </SharedTooltipTrigger>,
        ];
      })}
    </>
  );
}
