import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  Menu,
  ShoppingCart,
  Store,
  User,
  X,
} from 'lucide-react';
import type { AppRoute } from '../routing/router';
import type { CurrentUserResponse, GetCartResponseDTO } from '../types/api';
import { formatMoney } from '../utils/format';

interface UserLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: CurrentUserResponse | null;
  cart: GetCartResponseDTO | null;
  cartCount: number;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
  children: ReactNode;
}

export function UserLayout({
  currentRoute,
  onNavigate,
  user,
  cart,
  cartCount,
  onOpenAuth,
  onOpenAccount,
  children,
}: UserLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    route: AppRoute;
    label: string;
    icon: typeof Store;
    requiresAuth?: boolean;
  }> = [
    { route: 'products', label: 'Catalog', icon: Store },
    { route: 'user-dashboard', label: 'Dashboard', icon: LayoutDashboard, requiresAuth: true },
    {
      route: 'user-cart',
      label: 'Cart',
      icon: ShoppingCart,
    },
  ];

  const handleNavClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    if (route === 'user-dashboard' && !user) {
      onOpenAuth();
      return;
    }
    onNavigate(route);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="px-2 pb-2 text-xs font-medium text-[#6E6E73]">
          Storefront Menu
        </div>
        <nav aria-label="Customer sidebar navigation" className="space-y-1">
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
                  className={`relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-[#ECECE8] text-[#141416] group-hover:bg-white group-hover:shadow-sm'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 stroke-[2]" />
                  {item.route === 'user-cart' && cartCount > 0 && (
                    <span
                      aria-label={`${cartCount} items in cart`}
                      className={`absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] leading-none font-semibold tabular-nums ring-2 ${
                        isActive
                          ? 'bg-white text-[#141416] ring-[#141416]'
                          : 'bg-[#141416] text-white ring-[#F7F7F5]'
                      }`}
                    >
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Cart Snapshot inside User Sidebar */}
        <div className="mt-6 rounded-[7px] bg-white p-4 shadow-[0_4px_18px_-4px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between text-xs text-[#6E6E73]">
            <span>Active Bag</span>
            <span className="font-mono tabular-nums">{cartCount} items</span>
          </div>
          <div className="mt-2 font-mono text-base font-semibold text-[#141416] tabular-nums">
            {cart ? formatMoney(cart.total) : '$0.00'}
          </div>
          <button
            type="button"
            onClick={() => handleNavClick('user-cart')}
            className="mt-3 w-full cursor-pointer rounded-[7px] bg-[#F4F4F1] py-2 text-xs font-medium text-[#141416] transition-colors hover:bg-[#E8E8E4]"
          >
            {user ? 'Open Cart' : 'Sign In for Cart'}
          </button>
        </div>
      </div>

      <div className="border-t border-black/[0.06] pt-4">
        {user ? (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAccount();
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-[7px] bg-white px-3 py-2.5 text-left shadow-[0_2px_10px_-2px_rgba(0,0,0,0.06)] transition-colors hover:bg-[#FAFAF9]"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] bg-[#ECECE8] text-[#141416]">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-[#141416]">
                {user.email}
              </div>
              <div className="font-mono text-[11px] text-[#6E6E73]">Customer</div>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAuth();
            }}
            className="w-full cursor-pointer rounded-[7px] bg-[#141416] py-2.5 text-xs font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.28)] transition-colors hover:bg-[#27272B]"
          >
            Sign In / Register
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F5] text-[#141416]">
      {/* Strict 3-Zone User Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-[#F7F7F5]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] text-[#141416] hover:bg-[#ECECE8] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('products')}
              className="cursor-pointer whitespace-nowrap shrink-0 font-display text-xl font-bold tracking-tight text-[#141416] transition-opacity hover:opacity-80"
            >
              Karto
            </button>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNavClick(item.route)}
                  className={`group relative inline-flex h-16 cursor-pointer items-center gap-2.5 whitespace-nowrap shrink-0 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#141416] ${
                    isActive
                      ? 'text-[#141416]'
                      : 'text-[#6E6E73] hover:text-[#141416]'
                  }`}
                >
                  <span
                    className={`relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] transition-all duration-150 ${
                      isActive
                        ? 'bg-[#141416] text-white shadow-[0_2px_8px_-2px_rgba(20,20,22,0.32)]'
                        : 'bg-[#ECECE8] text-[#141416] group-hover:bg-white group-hover:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.12)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 stroke-[2]" />
                    {item.route === 'user-cart' && cartCount > 0 && (
                      <span
                        aria-label={`${cartCount} items in cart`}
                        className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#141416] px-1 font-mono text-[10px] leading-none font-semibold text-white tabular-nums ring-2 ring-[#F7F7F5]"
                      >
                        {cartCount > 99 ? '99+' : cartCount}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="userTopNavIndicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#141416]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center">
            {user ? (
              <button
                type="button"
                onClick={onOpenAccount}
                className="flex max-w-[160px] cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-[7px] bg-white px-3.5 py-2 text-sm font-medium text-[#141416] shadow-[0_2px_10px_-2px_rgba(0,0,0,0.08)] transition-all duration-150 hover:-translate-y-[1px]"
              >
                <User className="h-4 w-4 shrink-0 text-[#6E6E73]" />
                <span className="truncate">{user.email.split('@')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="cursor-pointer whitespace-nowrap shrink-0 rounded-[7px] bg-[#141416] px-4 py-2 text-sm font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.28)] transition-all duration-150 hover:-translate-y-[1px] hover:bg-[#27272B]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split: Left User Sidebar + User Content */}
      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <aside className="hidden w-60 shrink-0 border-r border-black/[0.06] lg:block">
          <div className="sticky top-16 h-[calc(100vh-4rem)]">
            {renderSidebarContent()}
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Mobile User Sidebar Drawer */}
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
                  Karto
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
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

      <footer className="border-t border-black/[0.06] py-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 text-xs text-[#6E6E73] sm:px-6">
          <span>Karto Studio</span>
          <span>Customer Storefront</span>
        </div>
      </footer>
    </div>
  );
}
