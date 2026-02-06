import { vi } from 'vitest';

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  clear: vi.fn(),
  removeItem: vi.fn(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock WebSocket
class MockWebSocket {
  readyState = 1;
  send = vi.fn();
  close = vi.fn();
  onopen: ((() => void) | null) = null;
  onclose: ((() => void) | null) = null;
  onerror: ((() => void) | null) = null;
  onmessage: (((event: { data: string }) => void) | null) = null;
}

globalThis.WebSocket = MockWebSocket as any;
