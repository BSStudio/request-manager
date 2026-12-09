import { useCallback } from 'react';

import { useRegisterSW } from 'virtual:pwa-register/react';

import { checkForUpdates } from 'helpers/pwa';

// Registers the service worker. A new deploy waits until the user reloads
// through update(), so an open page never mixes two versions.
export function useAppUpdate() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registration) => checkForUpdates(registration),
  });

  const update = useCallback(
    () => updateServiceWorker(true),
    [updateServiceWorker],
  );

  return { needRefresh, update };
}
