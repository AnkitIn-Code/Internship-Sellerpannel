export const DEFAULT_SETTINGS = Object.freeze({
  storeName: 'Seller workspace',
  storeEmail: 'seller@example.com',
  lowStockThreshold: 10,
  pageSize: 25,
});
const KEY = 'sellerpanel_settings_v1';
const listeners = new Set();

export function validateSettings(value) {
  if (
    !value ||
    typeof value.storeName !== 'string' ||
    !value.storeName.trim() ||
    value.storeName.trim().length > 80
  )
    throw new Error('Store name must contain 1–80 characters.');
  if (
    typeof value.storeEmail !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.storeEmail) ||
    value.storeEmail.length > 254
  )
    throw new Error('Enter a valid store email.');
  if (
    !Number.isInteger(value.lowStockThreshold) ||
    value.lowStockThreshold < 1 ||
    value.lowStockThreshold > 1000000
  )
    throw new Error(
      'Low-stock threshold must be a whole number between 1 and 1,000,000.',
    );
  if (![25, 50, 100].includes(value.pageSize))
    throw new Error('Choose 25, 50, or 100 rows.');
  return {
    storeName: value.storeName.trim(),
    storeEmail: value.storeEmail.trim(),
    lowStockThreshold: value.lowStockThreshold,
    pageSize: value.pageSize,
  };
}

export function readStoredSettings() {
  try {
    const saved = globalThis.localStorage?.getItem(KEY);
    return saved ? validateSettings(JSON.parse(saved)) : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}
let settings = readStoredSettings();
export const getSettings = () => settings;
export const subscribeSettings = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export function saveSettings(value) {
  const next = validateSettings(value);
  // Persist first so a storage failure cannot appear as a successful save.
  globalThis.localStorage.setItem(KEY, JSON.stringify(next));
  settings = next;
  listeners.forEach((listener) => listener());
  return next;
}
export function resetSettings() {
  return saveSettings(DEFAULT_SETTINGS);
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) {
      settings = readStoredSettings();
      listeners.forEach((listener) => listener());
    }
  });
}
