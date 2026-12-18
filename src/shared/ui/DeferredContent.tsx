import { useEffect, useState, type ReactNode } from 'react';
import { afterPaint } from '../domain/afterPaint';
import { LoadingState } from './LoadingState';

type DeferredContentProps = {
  children: ReactNode;
  label: string;
  fallback?: ReactNode;
};

export function DeferredContent({ children, label, fallback }: DeferredContentProps) {
  const [ready, setReady] = useState(false);
  useEffect(
    () => afterPaint(() => setReady(true), requestAnimationFrame, cancelAnimationFrame),
    [],
  );
  return ready ? children : (fallback ?? <LoadingState label={label} />);
}
