import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual';
import type { AppRoute } from '../routing/router';
import type { GetAllProductsResponseDTO, ProductSummaryDTO } from '../types/api';
import { formatMoney, shortId } from '../utils/format';

interface AdminDashboardProps {
  pageData: GetAllProductsResponseDTO | null;
  onNavigate: (route: AppRoute) => void;
  onToggleStatus: (productId: string, nextStatus: boolean) => Promise<void>;
}

export function AdminDashboard({
  pageData,
  onNavigate,
  onToggleStatus,
}: AdminDashboardProps) {
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const products = pageData?.products ?? [];
  const totalCatalog = pageData?.totalElements ?? products.length;
  const availableCount = products.filter((p) => p.productAvailable).length;
  const unavailableCount = products.filter((p) => !p.productAvailable).length;
  const currencyCount = new Set(
    products.map((p) => p.productPrice.currency || 'USD')
  ).size;

  const handleToggle = async (product: ProductSummaryDTO) => {
    setTogglingId(product.productId);
    try {
      await onToggleStatus(product.productId, !product.productAvailable);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141416] sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-1 text-xs text-[#6E6E73]">
            Catalog status, stock readiness, and operational controls.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('admin-create')}
          className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.28)] transition-colors hover:bg-[#27272B]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create Product</span>
        </button>
      </div>

      {/* 4 Admin KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <span className="text-xs text-[#6E6E73]">Total Catalog Items</span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#141416] tabular-nums">
            {totalCatalog}
          </div>
          <p className="mt-1 text-xs text-[#6E6E73]">
            Page {((pageData?.page ?? 0) + 1)} of {pageData?.totalPages ?? 1}
          </p>
        </div>

        <div className="rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <span className="text-xs text-[#6E6E73]">Available (Page)</span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F766E] tabular-nums">
            {availableCount}
          </div>
          <p className="mt-1 text-xs text-[#6E6E73]">Active in storefront</p>
        </div>

        <div className="rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <span className="text-xs text-[#6E6E73]">Unavailable (Page)</span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#BE123C] tabular-nums">
            {unavailableCount}
          </div>
          <p className="mt-1 text-xs text-[#6E6E73]">Paused from checkout</p>
        </div>

        <div className="rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <span className="text-xs text-[#6E6E73]">Pricing Currencies</span>
          <div className="mt-2 font-mono text-2xl font-bold text-[#141416] tabular-nums">
            {currencyCount}
          </div>
          <p className="mt-1 text-xs text-[#6E6E73]">Active catalog billing</p>
        </div>
      </div>

      {/* Recent Inventory Status Table */}
      <div className="overflow-hidden rounded-[7px] bg-white shadow-[0_6px_24px_-4px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
          <h2 className="font-display text-base font-semibold text-[#141416]">
            Inventory Snapshot
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('admin-products')}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#141416] hover:underline"
          >
            <span>Manage All Products</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {products.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#6E6E73]">No products published yet.</p>
            <button
              type="button"
              onClick={() => onNavigate('admin-create')}
              className="mt-4 cursor-pointer rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white"
            >
              Add First Product
            </button>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.05]">
            {products.map((product) => {
              const isToggling = togglingId === product.productId;
              return (
                <div
                  key={product.productId}
                  className="flex flex-col gap-3 px-6 py-3.5 transition-colors hover:bg-[#FAFAF9] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <ProductVisual
                      name={product.productName}
                      imageUrl={product.imageUrl}
                      available={product.productAvailable}
                      compact
                      className="h-11 w-14 shrink-0 rounded-[5px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        title={product.productName}
                        className="truncate font-display text-sm font-semibold text-[#141416]"
                      >
                        {product.productName}
                      </div>
                      <div className="font-mono text-[11px] text-[#6E6E73] tabular-nums">
                        {shortId(product.productId)}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <span className="whitespace-nowrap font-mono text-sm font-medium text-[#141416] tabular-nums">
                      {formatMoney(product.productPrice)}
                    </span>

                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => handleToggle(product)}
                      className={`cursor-pointer rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors ${
                        product.productAvailable
                          ? 'bg-[#ECFDF5] text-[#0F766E] hover:bg-[#D1FAE5]'
                          : 'bg-[#FFF1F2] text-[#BE123C] hover:bg-[#FFE4E6]'
                      } disabled:opacity-50`}
                    >
                      {isToggling
                        ? 'Updating...'
                        : product.productAvailable
                          ? 'Available'
                          : 'Unavailable'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
