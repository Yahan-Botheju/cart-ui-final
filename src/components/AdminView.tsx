import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Pencil,
  Plus,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  CreateProductRequestDTO,
  CurrentUserResponse,
  GetAllProductsResponseDTO,
  ProductSummaryDTO,
  UpdateProductRequestDTO,
} from '../types/api';
import { formatMoney, shortId } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface AdminViewProps {
  user: CurrentUserResponse | null;
  pageData: GetAllProductsResponseDTO | null;
  currentPage: number;
  onPageChange: (page: number) => void;
  onOpenAuth: () => void;
  onCreateProduct: (data: CreateProductRequestDTO) => Promise<void>;
  onUpdateProduct: (productId: string, data: UpdateProductRequestDTO) => Promise<void>;
  onToggleStatus: (productId: string, nextStatus: boolean) => Promise<void>;
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'LKR'];

export function AdminView({
  user,
  pageData,
  currentPage,
  onPageChange,
  onOpenAuth,
  onCreateProduct,
  onUpdateProduct,
  onToggleStatus,
}: AdminViewProps) {
  const products = pageData?.products ?? [];

  // Inline Create Product Form State
  const [createName, setCreateName] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createAmount, setCreateAmount] = useState('');
  const [createCurrency, setCreateCurrency] = useState('USD');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Edit Product Modal State
  const [editingProduct, setEditingProduct] = useState<ProductSummaryDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCurrency, setEditCurrency] = useState('USD');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const explicitlyNonAdmin = user !== null && user.role === 'USER';

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-[7px] bg-white p-10 text-center shadow-[0_8px_30px_-6px_rgba(0,0,0,0.08)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[7px] bg-[#F4F4F1] text-[#141416]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-[#141416]">
            Admin Sign In Required
          </h1>
          <p className="mt-2 text-sm text-[#6E6E73]">
            Product creation, editing, and status operations require an administrator account.
          </p>
          <div className="mt-6 flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenAuth}
              className="cursor-pointer rounded-[7px] bg-[#141416] px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.3)] transition-all hover:bg-[#27272B]"
            >
              Sign In as Admin
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (explicitlyNonAdmin) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-[7px] bg-white p-10 text-center shadow-[0_8px_30px_-6px_rgba(0,0,0,0.08)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[7px] bg-[#FFF1F2] text-[#BE123C]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-[#141416]">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-[#6E6E73]">
            Signed in as {user.email} (Customer). Switch to an Admin account to add or manage products.
          </p>
          <div className="mt-6 flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenAuth}
              className="cursor-pointer rounded-[7px] bg-[#141416] px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_12px_-2px_rgba(20,20,22,0.3)] transition-all hover:bg-[#27272B]"
            >
              Switch Account
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const parsedAmount = Number(createAmount);
    if (!createName.trim()) {
      setCreateError('Product name cannot be empty.');
      return;
    }
    if (!createDescription.trim()) {
      setCreateError('Product description cannot be empty.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setCreateError('Price must be greater than zero.');
      return;
    }

    setCreating(true);
    try {
      await onCreateProduct({
        productName: createName.trim(),
        productDescription: createDescription.trim(),
        productPrice: {
          amount: Number(parsedAmount.toFixed(2)),
          currency: createCurrency.trim().toUpperCase(),
        },
      });
      setCreateName('');
      setCreateDescription('');
      setCreateAmount('');
      setCreateCurrency('USD');
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create product');
    } finally {
      setCreating(false);
    }
  };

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
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#141416] sm:text-3xl">
          Product Operations
        </h1>
        <div className="mt-1 flex items-center gap-2 text-xs text-[#6E6E73]">
          <span>Create</span>
          <span aria-hidden="true">·</span>
          <span>Update</span>
          <span aria-hidden="true">·</span>
          <span>Status Control</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Always-Visible Add Product Panel */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-[7px] bg-white p-6 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.07)]">
            <h2 className="font-display text-base font-bold text-[#141416]">
              Add Product
            </h2>
            <p className="mt-0.5 text-xs text-[#6E6E73]">
              Publish a new item to the catalog.
            </p>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="Minimalist Desk Tray"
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
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  placeholder="Precision milled anodized aluminum."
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
                    value={createAmount}
                    onChange={(e) => setCreateAmount(e.target.value)}
                    placeholder="120.00"
                    className="h-10 w-full rounded-[7px] bg-[#F7F7F5] px-3.5 font-mono text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                    Currency
                  </label>
                  <select
                    value={createCurrency}
                    onChange={(e) => setCreateCurrency(e.target.value)}
                    className="h-10 w-full cursor-pointer rounded-[7px] bg-[#F7F7F5] px-2.5 font-mono text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {createError && <p className="text-xs text-[#BE123C]">{createError}</p>}

              <button
                type="submit"
                disabled={creating}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[7px] bg-[#141416] px-4 py-2.5 text-sm font-medium text-white shadow-[0_4px_14px_-2px_rgba(20,20,22,0.3)] transition-all duration-150 hover:bg-[#27272B] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>{creating ? 'Adding...' : 'Add Product'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right: Product Inventory List */}
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-[7px] bg-white shadow-[0_6px_24px_-4px_rgba(0,0,0,0.06)]">
            <div className="divide-y divide-black/[0.05]">
              {products.map((product) => {
                const isToggling = togglingId === product.productId;
                return (
                  <div
                    key={product.productId}
                    className="flex flex-col gap-4 p-4 transition-colors hover:bg-[#FAFAF9] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <ProductVisual
                        name={product.productName}
                        imageUrl={product.imageUrl}
                        available={product.productAvailable}
                        className="h-14 w-16 shrink-0 rounded-[7px]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-display text-sm font-semibold text-[#141416] sm:text-base">
                            {product.productName}
                          </h3>
                          <span className="font-mono text-[11px] text-[#9A9AA0] tabular-nums">
                            {shortId(product.productId)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[#6E6E73]">
                          {product.productDescription}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="font-mono text-sm font-medium text-[#141416] tabular-nums">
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
          </div>

          {pageData && pageData.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between pt-2">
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
        </div>
      </div>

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
    </section>
  );
}
