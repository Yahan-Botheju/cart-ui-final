import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, ShoppingCart, X } from 'lucide-react';
import { api } from '../api/client';
import type { ProductSummaryDTO } from '../types/api';
import { formatMoney, shortId } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  productId: string | null;
  initialProduct?: ProductSummaryDTO | null;
  onClose: () => void;
  onAddToCart: (product: ProductSummaryDTO, quantity: number) => Promise<void>;
}

export function ProductDetailModal({
  productId,
  initialProduct,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [product, setProduct] = useState<ProductSummaryDTO | null>(initialProduct ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!productId) return;
    setQuantity(1);
    setError(null);
    setProduct(initialProduct ?? null);
    setLoading(true);
    api
      .findProductById(productId)
      .then((res) => setProduct(res))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load product');
      })
      .finally(() => setLoading(false));
  }, [productId, initialProduct]);

  const handleConfirm = async () => {
    if (!product || !product.productAvailable) return;
    setSubmitting(true);
    try {
      await onAddToCart(product, quantity);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {productId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Product details"
            className="w-full max-w-2xl overflow-hidden rounded-[7px] bg-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.22)]"
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
              <span className="font-mono text-xs text-[#6E6E73] tabular-nums">
                ID {shortId(productId)}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] text-[#6E6E73] transition-colors hover:bg-[#F4F4F1] hover:text-[#141416]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loading && !product && (
              <div className="p-8 text-center text-sm text-[#6E6E73]">
                Loading product details...
              </div>
            )}

            {error && !product && (
              <div className="p-8 text-center">
                <p className="text-sm text-[#BE123C]">{error}</p>
              </div>
            )}

            {product && (
              <div className="grid grid-cols-1 md:grid-cols-2">
                <ProductVisual
                  name={product.productName}
                  imageUrl={product.imageUrl}
                  category={product.category}
                  available={product.productAvailable}
                  className="aspect-[4/3] w-full md:aspect-auto md:h-full"
                />

                <div className="flex flex-col justify-between p-6 sm:p-7">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#6E6E73]">
                      <span>{product.category || 'Object'}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          product.productAvailable ? 'text-[#0F766E]' : 'text-[#BE123C]'
                        }
                      >
                        {product.productAvailable ? 'In Stock' : 'Unavailable'}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-[#141416]">
                      {product.productName}
                    </h2>

                    <p className="mt-3 text-sm leading-relaxed text-[#6E6E73]">
                      {product.productDescription}
                    </p>
                  </div>

                  <div className="mt-8 space-y-5 border-t border-black/[0.06] pt-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#6E6E73]">Unit Price</span>
                      <span className="font-mono text-lg font-semibold text-[#141416] tabular-nums">
                        {formatMoney(product.productPrice)}
                      </span>
                    </div>

                    {product.productAvailable && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#6E6E73]">Quantity</span>
                        <div className="flex items-center gap-1 rounded-[7px] bg-[#F4F4F1] p-1">
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            aria-label="Decrease quantity"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] text-[#141416] transition-colors hover:bg-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-sm font-medium tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                            aria-label="Increase quantity"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] text-[#141416] transition-colors hover:bg-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!product.productAvailable || submitting}
                      onClick={handleConfirm}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[7px] bg-[#141416] px-5 py-3 text-sm font-medium text-white shadow-[0_4px_14px_-2px_rgba(20,20,22,0.32)] transition-all duration-150 hover:bg-[#27272B] disabled:cursor-not-allowed disabled:bg-[#E5E5E0] disabled:text-[#9A9AA0] disabled:shadow-none"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      <span>
                        {submitting
                          ? 'Processing...'
                          : product.productAvailable
                            ? 'Add to Cart'
                            : 'Currently Unavailable'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
