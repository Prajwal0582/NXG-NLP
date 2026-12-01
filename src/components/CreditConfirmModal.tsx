import CreditMilestoneModal from "./CreditMilestoneModal";

interface CreditConfirmModalProps {
  credits: number;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Credit confirm before a prompt is charged (Figma 4.3 / 02) — same modal as 4.2 / 03. */
export default function CreditConfirmModal({ credits, onConfirm, onCancel }: CreditConfirmModalProps) {
  return <CreditMilestoneModal freePromptsTotal={20} credits={credits} onContinue={onConfirm} onDismiss={onCancel} />;
}
