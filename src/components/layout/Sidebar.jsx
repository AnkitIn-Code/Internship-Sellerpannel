import { useSettings } from '@/features/settings/useSettings';
import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Boxes,
  Settings,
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
  const settings = useSettings();
  const sidebarRef = useRef(null);
  useEffect(() => {
    if (!mobileOpen) return;
    const previousFocus = document.activeElement;
    const sidebar = sidebarRef.current;
    const controls = () => [...sidebar.querySelectorAll('a, button')].filter(el => el.getClientRects().length);
    controls()[0]?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') onCloseMobile();
      if (event.key === 'Tab') {
        const items = controls();
        const first = items[0];
        const last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    sidebar.addEventListener('keydown', handleKey);
    return () => {
      sidebar.removeEventListener('keydown', handleKey);
      previousFocus?.focus();
    };
  }, [mobileOpen, onCloseMobile]);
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
    ...[
      ['Orders', '/orders', ShoppingBag],
      ['Inventory', '/inventory', Boxes],
      ['Settings', '/settings', Settings],
    ].map(([label, to, icon]) => ({ label, to, icon, isActive: location.pathname === to })),
  ];

  return (
    <>
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 bg-[#1D1D1F]/30 lg:hidden" onClick={onCloseMobile} aria-hidden="true" />
      ) : null}
      <aside ref={sidebarRef} id="primary-sidebar" aria-label="Primary navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex h-dvh w-[220px] shrink-0 flex-col overflow-y-auto bg-[var(--sp-bg-sidebar)] lg:static lg:z-auto lg:h-full',
          collapsed ? 'lg:w-[64px]' : 'lg:w-[220px]',
          mobileOpen ? 'translate-x-0 border-r border-[var(--sp-border)]' : 'invisible -translate-x-full lg:visible lg:translate-x-0',
        )}>
        <div className={cn('flex shrink-0 items-center justify-between px-3.5 pt-3 pb-1', collapsed && 'lg:flex-col lg:gap-2 lg:px-1')}>
          <div aria-hidden="true" className={cn('flex gap-2', collapsed && 'lg:gap-1')}>
            {['#FF5F57', '#FEBC2E', '#28C840'].map(color => (
              <span key={color} className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: color }} />
            ))}
          </div>
          <button type="button" onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed} aria-controls="primary-sidebar"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-md p-1 text-[var(--sp-text-secondary)] hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] lg:block">
            {collapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}
          </button>
          <button type="button" onClick={onCloseMobile} aria-label="Close navigation menu"
            className="rounded-md p-1 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] lg:hidden">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className={cn('flex shrink-0 items-center px-3.5 py-3', collapsed && 'lg:justify-center')}>
          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 rounded-[7px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[var(--sp-accent)] text-white shadow-2xs">
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className={cn('text-[14px] font-semibold tracking-tight', collapsed && 'lg:sr-only')}>SellerPanel</span>
          </NavLink>

        </div>

        <div className="flex-1 px-2.5 pt-2">
          <p className={cn('mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]', collapsed && 'lg:hidden')}>Workspace</p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.to}>
                {item.label === 'Settings' && <p className={cn('mt-5 mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]', collapsed && 'lg:sr-only')}>Management</p>}
                <NavLink
                  to={item.to}
                  onClick={onCloseMobile}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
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
                  <span className={cn(collapsed && 'lg:hidden')}>{item.label}</span>
                </NavLink>
                </div>
              );
            })}
          </nav>
        </div>

        <div className={cn('mx-2.5 mt-4 flex shrink-0 items-center gap-2.5 border-t border-[var(--sp-border-strong)] px-1 py-3', collapsed && 'lg:justify-center')}>
          <Store className="h-7 w-7 shrink-0 rounded-[7px] border border-[var(--sp-border-strong)] p-1.5 text-[var(--sp-text-secondary)]" aria-hidden="true" />
          <div className={cn(collapsed && 'lg:sr-only')}>
            <p className="text-[12px] font-medium">{settings.storeName}</p>
            <p className="text-[11px] text-[var(--sp-text-secondary)]">Retail practice store</p>
          </div>
        </div>
      </aside>
    </>
  );
}
