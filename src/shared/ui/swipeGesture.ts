export function swipeOffset(start: number, dx: number, width: number) {
  return Math.max(-width, Math.min(0, start + dx));
}
export function swipeIsOpen(offset: number, velocity: number, width: number) {
  return velocity < -0.5 || (velocity <= 0.5 && offset < -width / 2);
}
