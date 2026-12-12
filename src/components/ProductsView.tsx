import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import type { GetAllProductsResponseDTO, ProductSummaryDTO } from '../types/api';
import { formatMoney } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductsViewProps {
  pageData: GetAllProductsResponseDTO | null;
  loading: boolean;
  error: string | null;
  currentPage: number;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onInspectProduct: (productId: string) => void;
  onPurchaseProduct: (product: ProductSummaryDTO) => void;
  addingProductId: string | null;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
}

export function ProductsView({
  pageData,
  loading,
  error,
  currentPage,
  onPageChange,
  onRetry,
  onInspectProduct,
  onPurchaseProduct,
  addingProductId,
  isAdmin = false,
  onOpenAdmin,
}: ProductsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'available'>('all');

  const products = pageData?.products ?? [];
  const filtered = products.filter((item) => {
    if (stockFilter === 'available' && !item.productAvailable) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.productName.toLowerCase().includes(q) ||
      item.productDescription.toLowerCase().includes(q) ||
      item.productId.toLowerCase().includes(q)
    );
  });

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    // If looks like a UUID, inspect directly via GET /api/v1/products/{productId}
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
      onInspectProduct(trimmed);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Compact Header & Controls */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141416] sm:text-3xl">
            Catalog
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#6E6E73]">
            <span>{pageData ? `${pageData.totalElements} items` : 'Loading'}</span>
            <span aria-hidden="true">·</span>
            <span>Direct dispatch</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleLookupSubmit} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search or paste Product ID"
              aria-label="Search products or lookup by Product ID"
              className="h-10 w-60 rounded-[7px] bg-white pr-3 pl-9 text-sm text-[#141416] shadow-[0_2px_10px_-2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05] placeholder:text-[#9A9AA0] focus:ring-2 focus:ring-[#141416] focus:outline-none sm:w-64"
            />
          </form>

          <div className="flex items-center gap-1 rounded-[7px] bg-[#ECECE8] p-1">
            <button
              type="button"
              onClick={() => setStockFilter('all')}
              className={`cursor-pointer whitespace-nowrap rounded-[5px] px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
                stockFilter === 'all'
                  ? 'bg-white text-[#141416] shadow-sm'
                  : 'text-[#6E6E73] hover:text-[#141416]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('available')}
              className={`cursor-pointer whitespace-nowrap rounded-[5px] px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
                stockFilter === 'available'
                  ? 'bg-white text-[#141416] shadow-sm'
                  : 'text-[#6E6E73] hover:text-[#141416]'
              }`}
            >
              In Stock
            </button>
          </div>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[7px] bg-[#141416] px-4 text-xs font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.3)] transition-all hover:bg-[#27272B]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Product</span>
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-8 flex items-center justify-between rounded-[7px] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <p className="text-sm text-[#BE123C]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#27272B]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !pageData && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-[7px] bg-white shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]"
            >
              <div className="aspect-[4/3] animate-pulse bg-[#EAEAE6]" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 animate-pulse rounded bg-[#EAEAE6]" />
                <div className="h-3 w-full animate-pulse rounded bg-[#F1F1EE]" />
                <div className="flex items-center justify-between pt-2">
                  <div className="h-4 w-16 animate-pulse rounded bg-[#EAEAE6]" />
                  <div className="h-9 w-24 animate-pulse rounded-[7px] bg-[#EAEAE6]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty Filter State */}
      {!loading && filtered.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center rounded-[7px] bg-white px-6 py-16 text-center shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]">
          <p className="font-display text-base font-semibold text-[#141416]">
            No matching products
          </p>
          <p className="mt-1 text-sm text-[#6E6E73]">
            Clear your search or switch page to inspect other items.
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStockFilter('all');
              }}
              className="mt-4 cursor-pointer rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white"
            >
              Reset Filter
            </button>
          )}
        </div>
      )}

      {/* 3-Column Product Grid */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {filtered.map((product, index) => {
            const isAdding = addingProductId === product.productId;
            return (
              <motion.article
                key={product.productId}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: Math.min(index * 0.04, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group flex flex-col overflow-hidden rounded-[7px] bg-white shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-8px_rgba(0,0,0,0.11),0_2px_6px_rgba(0,0,0,0.04)]"
              >
                <button
                  type="button"
                  onClick={() => onInspectProduct(product.productId)}
                  className="block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#141416]"
                >
                  <ProductVisual
                    name={product.productName}
                    imageUrl={product.imageUrl}
                    category={product.category}
                    available={product.productAvailable}
                    className="aspect-[4/3] w-full"
                  />
                </button>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6E6E73]">
                      <span>{product.category || 'Object'}</span>
                      <span
                        className={
                          product.productAvailable ? 'text-[#0F766E]' : 'text-[#BE123C]'
                        }
                      >
                        {product.productAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectProduct(product.productId)}
                      className="mt-1.5 block w-full cursor-pointer text-left"
                    >
                      <h2 className="truncate font-display text-base font-semibold tracking-tight text-[#141416] transition-colors group-hover:text-black">
                        {product.productName}
                      </h2>
                    </button>

                    <p className="mt-1 line-clamp-1 text-sm text-[#6E6E73]">
                      {product.productDescription}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/[0.05] pt-4">
                    <span className="font-mono text-sm font-medium text-[#141416] tabular-nums">
                      {formatMoney(product.productPrice)}
                    </span>

                    <button
                      type="button"
                      disabled={!product.productAvailable || isAdding}
                      onClick={() => onPurchaseProduct(product)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[7px] px-4 py-2 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416] ${
                        product.productAvailable
                          ? 'bg-[#141416] text-white shadow-[0_2px_8px_-2px_rgba(20,20,22,0.3)] hover:bg-[#27272B] active:scale-[0.98]'
                          : 'cursor-not-allowed bg-[#F1F1EE] text-[#9A9AA0]'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[2.25]" />
                      <span>
                        {isAdding
                          ? 'Adding...'
                          : product.productAvailable
                            ? 'Purchase'
                            : 'Sold Out'}
                      </span>
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pageData && pageData.totalPages > 1 && (
        <div className="mt-10 flex items-center justify-between border-t border-black/[0.06] pt-6">
          <span className="font-mono text-xs text-[#6E6E73] tabular-nums">
            Page {currentPage + 1} of {pageData.totalPages}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 0 || loading}
              onClick={() => onPageChange(currentPage - 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] bg-white px-3.5 py-2 text-xs font-medium text-[#141416] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] transition-all hover:bg-[#F1F1EE] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={pageData.last || loading}
              onClick={() => onPageChange(currentPage + 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] bg-white px-3.5 py-2 text-xs font-medium text-[#141416] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] transition-all hover:bg-[#F1F1EE] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
