import { ArrowRight, Settings, ShoppingCart, Store } from 'lucide-react';
import type { AppRoute } from '../routing/router';
import type {
  CurrentUserResponse,
  GetAllProductsResponseDTO,
  GetCartResponseDTO,
} from '../types/api';
import { formatMoney, shortId } from '../utils/format';

interface UserDashboardProps {
  user: CurrentUserResponse;
  cart: GetCartResponseDTO | null;
  pageData: GetAllProductsResponseDTO | null;
  onNavigate: (route: AppRoute) => void;
  onOpenAccount: () => void;
}

export function UserDashboard({
  user,
  cart,
  pageData,
  onNavigate,
  onOpenAccount,
}: UserDashboardProps) {
  const items = cart?.cartItemSnapshotDTOS ?? [];
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const availableInPage =
    pageData?.products.filter((p) => p.productAvailable).length ?? 0;

  return (
    <section className="px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141416] sm:text-3xl">
            Customer Dashboard
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#6E6E73]">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">USER</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenAccount}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-white px-4 py-2 text-xs font-medium text-[#141416] shadow-[0_2px_10px_-2px_rgba(0,0,0,0.06)] transition-colors hover:bg-[#F1F1EE]"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Account Settings</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.28)] transition-colors hover:bg-[#27272B]"
          >
            <Store className="h-3.5 w-3.5" />
            <span>Browse Catalog</span>
          </button>
        </div>
      </div>

      {/* 3 Customer Overview Metrics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <span className="text-xs text-[#6E6E73]">Items in Cart</span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#141416] tabular-nums">
            {itemCount}
          </div>
          <p className="mt-1 text-xs text-[#6E6E73]">
            {cart ? `Cart ${shortId(cart.cartId)}` : 'No active cart'}
          </p>
        </div>

        <div className="rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <span className="text-xs text-[#6E6E73]">Cart Subtotal</span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#141416] tabular-nums">
            {cart ? formatMoney(cart.total) : '$0.00'}
          </div>
          <p className="mt-1 text-xs text-[#6E6E73]">
            {cart ? `Currency: ${cart.currency}` : 'Select currency in Cart'}
          </p>
        </div>

        <div className="rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <span className="text-xs text-[#6E6E73]">Catalog Offerings</span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#141416] tabular-nums">
            {pageData?.totalElements ?? 0}
          </div>
          <p className="mt-1 text-xs text-[#0F766E]">
            {availableInPage} ready on current page
          </p>
        </div>
      </div>

      {/* Active Cart Summary Panel */}
      <div className="mt-8 rounded-[7px] bg-white p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-[#141416]" />
            <h2 className="font-display text-base font-semibold text-[#141416]">
              Current Bag Preview
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('user-cart')}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#141416] hover:underline"
          >
            <span>Manage Cart</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#6E6E73]">
              Your shopping bag is currently empty.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="mt-4 cursor-pointer rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#27272B]"
            >
              Explore Products
            </button>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.05]">
            {items.slice(0, 4).map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between py-3.5 text-sm"
              >
                <div className="min-w-0 pr-4">
                  <div className="truncate font-medium text-[#141416]">
                    {item.productName}
                  </div>
                  <div className="font-mono text-xs text-[#6E6E73] tabular-nums">
                    Qty {item.quantity} × {formatMoney(item.unitPrice)}
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-[#141416] tabular-nums">
                  {formatMoney(item.subTotal)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
