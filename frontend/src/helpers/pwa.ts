import { useSyncExternalStore } from 'react';

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void> };

const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000;

let installPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setInstallPrompt(event: BeforeInstallPromptEvent | null) {
  installPrompt = event;
  listeners.forEach((listener) => listener());
}

// The browser fires this once, early, so it is caught before an app loads.
window.addEventListener('beforeinstallprompt', (event) => {
  // Keeps the browser's own banner away, the menus offer installing instead.
  event.preventDefault();
  setInstallPrompt(event as BeforeInstallPromptEvent);
});
window.addEventListener('appinstalled', () => setInstallPrompt(null));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // Safari on iOS
    ('standalone' in navigator && navigator.standalone === true)
  );
}

export function useCanInstall() {
  return useSyncExternalStore(subscribe, () => installPrompt !== null);
}

export function setAppBadge(count: number) {
  if (!('setAppBadge' in navigator)) return;
  // Browsers may refuse it, e.g. outside an installed app; nothing to do then.
  (count ? navigator.setAppBadge(count) : navigator.clearAppBadge()).catch(
    () => {},
  );
}

// Tabs of the admin stay open for days.
export function checkForUpdates(registration?: ServiceWorkerRegistration) {
  if (!registration) return;
  // Offline the check fails; the next one tries again.
  setInterval(
    () => registration.update().catch(() => {}),
    UPDATE_CHECK_INTERVAL,
  );
}

// Not `ready`, which never settles where service workers are blocked.
export async function getPushManager() {
  return (await navigator.serviceWorker?.getRegistration())?.pushManager;
}

export async function promptInstall() {
  const event = installPrompt;
  // A prompt can only be shown once.
  setInstallPrompt(null);
  await event?.prompt();
}
