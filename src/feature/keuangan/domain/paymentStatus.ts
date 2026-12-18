import type { Payment } from '../../../shared/domain/types';

export function paymentStatus(payment: Payment) {
  if (payment.cancelled_at) {
    return 'Dibatalkan';
  }
  if (!payment.remaining) {
    return 'Dikembalikan penuh';
  }
  if (payment.remaining < payment.amount) {
    return 'Dikembalikan sebagian';
  }
  return 'Tercatat';
}
