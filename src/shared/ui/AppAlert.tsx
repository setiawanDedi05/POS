import { useSyncExternalStore } from 'react';
import type { AlertButton, AlertOptions } from 'react-native';
import { Dialog, type DialogAction } from './Dialog';

type Request = { title: string; message?: string; buttons: AlertButton[]; options?: AlertOptions };
let queue: Request[] = [];
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function current() {
  return queue[0];
}
export const AppAlert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
    queue = [
      ...queue,
      { title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }], options },
    ];
    notify();
  },
};
export function DialogHost() {
  const request = useSyncExternalStore(subscribe, current, current);
  if (!request) {
    return null;
  }
  function respond(button?: AlertButton) {
    if (current() !== request) {
      return;
    }
    queue = queue.slice(1);
    notify();
    if (button) {
      button.onPress?.();
    } else {
      request?.options?.onDismiss?.();
    }
  }
  let primaryIndex = -1;
  request.buttons.forEach((button, index) => {
    if (button.style !== 'cancel') {
      primaryIndex = index;
    }
  });
  return (
    <Dialog
      title={request.title}
      message={request.message}
      onDismiss={request.options?.cancelable ? () => respond() : undefined}
      actions={request.buttons.map<DialogAction>((button, index) => ({
        label: button.text ?? 'OK',
        variant:
          button.style === 'destructive'
            ? 'danger'
            : button.style === 'cancel' || index !== primaryIndex
              ? 'secondary'
              : 'primary',
        onPress: () => respond(button),
      }))}
    />
  );
}
