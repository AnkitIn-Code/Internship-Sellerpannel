import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { CreateProductPage } from '@/pages/CreateProductPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EditProductPage } from '@/pages/EditProductPage';
import { ProductsPage } from '@/pages/ProductsPage';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/new" element={<CreateProductPage />} />
        <Route path="/products/:id/edit" element={<EditProductPage />} />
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
