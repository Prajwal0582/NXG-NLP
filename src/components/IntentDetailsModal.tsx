import { INTENT_CROSS_SELL_COPY, type IntentCrossSellVariant } from "../data/intentCrossSell";
import { InlineAlert } from "./admin/AdminParts";
import { IntentFeatureChip } from "./IntentFeatureChip";
import { Button, Dialog, PhoneLink } from "./mit/MitParts";

export interface IntentDetailsModalProps {
  variant: IntentCrossSellVariant;
  totalCount: number;
  matchedCount: number | null;
  open: boolean;
  onClose: () => void;
  onAddFeature: () => void;
}

/** Buyer Intent / Purchase Signals details. */
export default function IntentDetailsModal({ variant, totalCount, matchedCount, open, onClose, onAddFeature }: IntentDetailsModalProps) {
  if (!open) return null;
  const copy = INTENT_CROSS_SELL_COPY[variant];
  return (
    <Dialog
      chip={<IntentFeatureChip label={copy.featureName} />}
      title={copy.modalTitle}
      subtitle={copy.modalSupporting}
      width="max-w-[640px]"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>{copy.modalSecondaryCta}</Button>
          <Button primary onClick={onAddFeature}>{copy.modalPrimaryCta}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 rounded-lg border border-g-gray-200 bg-g-gray-50 p-4">
        <p className="text-sm font-medium leading-5 text-g-gray-600">Signals found in this list</p>
        {matchedCount && totalCount > 0 ? (
          <>
            <div className="flex flex-col gap-1">
              <p className="text-[30px] font-semibold leading-[38px] text-g-gray-800">{matchedCount.toLocaleString()}</p>
              <p className="text-sm leading-5 text-g-gray-600">
                of {totalCount.toLocaleString()} {copy.entityPlural} {copy.modalInsightDescriptor}
              </p>
            </div>
            <p className="border-t border-g-gray-200 pt-4 text-sm leading-5 text-g-gray-600">{copy.modalExplanation}</p>
          </>
        ) : (
          <p className="text-sm leading-5 text-g-gray-600">{copy.cardDescriptionFallback}</p>
        )}
      </div>
      <InlineAlert tone="blue">
        {copy.modalAddonStatement} {copy.modalAdvisorLead} <PhoneLink />
      </InlineAlert>
    </Dialog>
  );
}
