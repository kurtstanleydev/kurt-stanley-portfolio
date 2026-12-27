import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateIntroGate, INTRO_STORAGE_KEY } from '../src/components/intro/introSession.ts';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get: (k) => (map.has(k) ? map.get(k) : null),
    set: (k, v) => map.set(k, v),
    map,
  };
}

test('evaluateIntroGate plays on a fresh tab visit and marks sessionStorage', () => {
  const store = createMemoryStorage();
  const play = evaluateIntroGate({
    pathname: '/',
    search: '',
    reducedMotion: false,
    isReload: false,
    storageGet: store.get,
    storageSet: store.set,
  });
  assert.equal(play, true);
  assert.equal(store.get(INTRO_STORAGE_KEY), '1');
});

test('evaluateIntroGate skips when refreshed in the same tab (sessionStorage set or reload)', () => {
  const store = createMemoryStorage({ [INTRO_STORAGE_KEY]: '1' });
  assert.equal(
    evaluateIntroGate({
      pathname: '/',
      search: '',
      reducedMotion: false,
      isReload: false,
      storageGet: store.get,
      storageSet: store.set,
    }),
    false
  );

  const freshStore = createMemoryStorage();
  assert.equal(
    evaluateIntroGate({
      pathname: '/',
      search: '',
      reducedMotion: false,
      isReload: true,
      storageGet: freshStore.get,
      storageSet: freshStore.set,
    }),
    false
  );
});

test('evaluateIntroGate skips on /kurtaccess and when prefers-reduced-motion is enabled', () => {
  const store = createMemoryStorage();
  assert.equal(
    evaluateIntroGate({
      pathname: '/kurtaccess',
      search: '',
      reducedMotion: false,
      isReload: false,
      storageGet: store.get,
      storageSet: store.set,
    }),
    false
  );

  assert.equal(
    evaluateIntroGate({
      pathname: '/',
      search: '',
      reducedMotion: true,
      isReload: false,
      storageGet: store.get,
      storageSet: store.set,
    }),
    false
  );
});

test('evaluateIntroGate allows ?intro=1 preview override', () => {
  const store = createMemoryStorage({ [INTRO_STORAGE_KEY]: '1' });
  assert.equal(
    evaluateIntroGate({
      pathname: '/',
      search: '?intro=1',
      reducedMotion: false,
      isReload: true,
      storageGet: store.get,
      storageSet: store.set,
    }),
    true
  );
});
