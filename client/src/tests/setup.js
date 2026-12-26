// setup.js - eseguito prima di ogni file di test (vedi vite.config.js)
// - jest-dom aggiunge controlli come toBeInTheDocument() e toHaveValue()
// - dopo ogni test: smonto i componenti, ripristino fetch e window.confirm e torno all'indirizzo iniziale,
//   così ogni test parte da zero e non dipende da quello prima

import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});
