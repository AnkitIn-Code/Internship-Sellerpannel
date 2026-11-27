import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[var(--sp-bg-app)] text-[var(--sp-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[7px] focus:bg-[var(--sp-accent)] focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white lg:rounded-[12px] lg:border lg:border-[var(--sp-border)]">
          <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <main id="main-content" className="min-w-0 flex-1">
            <div className="mx-auto w-full max-w-[1360px] px-4 py-5 sm:px-6 lg:px-7">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
