import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Store,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '@/utils/cn';

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}) {
  const location = useLocation();
  const isProductsActive =
    location.pathname === '/products' ||
    location.pathname.startsWith('/products/');

  const navItems = [
    {
      label: 'Overview',
      to: '/dashboard',
      icon: LayoutDashboard,
      isActive: location.pathname === '/dashboard',
    },
    {
      label: 'Products',
      to: '/products',
      icon: Package,
      isActive: isProductsActive,
    },
  ];

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#1D1D1F]/30 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        aria-label="Primary navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col bg-[var(--sp-bg-sidebar)] transition-all duration-200 lg:static lg:z-auto',
          collapsed ? 'lg:w-[64px]' : 'lg:w-[220px]',
          mobileOpen
            ? 'translate-x-0 w-[220px] border-r border-[var(--sp-border)]'
            : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div
          className={cn(
            'flex h-[52px] items-center px-3.5',
            collapsed ? 'lg:justify-center' : 'justify-between',
          )}
        >
          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 rounded-[7px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[var(--sp-accent)] text-white shadow-2xs">
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            {!collapsed ? (
              <span className="text-[14px] font-semibold tracking-tight text-[var(--sp-text-primary)]">
                SellerPanel
              </span>
            ) : (
              <span className="sr-only">SellerPanel</span>
            )}
          </NavLink>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-[6px] p-1 text-[var(--sp-text-secondary)] hover:bg-black/5 hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 px-2.5 pt-2">
          {!collapsed ? (
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]">
              Workspace
            </p>
          ) : null}

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  title={collapsed ? item.label : undefined}
                  aria-current={item.isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]',
                    item.isActive
                      ? 'bg-white text-[var(--sp-text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[var(--sp-border)]'
                      : 'border border-transparent text-[var(--sp-text-secondary)] hover:bg-black/[0.04] hover:text-[var(--sp-text-primary)]',
                    collapsed && 'lg:justify-center lg:px-0',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      item.isActive
                        ? 'text-[var(--sp-accent)]'
                        : 'text-[var(--sp-text-secondary)]',
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed ? <span>{item.label}</span> : null}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-2.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'hidden w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-[12px] font-medium text-[var(--sp-text-secondary)] hover:bg-black/[0.04] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] lg:flex',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
