import { motion } from 'motion/react';
import { ShoppingBag, SlidersHorizontal, Store, User } from 'lucide-react';
import type { CurrentUserResponse } from '../types/api';

export type NavTab = 'products' | 'cart' | 'admin';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  cartCount: number;
  user: CurrentUserResponse | null;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
}

export function Navbar({
  activeTab,
  onTabChange,
  cartCount,
  user,
  onOpenAuth,
  onOpenAccount,
}: NavbarProps) {
  const tabs: Array<{ id: NavTab; label: string; icon: typeof Store }> = [
    { id: 'products', label: 'Products', icon: Store },
    {
      id: 'cart',
      label: cartCount > 0 ? `Cart (${cartCount})` : 'Cart',
      icon: ShoppingBag,
    },
    { id: 'admin', label: 'Admin', icon: SlidersHorizontal },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-[#F7F7F5]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onTabChange('products')}
          className="cursor-pointer whitespace-nowrap shrink-0 font-display text-xl font-bold tracking-tight text-[#141416] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141416]"
        >
          Karto
        </button>

        {/* Zone 2: Segmented Tab Navigation Bar */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-[7px] bg-[#ECECE8] p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)]"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-[5px] px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416] sm:px-4 ${
                  isActive
                    ? 'text-[#141416]'
                    : 'text-[#6E6E73] hover:text-[#141416]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeNavTab"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[5px] bg-white shadow-[0_2px_8px_-2px_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.04)]"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0 stroke-[1.75]" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex shrink-0 items-center">
          {user ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="flex max-w-[160px] cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-[7px] bg-white px-3.5 py-2 text-sm font-medium text-[#141416] shadow-[0_2px_10px_-2px_rgba(0,0,0,0.08)] transition-all duration-150 hover:-translate-y-[1px] hover:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
            >
              <User className="h-4 w-4 shrink-0 text-[#6E6E73]" />
              <span className="truncate">{user.email.split('@')[0]}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="cursor-pointer whitespace-nowrap shrink-0 rounded-[7px] bg-[#141416] px-4 py-2 text-sm font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.28)] transition-all duration-150 hover:-translate-y-[1px] hover:bg-[#27272B] hover:shadow-[0_6px_18px_-3px_rgba(20,20,22,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
