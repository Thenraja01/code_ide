const stateStore = new Map();
const STATE_TTL = 10 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [key, value] of stateStore.entries()) {
    if (now > value.expiresAt) {
      stateStore.delete(key);
    }
  }
}, 60_000);

export function storeState(state, extra = {}) {
  stateStore.set(state, { ...extra, expiresAt: Date.now() + STATE_TTL });
}

export function consumeState(state) {
  const entry = stateStore.get(state);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    stateStore.delete(state);
    return null;
  }
  stateStore.delete(state);
  return entry;
}
