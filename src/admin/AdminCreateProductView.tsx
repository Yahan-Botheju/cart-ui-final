import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import type { AppRoute } from '../routing/router';
import type { CreateProductRequestDTO } from '../types/api';

interface AdminCreateProductViewProps {
  onNavigate: (route: AppRoute) => void;
  onCreateProduct: (data: CreateProductRequestDTO) => Promise<void>;
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'LKR'];

export function AdminCreateProductView({
  onNavigate,
  onCreateProduct,
}: AdminCreateProductViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount);
    if (!name.trim()) {
      setError('Product name cannot be empty.');
      return;
    }
    if (!description.trim()) {
      setError('Product description cannot be empty.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Price must be greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateProduct({
        productName: name.trim(),
        productDescription: description.trim(),
        productPrice: {
          amount: Number(parsedAmount.toFixed(2)),
          currency: currency.trim().toUpperCase(),
        },
      });
      setName('');
      setDescription('');
      setAmount('');
      setCurrency('USD');
      onNavigate('admin-products');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create product');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141416] sm:text-3xl">
            Add Product
          </h1>
          <p className="mt-1 text-xs text-[#6E6E73]">
            Publish a new item directly to the storefront catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('admin-products')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-white px-3.5 py-2 text-xs font-medium text-[#141416] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] transition-colors hover:bg-[#F1F1EE]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Products</span>
        </button>
      </div>

      <div className="rounded-[7px] bg-white p-6 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.07)] sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#141416]">
              Product Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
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
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Precision milled anodized aluminum."
              className="w-full rounded-[7px] bg-[#F7F7F5] p-3.5 text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                Price
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="120.00"
                className="h-10 w-full rounded-[7px] bg-[#F7F7F5] px-3.5 font-mono text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#141416]">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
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

          {error && <p className="text-xs text-[#BE123C]">{error}</p>}

          <div className="flex items-center justify-end gap-3 border-t border-black/[0.06] pt-5">
            <button
              type="button"
              onClick={() => onNavigate('admin-products')}
              className="cursor-pointer rounded-[7px] px-4 py-2 text-sm font-medium text-[#6E6E73] hover:text-[#141416]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[7px] bg-[#141416] px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_14px_-2px_rgba(20,20,22,0.3)] transition-all duration-150 hover:bg-[#27272B] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{submitting ? 'Publishing...' : 'Publish Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
