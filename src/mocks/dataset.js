import { PRODUCT_CATEGORIES } from '@/features/products/types/product';

export const DEFAULT_DATASET_SEED = 42026;
export const DEFAULT_DATASET_SIZE = 1000;
export const SUPPORTED_DATASET_SIZES = [1000, 10000, 25000, 50000];

const CATEGORY_SKU_PREFIX = {
  Electronics: 'ELC',
  Clothing: 'CLT',
  'Home and Kitchen': 'HMK',
  Books: 'BKS',
  Sports: 'SPT',
  Accessories: 'ACC',
};

const CATEGORY_PLACEHOLDER_PATH = {
  Electronics: '/placeholders/electronics.svg',
  Clothing: '/placeholders/clothing.svg',
  'Home and Kitchen': '/placeholders/home-and-kitchen.svg',
  Books: '/placeholders/books.svg',
  Sports: '/placeholders/sports.svg',
  Accessories: '/placeholders/accessories.svg',
};

const COMMERCE_ADJECTIVES = [
  'Ergonomic',
  'Sleek',
  'Handcrafted',
  'Rustic',
  'Refined',
  'Practical',
  'Intelligent',
  'Gorgeous',
  'Licensed',
  'Tasty',
  'Modern',
  'Durable',
  'Compact',
  'Lightweight',
  'Essential',
  'Classic',
  'Generic',
  'Bespoke',
  'Electronic',
  'Awesome',
];

const COMMERCE_MATERIALS = [
  'Steel',
  'Wooden',
  'Concrete',
  'Plastic',
  'Cotton',
  'Granite',
  'Rubber',
  'Metal',
  'Soft',
  'Fresh',
  'Frozen',
  'Bronze',
  'Ceramic',
  'Bamboo',
  'Aluminum',
  'Carbon',
];

const COMMERCE_PRODUCTS = [
  'Keyboard',
  'Chair',
  'Desk',
  'Lamp',
  'Backpack',
  'Bottle',
  'Watch',
  'Headphones',
  'Jacket',
  'Shoes',
  'Notebook',
  'Mug',
  'Monitor',
  'Mouse',
  'Table',
  'Towel',
  'Speaker',
  'Wallet',
  'Gloves',
  'Stand',
];

const REFERENCE_TIMESTAMP_MS = new Date('2026-11-01T12:00:00.000Z').getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Lightweight deterministic 32-bit PRNG (Mulberry32) replacing the full
 * @faker-js/faker English dictionary bundle in browser runtime builds.
 */
export function createSeededRng(seed) {
  let state = seed >>> 0;
  return function nextFloat() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function getPlaceholderImageForCategory(category) {
  return CATEGORY_PLACEHOLDER_PATH[category];
}

export function generateSyntheticProducts(
  count = DEFAULT_DATASET_SIZE,
  seed = DEFAULT_DATASET_SEED,
) {
  const rng = createSeededRng(seed);
  const products = new Array(count);

  for (let i = 0; i < count; i += 1) {
    const category = PRODUCT_CATEGORIES[i % PRODUCT_CATEGORIES.length];
    const skuNumber = String(i + 1).padStart(5, '0');
    const sku = `${CATEGORY_SKU_PREFIX[category]}-${skuNumber}`;
    const id = `prod-${skuNumber}`;

    const stockBucket = randomInt(rng, 1, 100);
    let stock;
    if (stockBucket <= 10) {
      stock = 0;
    } else if (stockBucket <= 28) {
      stock = randomInt(rng, 1, 10);
    } else {
      stock = randomInt(rng, 11, 250);
    }

    const status = randomInt(rng, 1, 100) <= 75 ? 'Active' : 'Draft';
    const priceCents = randomInt(rng, 4900, 99900);
    const price = Number((priceCents / 100).toFixed(2));

    const createdDaysAgo = randomInt(rng, 1, 365);
    const updatedOffsetDays = randomInt(rng, 0, createdDaysAgo);
    const createdAt = new Date(
      REFERENCE_TIMESTAMP_MS - createdDaysAgo * DAY_MS,
    ).toISOString();
    const updatedAt = new Date(
      REFERENCE_TIMESTAMP_MS - updatedOffsetDays * DAY_MS,
    ).toISOString();

    const adj = COMMERCE_ADJECTIVES[randomInt(rng, 0, COMMERCE_ADJECTIVES.length - 1)];
    const mat = COMMERCE_MATERIALS[randomInt(rng, 0, COMMERCE_MATERIALS.length - 1)];
    const noun = COMMERCE_PRODUCTS[randomInt(rng, 0, COMMERCE_PRODUCTS.length - 1)];

    products[i] = {
      id,
      name: `${adj} ${mat} ${noun}`,
      sku,
      category,
      price,
      stock,
      status,
      imageUrl: getPlaceholderImageForCategory(category),
      createdAt,
      updatedAt,
    };
  }

  return products;
}

export function resolveConfiguredDatasetSize() {
  if (typeof window !== 'undefined') {
    const querySize = new URLSearchParams(window.location.search).get(
      'datasetSize',
    );
    const parsedQuery = querySize ? Number(querySize) : NaN;
    if (Number.isInteger(parsedQuery) && parsedQuery > 0) {
      return parsedQuery;
    }

    try {
      const storedSize = window.localStorage.getItem(
        'sellerpanel_dataset_size',
      );
      const parsedStorage = storedSize ? Number(storedSize) : NaN;
      if (Number.isInteger(parsedStorage) && parsedStorage > 0) {
        return parsedStorage;
      }
    } catch {
      // Ignore storage access errors in restricted environments.
    }
  }

  return null; // Default app uses the imported retail sample; explicit sizes remain available for benchmarks.
}
