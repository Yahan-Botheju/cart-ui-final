import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import type { AppRoute } from '../routing/router';
import type { CurrentUserResponse } from '../types/api';

interface AdminLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: CurrentUserResponse;
  onOpenAccount: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

export function AdminLayout({
  currentRoute,
  onNavigate,
  user,
  onOpenAccount,
  onSignOut,
  children,
}: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ route: AppRoute; label: string; icon: typeof LayoutDashboard }> = [
    { route: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { route: 'admin-products', label: 'Products', icon: Package },
    { route: 'admin-create', label: 'New Product', icon: Plus },
  ];

  const breadcrumbLabel =
    currentRoute === 'admin-products'
      ? 'Products'
      : currentRoute === 'admin-create'
        ? 'New Product'
        : 'Dashboard';

  const handleNavClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex h-12 items-center justify-between px-2">
          <button
            type="button"
            onClick={() => handleNavClick('admin-dashboard')}
            className="cursor-pointer font-display text-lg font-bold tracking-tight text-[#141416]"
          >
            Karto
          </button>
          <span className="font-mono text-[11px] font-medium text-[#6E6E73]">
            ADMIN
          </span>
        </div>

        <nav aria-label="Admin sidebar navigation" className="mt-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNavClick(item.route)}
                className={`group flex w-full cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-[7px] px-2.5 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#141416] text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.22)]'
                    : 'text-[#6E6E73] hover:bg-[#ECECE8] hover:text-[#141416]'
                }`}
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-[#ECECE8] text-[#141416] group-hover:bg-white group-hover:shadow-sm'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 stroke-[2]" />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-black/[0.06] pt-4">
        <div className="rounded-[7px] bg-white px-3 py-2.5 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.05)]">
          <div className="truncate text-xs font-semibold text-[#141416]">
            {user.email}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[#0F766E]">
            Role: ADMIN
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAccount();
            }}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] bg-[#ECECE8] py-2 text-xs font-medium text-[#141416] transition-colors hover:bg-[#E2E2DD]"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] bg-[#FFF1F2] py-2 text-xs font-medium text-[#BE123C] transition-colors hover:bg-[#FFE4E6]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F7F5] text-[#141416]">
      {/* Persistent Desktop Admin Sidebar (248px) */}
      <aside className="hidden w-[248px] shrink-0 border-r border-black/[0.06] bg-[#F7F7F5] lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#F7F7F5]/90 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin sidebar"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] text-[#141416] hover:bg-[#ECECE8] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[#6E6E73]">Admin</span>
                <span aria-hidden="true" className="text-[#9A9AA0]">
                  /
                </span>
                <span className="font-display font-semibold text-[#141416]">
                  {breadcrumbLabel}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {currentRoute !== 'admin-create' && (
                <button
                  type="button"
                  onClick={() => handleNavClick('admin-create')}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.28)] transition-colors hover:bg-[#27272B]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Product</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-8">{children}</main>
      </div>

      {/* Mobile Admin Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] lg:hidden"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-64 flex-col bg-[#F7F7F5] shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-black/[0.06] px-4">
                <span className="font-display text-lg font-bold text-[#141416]">
                  Karto Admin
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin sidebar"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] text-[#6E6E73] hover:bg-[#ECECE8] hover:text-[#141416]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderSidebarContent()}</div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
