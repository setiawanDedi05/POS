import { Dialog } from './Dialog';

type ConfirmationDialogProps = {
  title: string;
  message: string;
  summary?: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
};

export function ConfirmationDialog({
  title,
  message,
  summary,
  confirmLabel,
  onConfirm,
  onCancel,
  destructive = false,
}: ConfirmationDialogProps) {
  return (
    <Dialog
      title={title}
      message={message}
      summary={summary}
      onDismiss={onCancel}
      actions={[
        { label: 'Batal', variant: 'secondary', onPress: onCancel },
        { label: confirmLabel, variant: destructive ? 'danger' : 'primary', onPress: onConfirm },
      ]}
    />
  );
}
