import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  FolderPlus,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type { CurrentUserResponse, GetCartResponseDTO } from '../types/api';
import { formatMoney, shortId } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface CartViewProps {
  user: CurrentUserResponse | null;
  cart: GetCartResponseDTO | null;
  loading: boolean;
  error: string | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onCreateCart: (currency: string) => Promise<void>;
  onLoadCartById: (cartId: string) => Promise<void>;
  onUpdateQuantity: (productId: string, quantity: number) => Promise<void>;
  onRemoveItem: (productId: string) => Promise<void>;
  onClearCart: () => Promise<void>;
  onBrowseProducts: () => void;
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'LKR'];

export function CartView({
  user,
  cart,
  loading,
  error,
  onOpenAuth,
  onCreateCart,
  onLoadCartById,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onBrowseProducts,
}: CartViewProps) {
  const [newCurrency, setNewCurrency] = useState('USD');
  const [lookupCartId, setLookupCartId] = useState('');
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [orderReceipt, setOrderReceipt] = useState<{
    orderCode: string;
    total: string;
    itemCount: number;
  } | null>(null);

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-[7px] bg-white p-10 text-center shadow-[0_8px_30px_-6px_rgba(0,0,0,0.08)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[7px] bg-[#F4F4F1] text-[#141416]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-[#141416]">
            Sign in to access your cart
          </h1>
          <p className="mt-2 text-sm text-[#6E6E73]">
            Create a cart, manage item quantities, and complete purchases.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="cursor-pointer rounded-[7px] bg-[#141416] px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.3)] transition-all hover:bg-[#27272B]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="cursor-pointer rounded-[7px] bg-[#F4F4F1] px-5 py-2.5 text-sm font-medium text-[#141416] transition-colors hover:bg-[#E8E8E4]"
            >
              Register
            </button>
          </div>
        </div>
      </section>
    );
  }

  const items = cart?.cartItemSnapshotDTOS ?? [];
  const isCartEmpty = cart ? (cart.cartEmpty ?? cart.isCartEmpty ?? items.length === 0) : true;
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleCreate = async () => {
    setCreating(true);
    setOrderReceipt(null);
    try {
      await onCreateCart(newCurrency);
    } finally {
      setCreating(false);
    }
  };

  const handleLoadById = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCartId.trim()) return;
    setOrderReceipt(null);
    await onLoadCartById(lookupCartId.trim());
    setLookupCartId('');
  };

  const handleQtyChange = async (productId: string, nextQty: number) => {
    if (nextQty < 1) return;
    setBusyProductId(productId);
    try {
      await onUpdateQuantity(productId, nextQty);
    } finally {
      setBusyProductId(null);
    }
  };

  const handleRemove = async (productId: string) => {
    setBusyProductId(productId);
    try {
      await onRemoveItem(productId);
    } finally {
      setBusyProductId(null);
    }
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      await onClearCart();
    } finally {
      setClearing(false);
    }
  };

  const handleCheckout = async () => {
    if (!cart || items.length === 0) return;
    const receipt = {
      orderCode: `KR-${Math.floor(1000 + Math.random() * 9000)}`,
      total: formatMoney(cart.total),
      itemCount: totalCount,
    };
    setClearing(true);
    try {
      await onClearCart();
      setOrderReceipt(receipt);
    } finally {
      setClearing(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header + Cart Session Bar */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141416] sm:text-3xl">
            Cart
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6E6E73]">
            <span>{cart ? `ID ${shortId(cart.cartId)}` : 'No active cart'}</span>
            {cart && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{cart.currency}</span>
                <span aria-hidden="true">·</span>
                <span>{totalCount} items</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Load Cart by ID */}
          <form onSubmit={handleLoadById} className="relative flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E73]" />
              <input
                type="text"
                value={lookupCartId}
                onChange={(e) => setLookupCartId(e.target.value)}
                placeholder="Load Cart ID"
                aria-label="Load existing Cart by ID"
                className="h-9 w-44 rounded-[7px] bg-white pr-3 pl-8 text-xs text-[#141416] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05] placeholder:text-[#9A9AA0] focus:ring-2 focus:ring-[#141416] focus:outline-none sm:w-52"
              />
            </div>
            <button
              type="submit"
              className="h-9 cursor-pointer rounded-[7px] bg-white px-3 text-xs font-medium text-[#141416] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05] transition-colors hover:bg-[#F1F1EE]"
            >
              Load
            </button>
          </form>

          {/* Create Cart with Currency */}
          <div className="flex items-center gap-1 rounded-[7px] bg-white p-1 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05]">
            <select
              value={newCurrency}
              onChange={(e) => setNewCurrency(e.target.value)}
              aria-label="Currency for new cart"
              className="h-7 cursor-pointer rounded-[5px] bg-transparent px-2 font-mono text-xs font-medium text-[#141416] focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={creating}
              onClick={handleCreate}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[5px] bg-[#141416] px-3 text-xs font-medium text-white transition-colors hover:bg-[#27272B] disabled:opacity-50"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>{creating ? 'Creating...' : 'New Cart'}</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-[7px] bg-white p-4 text-sm text-[#BE123C] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          {error}
        </div>
      )}

      {orderReceipt && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col items-start justify-between gap-4 rounded-[7px] bg-white p-6 shadow-[0_8px_28px_-6px_rgba(0,0,0,0.08)] sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-[#0F766E]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#141416]">
                Order {orderReceipt.orderCode} Confirmed
              </h2>
              <p className="text-xs text-[#6E6E73]">
                {orderReceipt.itemCount} items · Total {orderReceipt.total}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setOrderReceipt(null);
              onBrowseProducts();
            }}
            className="cursor-pointer rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white"
          >
            Continue Shopping
          </button>
        </motion.div>
      )}

      {/* No cart created yet or Empty cart */}
      {!loading && (!cart || isCartEmpty) && !orderReceipt && (
        <div className="rounded-[7px] bg-white px-6 py-16 text-center shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <p className="font-display text-base font-semibold text-[#141416]">
            {cart ? 'Your cart is empty' : 'No active cart session'}
          </p>
          <p className="mt-1 text-sm text-[#6E6E73]">
            {cart
              ? 'Select any product from the catalog to add it here.'
              : 'Create a new cart above or add a product directly from the catalog.'}
          </p>
          <button
            type="button"
            onClick={onBrowseProducts}
            className="mt-6 cursor-pointer rounded-[7px] bg-[#141416] px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.3)] transition-all hover:bg-[#27272B]"
          >
            Browse Products
          </button>
        </div>
      )}

      {/* Cart Items + Summary */}
      {cart && !isCartEmpty && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <AnimatePresence initial={false}>
              {items.map((item) => {
                const isBusy = busyProductId === item.productId;
                const available = item.available ?? item.isAvailable ?? true;
                return (
                  <motion.div
                    key={item.productId}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="flex flex-col gap-4 rounded-[7px] bg-white p-4 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] sm:flex-row sm:items-center sm:justify-between sm:p-5"
                  >
                    <div className="flex items-center gap-4">
                      <ProductVisual
                        name={item.productName}
                        imageUrl={item.imageUrl}
                        available={available}
                        className="h-20 w-24 shrink-0 rounded-[7px]"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-[#141416]">
                          {item.productName}
                        </h3>
                        <div className="mt-1 flex items-center gap-2 text-xs text-[#6E6E73]">
                          <span className="font-mono tabular-nums">
                            {formatMoney(item.unitPrice)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={available ? 'text-[#0F766E]' : 'text-[#BE123C]'}>
                            {available ? 'Available' : 'Unavailable'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-black/[0.05] pt-3 sm:border-t-0 sm:pt-0">
                      {/* Quantity Stepper */}
                      <div className="flex items-center gap-1 rounded-[7px] bg-[#F4F4F1] p-1">
                        <button
                          type="button"
                          disabled={isBusy || item.quantity <= 1}
                          onClick={() => handleQtyChange(item.productId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] text-[#141416] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-sm font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleQtyChange(item.productId, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] text-[#141416] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="min-w-[84px] text-right font-mono text-sm font-semibold text-[#141416] tabular-nums">
                          {formatMoney(item.subTotal)}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemove(item.productId)}
                          aria-label={`Remove ${item.productName}`}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] text-[#6E6E73] transition-colors hover:bg-[#FFF1F2] hover:text-[#BE123C] disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={clearing}
                onClick={handleClear}
                className="cursor-pointer text-xs font-medium text-[#6E6E73] transition-colors hover:text-[#BE123C]"
              >
                {clearing ? 'Clearing...' : 'Clear Cart'}
              </button>
            </div>
          </div>

          {/* Summary Panel */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-[7px] bg-white p-6 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.08)]">
              <h2 className="font-display text-base font-semibold text-[#141416]">
                Summary
              </h2>

              <div className="mt-5 space-y-3 border-b border-black/[0.06] pb-5 text-sm">
                <div className="flex items-center justify-between text-[#6E6E73]">
                  <span>Items</span>
                  <span className="font-mono tabular-nums">{totalCount}</span>
                </div>
                <div className="flex items-center justify-between text-[#6E6E73]">
                  <span>Currency</span>
                  <span className="font-mono">{cart.currency}</span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <span className="text-sm font-medium text-[#141416]">Total</span>
                <span className="font-mono text-xl font-bold text-[#141416] tabular-nums">
                  {formatMoney(cart.total)}
                </span>
              </div>

              <button
                type="button"
                disabled={clearing}
                onClick={handleCheckout}
                className="mt-6 w-full cursor-pointer rounded-[7px] bg-[#141416] px-5 py-3 text-sm font-medium text-white shadow-[0_4px_14px_-2px_rgba(20,20,22,0.32)] transition-all duration-150 hover:bg-[#27272B] disabled:opacity-50"
              >
                Complete Purchase
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
