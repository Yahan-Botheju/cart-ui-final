import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, X } from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual';
import type { AppRoute } from '../routing/router';
import type {
  GetAllProductsResponseDTO,
  ProductSummaryDTO,
  UpdateProductRequestDTO,
} from '../types/api';
import { formatMoney, shortId } from '../utils/format';

interface AdminProductsViewProps {
  pageData: GetAllProductsResponseDTO | null;
  currentPage: number;
  onPageChange: (page: number) => void;
  onNavigate: (route: AppRoute) => void;
  onUpdateProduct: (productId: string, data: UpdateProductRequestDTO) => Promise<void>;
  onToggleStatus: (productId: string, nextStatus: boolean) => Promise<void>;
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'LKR'];

export function AdminProductsView({
  pageData,
  currentPage,
  onPageChange,
  onNavigate,
  onUpdateProduct,
  onToggleStatus,
}: AdminProductsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'unavailable'>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<ProductSummaryDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCurrency, setEditCurrency] = useState('USD');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const products = pageData?.products ?? [];
  const filtered = products.filter((item) => {
    if (statusFilter === 'available' && !item.productAvailable) return false;
    if (statusFilter === 'unavailable' && item.productAvailable) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.productName.toLowerCase().includes(q) ||
      item.productDescription.toLowerCase().includes(q) ||
      item.productId.toLowerCase().includes(q)
    );
  });

  const openEditModal = (product: ProductSummaryDTO) => {
    setEditingProduct(product);
    setEditName(product.productName);
    setEditDescription(product.productDescription);
    setEditAmount(String(product.productPrice.amount));
    setEditCurrency(product.productPrice.currency || 'USD');
    setEditError(null);
  };

  const closeEditModal = () => {
    setEditingProduct(null);
    setEditError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setEditError(null);
    const parsedAmount = Number(editAmount);
    if (!editName.trim()) {
      setEditError('Product name cannot be empty.');
      return;
    }
    if (!editDescription.trim()) {
      setEditError('Product description cannot be empty.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setEditError('Price must be greater than zero.');
      return;
    }

    setSavingEdit(true);
    try {
      await onUpdateProduct(editingProduct.productId, {
        productName: editName.trim(),
        productDescription: editDescription.trim(),
        productPrice: {
          amount: Number(parsedAmount.toFixed(2)),
          currency: editCurrency.trim().toUpperCase(),
        },
      });
      closeEditModal();
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggle = async (product: ProductSummaryDTO) => {
    setTogglingId(product.productId);
    try {
      await onToggleStatus(product.productId, !product.productAvailable);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141416] sm:text-3xl">
            Product Inventory
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#6E6E73]">
            <span>{pageData ? `${pageData.totalElements} products` : 'Loading'}</span>
            <span aria-hidden="true">·</span>
            <span>Edit &amp; Status Control</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter products"
              aria-label="Filter admin products"
              className="h-10 w-56 rounded-[7px] bg-white pr-3 pl-9 text-sm text-[#141416] shadow-[0_2px_10px_-2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05] placeholder:text-[#9A9AA0] focus:ring-2 focus:ring-[#141416] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-[7px] bg-[#ECECE8] p-1">
            {(['all', 'available', 'unavailable'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`cursor-pointer whitespace-nowrap rounded-[5px] px-3 py-1.5 text-xs font-medium capitalize transition-all ${
                  statusFilter === filter
                    ? 'bg-white text-[#141416] shadow-sm'
                    : 'text-[#6E6E73] hover:text-[#141416]'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('admin-create')}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[7px] bg-[#141416] px-4 text-xs font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.28)] transition-colors hover:bg-[#27272B]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[7px] bg-white shadow-[0_6px_24px_-4px_rgba(0,0,0,0.06)]">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#6E6E73]">No products match your filter.</p>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.05]">
            {filtered.map((product) => {
              const isToggling = togglingId === product.productId;
              return (
                <div
                  key={product.productId}
                  className="flex flex-col gap-4 p-4 transition-colors hover:bg-[#FAFAF9] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <ProductVisual
                      name={product.productName}
                      imageUrl={product.imageUrl}
                      available={product.productAvailable}
                      compact
                      className="h-14 w-16 shrink-0 rounded-[7px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3
                          title={product.productName}
                          className="truncate font-display text-sm font-semibold text-[#141416] sm:text-base"
                        >
                          {product.productName}
                        </h3>
                        <span className="shrink-0 font-mono text-[11px] text-[#9A9AA0] tabular-nums">
                          {shortId(product.productId)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#6E6E73]">
                        {product.productDescription}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <span className="whitespace-nowrap font-mono text-sm font-medium text-[#141416] tabular-nums">
                      {formatMoney(product.productPrice)}
                    </span>

                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => handleToggle(product)}
                      className={`flex cursor-pointer items-center gap-2 rounded-[7px] px-3 py-1.5 text-xs font-medium transition-all ${
                        product.productAvailable
                          ? 'bg-[#ECFDF5] text-[#0F766E] hover:bg-[#D1FAE5]'
                          : 'bg-[#FFF1F2] text-[#BE123C] hover:bg-[#FFE4E6]'
                      } disabled:opacity-50`}
                    >
                      <span>
                        {isToggling
                          ? 'Updating...'
                          : product.productAvailable
                            ? 'Available'
                            : 'Unavailable'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      aria-label={`Edit ${product.productName}`}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-[#F4F4F1] px-3 py-1.5 text-xs font-medium text-[#141416] transition-colors hover:bg-[#E8E8E4]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {pageData && pageData.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="font-mono text-xs text-[#6E6E73] tabular-nums">
            Page {currentPage + 1} of {pageData.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 0}
              onClick={() => onPageChange(currentPage - 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] bg-white px-3.5 py-2 text-xs font-medium text-[#141416] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] transition-all hover:bg-[#F1F1EE] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={pageData.last}
              onClick={() => onPageChange(currentPage + 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] bg-white px-3.5 py-2 text-xs font-medium text-[#141416] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] transition-all hover:bg-[#F1F1EE] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Update Product Modal */}
      <AnimatePresence>
        {editingProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
            onClick={closeEditModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Update Product"
              className="w-full max-w-md rounded-[7px] bg-white p-6 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.24)] sm:p-7"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#141416]">
                  Update Product
                </h2>
                <button
                  type="button"
                  onClick={closeEditModal}
                  aria-label="Close modal"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] text-[#6E6E73] hover:bg-[#F4F4F1] hover:text-[#141416]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-10 w-full rounded-[7px] bg-[#F7F7F5] px-3.5 text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                    Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full rounded-[7px] bg-[#F7F7F5] p-3.5 text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                      Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="h-10 w-full rounded-[7px] bg-[#F7F7F5] px-3.5 font-mono text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                      Currency
                    </label>
                    <select
                      value={editCurrency}
                      onChange={(e) => setEditCurrency(e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-[7px] bg-[#F7F7F5] px-3 font-mono text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {editError && <p className="text-xs text-[#BE123C]">{editError}</p>}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    className="cursor-pointer rounded-[7px] px-4 py-2 text-sm font-medium text-[#6E6E73] hover:text-[#141416]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="cursor-pointer rounded-[7px] bg-[#141416] px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.3)] hover:bg-[#27272B] disabled:opacity-50"
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
