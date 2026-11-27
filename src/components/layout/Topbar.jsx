import { ChevronRight, Menu } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

function getBreadcrumbs(pathname) {
  if (pathname === '/dashboard') {
    return [{ label: 'Overview', to: '/dashboard' }];
  }
  if (pathname === '/products/new') {
    return [
      { label: 'Products', to: '/products' },
      { label: 'Create Product' },
    ];
  }
  if (pathname.startsWith('/products/') && pathname.endsWith('/edit')) {
    return [
      { label: 'Products', to: '/products' },
      { label: 'Edit Product' },
    ];
  }
  if (pathname === '/products') {
    return [{ label: 'Products', to: '/products' }];
  }
  return [{ label: 'SellerPanel' }];
}

export function Topbar({ onOpenMobileMenu }) {
  const { pathname } = useLocation();
  const crumbs = getBreadcrumbs(pathname);

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--sp-border)] bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-[6px] p-1.5 text-[var(--sp-text-secondary)] hover:bg-[var(--sp-bg-hover)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
          <span className="font-medium text-[var(--sp-text-secondary)]">
            SellerPanel
          </span>
          {crumbs.map((crumb, index) => (
            <span key={crumb.label} className="flex items-center gap-1.5">
              <ChevronRight
                className="h-3.5 w-3.5 text-[var(--sp-text-muted)]"
                aria-hidden="true"
              />
              {crumb.to && index < crumbs.length - 1 ? (
                <Link
                  to={crumb.to}
                  className="font-medium text-[var(--sp-text-secondary)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] rounded"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-[var(--sp-text-primary)]">
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center">
        <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)] px-2 py-1 text-[11px] font-medium text-[var(--sp-text-secondary)]">
          <span
            className="h-1.5 w-1.5 rounded-full bg-[var(--sp-status-published-dot)]"
            aria-hidden="true"
          />
          MSW Catalog
        </span>
      </div>
    </header>
  );
}
