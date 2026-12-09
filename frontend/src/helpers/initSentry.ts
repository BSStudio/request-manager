import {
  addEventProcessor,
  init,
  reactRouterBrowserTracingIntegration,
} from '@sentry/react';
import {
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from 'react-router';

import { getUserId, hasSession } from 'helpers/LocalStorageHelper';

// Failed downloads of the app's own files: a flaky network, or scanners
// probing random URLs. Sentry ignores messages containing any of these.
export const IGNORED_ERRORS = [
  // Chrome, Firefox and Safari
  'Failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'Importing a module script failed',
  // Vite
  'Unable to preload CSS',
  // Seen only on the URLs scanners probe.
  'does not provide an export named',
];

const privateHeaders = {
  deny: ['forwarded', '-ip', 'remote-', 'via', '-user'],
};

export function initSentry(app: 'admin' | 'site') {
  if (!import.meta.env.PROD) return;
  init({
    dataCollection: {
      cookies: false,
      databaseQueryData: false,
      genAI: { inputs: false, outputs: false },
      graphQL: { document: false, variables: false },
      httpBodies: [],
      httpHeaders: {
        request: privateHeaders,
        response: privateHeaders,
      },
      urlQueryParams: false,
      userInfo: false,
    },
    dsn: import.meta.env.VITE_SENTRY_URL,
    ignoreErrors: IGNORED_ERRORS,
    initialScope: { tags: { app } },
    integrations: (defaults) => [
      // A session on every page load would make the backend call Sentry each
      // time, for release health we do not use.
      ...defaults.filter(({ name }) => name !== 'BrowserSession'),
      reactRouterBrowserTracingIntegration({
        createRoutesFromChildren,
        matchRoutes,
        useLocation,
        useNavigationType,
        // INP is named after the element, whose alt text or label can be a name.
        webVitals: { ignore: ['inp'] },
      }),
    ],
    // Clicked elements and visited URLs can carry personal data.
    maxBreadcrumbs: 0,
    tracesSampleRate: 0.3,
    tunnel: '/api/v1/misc/tunnel',
  });
  // Only the ID: personal data stays out of Sentry.
  addEventProcessor((event) =>
    hasSession() ? { ...event, user: { id: getUserId() } } : event,
  );
}
