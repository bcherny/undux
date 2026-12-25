import { describe, expect, test } from '@jest/globals'
import { createStore, withReduxDevtools } from '../src'

describe('withReduxDevtools', () => {
  test('returns the store when window is missing', () => {
    const store = createStore({ foo: 'bar' })
    const descriptor = Object.getOwnPropertyDescriptor(global, 'window')
    // jsdom always defines window; SSR does not.
    delete (global as { window?: unknown }).window
    try {
      expect(() => withReduxDevtools(store)).not.toThrow()
      expect(withReduxDevtools(store).get('foo')).toBe('bar')
    } finally {
      if (descriptor) {
        Object.defineProperty(global, 'window', descriptor)
      }
    }
  })
})
