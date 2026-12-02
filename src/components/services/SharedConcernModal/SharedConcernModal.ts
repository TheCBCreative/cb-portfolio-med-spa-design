/* SharedConcernModal behavior. */
import { returnFocus } from '../../../lib/interaction/return-focus';

import { canFlip, flipOpen, flipClose } from '../../../lib/interaction/page-flip';

let opener: HTMLElement | null = null;

function tileOf(el: HTMLElement | null): HTMLElement | null {
  return el?.closest<HTMLElement>('.tile, li') ?? el;
}

function closeDialog(dialog: HTMLDialogElement) {
  const tile = tileOf(opener);
  if (!canFlip() || !tile?.isConnected) return dialog.close();
  tile.style.visibility = '';
  flipClose(
    dialog,
    tile,
    () => dialog.close(),
    () => (tile.style.visibility = ''),
  );
}

/* Show the scroll cue only while there is more below. */
function updateHint(dialog: HTMLDialogElement) {
  const hint = dialog.querySelector<HTMLElement>(':scope > .shared-concern-modal-hint');
  if (!hint) return;
  hint.classList.toggle('is-end', dialog.scrollHeight - dialog.scrollTop - dialog.clientHeight <= 32);
}

function dialogFor(slug: string) {
  return document.getElementById(`shared-concern-modal-${slug}`) as HTMLDialogElement | null;
}

function open(slug: string, from: HTMLElement | null) {
  const dialog = dialogFor(slug);
  if (!dialog || dialog.open) return false;
  opener = from;
  const tile = tileOf(from);
  if (canFlip() && tile?.isConnected && from) {
    flipOpen(
      tile,
      dialog,
      () => {
        dialog.showModal();
        dialog.scrollTop = 0;
        updateHint(dialog);
      },
      (h) => (tile.style.visibility = h ? 'hidden' : ''),
    );
    return true;
  }
  dialog.showModal();
  dialog.scrollTop = 0;
  updateHint(dialog);
  return true;
}

// Scroll doesn't bubble, so listen in the capture phase for any shared-concern modal scrolling.
document.addEventListener(
  'scroll',
  (ev) => {
    if (ev.target instanceof HTMLDialogElement && ev.target.hasAttribute('data-shared-concern-modal'))
      updateHint(ev.target);
  },
  { capture: true, passive: true },
);
// Window resizes and late-loading card images both change how much is below the fold.
const syncOpen = () =>
  document.querySelectorAll<HTMLDialogElement>('dialog[data-shared-concern-modal][open]').forEach(updateHint);
addEventListener('resize', syncOpen);
document.addEventListener('load', (ev) => ev.target instanceof HTMLImageElement && syncOpen(), true);

document.addEventListener(
  'click',
  (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    const trigger = target.closest<HTMLElement>('[data-shared-concern]');
    if (trigger && open(trigger.dataset.sharedConcern ?? '', trigger)) {
      ev.preventDefault();
      return;
    }

    const dialog = target.closest<HTMLDialogElement>('dialog[data-shared-concern-modal]');
    if (target.closest('[data-shared-concern-modal-close]') && dialog) {
      closeDialog(dialog);
    } else if (target instanceof HTMLDialogElement && target.hasAttribute('data-shared-concern-modal')) {
      // A click on the backdrop lands on the dialog element itself.
      closeDialog(target);
    }
  },
  true,
);

document.addEventListener('shared-concern:open', (ev) => {
  const slug = (ev as CustomEvent<string>).detail;
  open(slug, document.activeElement as HTMLElement | null);
});

document.addEventListener(
  'close',
  (ev) => {
    if (!(ev.target instanceof HTMLDialogElement) || !ev.target.hasAttribute('data-shared-concern-modal')) return;
    const t = tileOf(opener);
    if (t) t.style.visibility = '';
    returnFocus(opener);
    opener = null;
  },
  true,
);
