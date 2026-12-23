import { useSettings } from '@/features/settings/useSettings';
import { getSettings } from '@/features/settings/settingsStore';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  PAGE_SIZE_OPTIONS,
  PRODUCT_CATEGORIES,
  PRODUCT_SORT_FIELDS,
  PUBLICATION_STATUSES,
  STOCK_AVAILABILITY_VALUES,
} from '@/features/products/types/product';

const DEFAULT_STATE = {
  search: '',
  category: '',
  status: '',
  stockStatus: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
  page: 1,
  pageSize: 25,
};

function parseEnum(value, allowed, fallback) {
  if (value && allowed.includes(value)) {
    return value;
  }
  return fallback;
}

function parsePageSize(value, fallback) {
  const parsed = Number(value);
  if (PAGE_SIZE_OPTIONS.includes(parsed)) {
    return parsed;
  }
  return fallback;
}

function parsePage(value) {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= 1) {
    return parsed;
  }
  return DEFAULT_STATE.page;
}

export function useProductFilters() {
  const settings = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => {
    const sortByRaw = searchParams.get('sortBy');
    const sortBy =
      sortByRaw && PRODUCT_SORT_FIELDS.includes(sortByRaw)
        ? sortByRaw
        : DEFAULT_STATE.sortBy;

    const sortOrderRaw = searchParams.get('sortOrder');
    const sortOrder =
      sortOrderRaw === 'asc' || sortOrderRaw === 'desc'
        ? sortOrderRaw
        : DEFAULT_STATE.sortOrder;

    return {
      search: searchParams.get('search') ?? '',
      category: parseEnum(
        searchParams.get('category'),
        PRODUCT_CATEGORIES,
        '',
      ),
      status: parseEnum(
        searchParams.get('status'),
        PUBLICATION_STATUSES,
        '',
      ),
      stockStatus: parseEnum(
        searchParams.get('stockStatus'),
        STOCK_AVAILABILITY_VALUES,
        '',
      ),
      sortBy,
      sortOrder,
      page: parsePage(searchParams.get('page')),
      pageSize: parsePageSize(searchParams.get('pageSize'), settings.pageSize),
    };
  }, [searchParams, settings]);

  const updateParams = useCallback(
    (patch, resetPage = false) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          const applyParam = (key, val, defaultVal) => {
            if (val === undefined || val === '' || val === defaultVal) {
              next.delete(key);
            } else {
              next.set(key, String(val));
            }
          };

          if ('search' in patch) {
            applyParam('search', patch.search?.trim() ? patch.search : '');
          }
          if ('category' in patch) {
            applyParam('category', patch.category);
          }
          if ('status' in patch) {
            applyParam('status', patch.status);
          }
          if ('stockStatus' in patch) {
            applyParam('stockStatus', patch.stockStatus);
          }
          if ('sortBy' in patch) {
            applyParam('sortBy', patch.sortBy, DEFAULT_STATE.sortBy);
          }
          if ('sortOrder' in patch) {
            applyParam('sortOrder', patch.sortOrder, DEFAULT_STATE.sortOrder);
          }
          if ('pageSize' in patch) {
            applyParam('pageSize', patch.pageSize, getSettings().pageSize);
          }
          if (resetPage) {
            next.delete('page');
          } else if ('page' in patch) {
            applyParam('page', patch.page, DEFAULT_STATE.page);
          }

          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setSearch = useCallback(
    (search) => updateParams({ search }, true),
    [updateParams],
  );

  const setCategory = useCallback(
    (category) => updateParams({ category }, true),
    [updateParams],
  );

  const setStatus = useCallback(
    (status) => updateParams({ status }, true),
    [updateParams],
  );

  const setStockStatus = useCallback(
    (stockStatus) => updateParams({ stockStatus }, true),
    [updateParams],
  );

  const setSorting = useCallback(
    (sortBy, sortOrder) => updateParams({ sortBy, sortOrder }, true),
    [updateParams],
  );

  const setPage = useCallback(
    (page) => updateParams({ page }, false),
    [updateParams],
  );

  const setPageSize = useCallback(
    (pageSize) => updateParams({ pageSize }, true),
    [updateParams],
  );

  const resetFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams();
        const pageSize = prev.get('pageSize');
        if (pageSize) {
          next.set('pageSize', pageSize);
        }
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.category ||
      filters.status ||
      filters.stockStatus ||
      filters.sortBy !== DEFAULT_STATE.sortBy ||
      filters.sortOrder !== DEFAULT_STATE.sortOrder,
  );

  return {
    filters,
    queryParams: filters,
    hasActiveFilters,
    setSearch,
    setCategory,
    setStatus,
    setStockStatus,
    setSorting,
    setPage,
    setPageSize,
    resetFilters,
  };
}
