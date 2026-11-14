// One stack owns background inertness and scroll locking, including overlapping dialogs.
const layers: HTMLElement[] = [];
const original = new Map<HTMLElement, boolean>();
let overflow = '';
let observer: MutationObserver | undefined;

function updateIsolation() {
  const top = layers[layers.length - 1];
  for (const child of Array.from(document.body.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (!original.has(child)) original.set(child, child.inert);
    child.inert = child !== top;
  }
}

export function isTopModal(layer: HTMLElement) { return layers[layers.length - 1] === layer; }

export function isolateModal(layer: HTMLElement) {
  if (!layers.length) {
    overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    observer = new MutationObserver(updateIsolation);
    observer.observe(document.body, { childList: true });
  }
  layers.push(layer);
  updateIsolation();
  return () => {
    const index = layers.indexOf(layer);
    if (index >= 0) layers.splice(index, 1);
    if (layers.length) updateIsolation();
    else {
      observer?.disconnect();
      observer = undefined;
      original.forEach((inert, element) => { element.inert = inert; });
      original.clear();
      document.body.style.overflow = overflow;
    }
  };
}
