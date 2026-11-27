import { Faker, en } from '@faker-js/faker';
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

const REFERENCE_TIMESTAMP_MS = new Date('2026-11-01T12:00:00.000Z').getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

export function getPlaceholderImageForCategory(category) {
  return CATEGORY_PLACEHOLDER_PATH[category];
}

export function generateSyntheticProducts(
  count = DEFAULT_DATASET_SIZE,
  seed = DEFAULT_DATASET_SEED,
) {
  const faker = new Faker({ locale: [en] });
  faker.seed(seed);

  const products = new Array(count);

  for (let i = 0; i < count; i += 1) {
    const category = PRODUCT_CATEGORIES[i % PRODUCT_CATEGORIES.length];
    const skuNumber = String(i + 1).padStart(5, '0');
    const sku = `${CATEGORY_SKU_PREFIX[category]}-${skuNumber}`;
    const id = `prod-${skuNumber}`;

    const stockBucket = faker.number.int({ min: 1, max: 100 });
    let stock;
    if (stockBucket <= 10) {
      stock = 0;
    } else if (stockBucket <= 28) {
      stock = faker.number.int({ min: 1, max: 10 });
    } else {
      stock = faker.number.int({ min: 11, max: 250 });
    }

    const status =
      faker.number.int({ min: 1, max: 100 }) <= 75 ? 'Active' : 'Draft';

    const price = Number(faker.commerce.price({ min: 8, max: 499, dec: 2 }));

    const createdDaysAgo = faker.number.int({ min: 1, max: 365 });
    const updatedOffsetDays = faker.number.int({ min: 0, max: createdDaysAgo });
    const createdAt = new Date(
      REFERENCE_TIMESTAMP_MS - createdDaysAgo * DAY_MS,
    ).toISOString();
    const updatedAt = new Date(
      REFERENCE_TIMESTAMP_MS - updatedOffsetDays * DAY_MS,
    ).toISOString();

    const baseName = faker.commerce.productName();

    products[i] = {
      id,
      name: baseName,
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

  return DEFAULT_DATASET_SIZE;
}
