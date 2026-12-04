/* Service worker registration, updates and installation. */
export const VERSION = '0.1.0';

let installEvent = null;

export const canInstall = () => Boolean(installEvent);
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export async function install() {
  const event = installEvent;
  installEvent = null;
  await event.prompt();
}

export function watchInstall(onChange) {
  addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installEvent = event; onChange(); });
  addEventListener('appinstalled', () => { installEvent = null; onChange(); });
}

/* onUpdate(apply) runs when a new version is downloaded and waiting. */
export async function registerServiceWorker(onUpdate) {
  if (!('serviceWorker' in navigator)) return;
  let applying = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (applying) location.reload(); });
  const offer = (worker) => onUpdate(() => { applying = true; worker.postMessage('activate'); });
  try {
    const registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
      });
    });
  } catch (error) {
    console.warn('Offline mode is unavailable:', error);
  }
}
