/* When an overlay (a concern view, a treatment panel, the shared-concern modal) closes, focus goes
   back to the card that opened it, so keyboard users land where they were. After a tap it doesn't:
   the card's focus outline would make it look still selected, as if the close hadn't worked. */
let lastInputWasPointer = false;
addEventListener('pointerdown', () => (lastInputWasPointer = true), true);
addEventListener('keydown', () => (lastInputWasPointer = false), true);

export function returnFocus(card: HTMLElement | null | undefined) {
  if (!card?.isConnected) return;
  if (lastInputWasPointer) (document.activeElement as HTMLElement | null)?.blur();
  else card.focus({ preventScroll: true });
}
