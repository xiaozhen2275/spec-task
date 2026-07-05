import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  localStorage.clear();
});

// Polyfill crypto.randomUUID for older test environments
if (!('randomUUID' in globalThis.crypto)) {
  Object.defineProperty(globalThis.crypto, 'randomUUID', {
    value: vi.fn(() => `uuid-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`),
  });
}
