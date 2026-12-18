import type { ReactNode } from 'react';
import { DeferredContent } from './DeferredContent';
import { LoadingState } from './LoadingState';
import { Sheet } from './Sheet';

type DeferredSheetProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  payment?: boolean;
};

export function DeferredSheet({ title, onClose, children, payment }: DeferredSheetProps) {
  const label = `Memuat ${title.toLowerCase()}…`;
  return (
    <DeferredContent
      label={label}
      fallback={
        <Sheet title={title} onClose={onClose} payment={payment}>
          <LoadingState label={label} />
        </Sheet>
      }
    >
      {children}
    </DeferredContent>
  );
}
