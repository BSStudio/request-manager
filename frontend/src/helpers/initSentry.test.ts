import { describe, expect, it } from 'vitest';

import { IGNORED_ERRORS } from 'helpers/initSentry';

// Sentry ignores an error whose message contains one of the strings.
const isIgnored = (message: string) =>
  IGNORED_ERRORS.some((ignored) => message.includes(ignored));

describe('IGNORED_ERRORS', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://felkeres.bsstudio.hu/static/frontend/main-B9qYIPln.js',
    'error loading dynamically imported module: https://felkeres.bsstudio.hu/static/frontend/main-B9qYIPln.js',
    'Importing a module script failed.',
    'Unable to preload CSS for https://felkeres.bsstudio.hu/static/frontend/LightTheme-adx9-Psu.css',
    "The requested module './dates-59v2vswl.js' does not provide an export named 't'",
  ])('ignores a failed download: %s', (message) => {
    expect(isIgnored(message)).toBe(true);
  });

  it('reports other errors', () => {
    expect(
      isIgnored("Cannot read properties of undefined (reading 'title')"),
    ).toBe(false);
  });
});
