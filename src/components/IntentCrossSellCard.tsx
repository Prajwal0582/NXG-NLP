import { INTENT_CROSS_SELL_COPY, type IntentCrossSellVariant } from "../data/intentCrossSell";
import { IntentFeatureChip } from "./IntentFeatureChip";
import { RecommendationBanner } from "./mit/MitParts";

export interface IntentCrossSellCardProps {
  variant: IntentCrossSellVariant;
  totalCount: number;
  matchedCount: number | null;
  onLearnMore: () => void;
  onDismiss: () => void;
}

/** Manual Search results: Buyer Intent (Business) / Purchase Signals (Consumer) add-on. Purple = add-on, as in Filters and checkout. */
export default function IntentCrossSellCard({ variant, totalCount, matchedCount, onLearnMore, onDismiss }: IntentCrossSellCardProps) {
  const copy = INTENT_CROSS_SELL_COPY[variant];
  const text = matchedCount && totalCount > 0 ? copy.cardDescription(matchedCount, totalCount) : null;
  return (
    <RecommendationBanner
      tone="purple"
      title={copy.cardHeadline}
      chip={<IntentFeatureChip label={copy.featureName} />}
      cta={copy.cardCta}
      onCta={onLearnMore}
      onDismiss={onDismiss}
    >
      {text ? (
        <>
          {text.before}
          <span className="font-medium text-g-gray-800">{matchedCount!.toLocaleString()}</span>
          {text.after}
        </>
      ) : (
        copy.cardDescriptionFallback
      )}
    </RecommendationBanner>
  );
}
