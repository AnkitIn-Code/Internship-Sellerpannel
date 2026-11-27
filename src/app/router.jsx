import { Suspense, lazy } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProductsPage } from '@/pages/ProductsPage';

const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const CreateProductPage = lazy(() =>
  import('@/pages/CreateProductPage').then((m) => ({
    default: m.CreateProductPage,
  })),
);
const EditProductPage = lazy(() =>
  import('@/pages/EditProductPage').then((m) => ({
    default: m.EditProductPage,
  })),
);

function RouteLoadingFallback() {
  return (
    <div
      aria-label="Loading page"
      className="space-y-4 rounded-[10px] border border-[var(--sp-border)] bg-white p-5"
    >
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-4 w-72" />
      <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <DashboardPage />
            </Suspense>
          }
        />
        <Route path="/products" element={<ProductsPage />} />
        <Route
          path="/products/new"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <CreateProductPage />
            </Suspense>
          }
        />
        <Route
          path="/products/:id/edit"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <EditProductPage />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <EmptyState
              title="Page not found"
              description="The requested SellerPanel route does not exist."
              action={
                <Link
                  to="/dashboard"
                  className="inline-flex h-8 items-center rounded-[7px] bg-[var(--sp-accent)] px-3 text-[12px] font-medium text-white hover:bg-[var(--sp-accent-hover)]"
                >
                  Go to Dashboard
                </Link>
              }
            />
          }
        />
      </Route>
    </Routes>
  );
}
