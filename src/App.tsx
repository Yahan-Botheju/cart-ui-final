import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { AdminCreateProductView } from './admin/AdminCreateProductView';
import { AdminDashboard } from './admin/AdminDashboard';
import { AdminLayout } from './admin/AdminLayout';
import { AdminProductsView } from './admin/AdminProductsView';
import {
  api,
  ApiError,
  getStoredAccessToken,
  getStoredCartId,
  resolveUserRole,
  setStoredAccessToken,
  setStoredCartId,
} from './api/client';
import { AccountModal } from './components/AccountModal';
import { AuthModal } from './components/AuthModal';
import { LoginView } from './components/LoginView';
import { ProductDetailModal } from './components/ProductDetailModal';
import {
  getEffectiveRole,
  isAdminRoute,
  isUserProtectedRoute,
  resolveAuthorizedRoute,
  useAppRouter,
} from './routing/router';
import type {
  CreateProductRequestDTO,
  CurrentUserResponse,
  GetAllProductsResponseDTO,
  GetCartResponseDTO,
  ProductSummaryDTO,
  UpdateProductRequestDTO,
} from './types/api';
import { UserCartView } from './user/UserCartView';
import { UserDashboard } from './user/UserDashboard';
import { UserLayout } from './user/UserLayout';
import { UserProductsView } from './user/UserProductsView';

interface PendingPurchase {
  product: ProductSummaryDTO;
  quantity: number;
}

export default function App() {
  const { route, navigate } = useAppRouter();

  // Products state
  const [currentPage, setCurrentPage] = useState(0);
  const [pageData, setPageData] = useState<GetAllProductsResponseDTO | null>(null);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [inspectedProductId, setInspectedProductId] = useState<string | null>(null);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);

  // Auth state
  const [user, setUser] = useState<CurrentUserResponse | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [authContextMessage, setAuthContextMessage] = useState<string | null>(null);
  const [loginMessage, setLoginMessage] = useState<string | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  // Cart state
  const [cart, setCart] = useState<GetCartResponseDTO | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);

  // Deferred purchase when unauthenticated user clicks Purchase / Add to Cart
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase | null>(null);

  // Floating toast notification
  const [toast, setToast] = useState<{ text: string; tone: 'neutral' | 'error' } | null>(null);

  const showToast = useCallback((text: string, tone: 'neutral' | 'error' = 'neutral') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  const loadProducts = useCallback(async (page: number) => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const res = await api.getAllProducts(page, 6);
      setPageData(res);
    } catch (err: unknown) {
      setProductsError(err instanceof Error ? err.message : 'Unable to load products');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadActiveCart = useCallback(async () => {
    const storedCartId = getStoredCartId();
    if (!storedCartId) {
      setCart(null);
      return;
    }
    setCartLoading(true);
    setCartError(null);
    try {
      const data = await api.getCart(storedCartId);
      setCart(data);
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
        setStoredCartId(null);
        setCart(null);
      } else {
        setCartError(err instanceof Error ? err.message : 'Unable to load cart');
      }
    } finally {
      setCartLoading(false);
    }
  }, []);

  const hydrateSession = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      return null;
    }
    try {
      const current = await api.getCurrentUser();
      const resolvedRole = resolveUserRole(current, getStoredAccessToken()) ?? 'USER';
      const resolvedUser: CurrentUserResponse = {
        ...current,
        role: resolvedRole,
      };
      setUser(resolvedUser);
      return resolvedUser;
    } catch {
      setStoredAccessToken(null);
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    loadProducts(currentPage);
  }, [currentPage, loadProducts]);

  useEffect(() => {
    let active = true;
    hydrateSession()
      .then((resolved) => {
        if (!active) return;
        if (resolved && getEffectiveRole(resolved) === 'USER') {
          loadActiveCart();
        }
      })
      .finally(() => {
        if (active) setSessionReady(true);
      });
    return () => {
      active = false;
    };
  }, [hydrateSession, loadActiveCart]);

  // Strict Role-Based URL Route Guard
  useEffect(() => {
    if (!sessionReady) return;
    const resolution = resolveAuthorizedRoute(route, user, sessionReady);
    if (resolution.route !== route) {
      if (resolution.route === 'login' && resolution.deniedMessage) {
        setLoginMessage(resolution.deniedMessage);
      } else if (resolution.deniedMessage) {
        showToast(resolution.deniedMessage, 'error');
      }
      navigate(resolution.route, true);
    }
  }, [route, user, sessionReady, navigate, showToast]);

  const executeAddToCart = useCallback(
    async (product: ProductSummaryDTO, quantity: number) => {
      setAddingProductId(product.productId);
      try {
        let activeCartId = getStoredCartId();
        if (!activeCartId) {
          const created = await api.createCart(product.productPrice.currency || 'USD');
          activeCartId = created.cartId;
          setStoredCartId(activeCartId);
        }
        await api.addItemToCart(activeCartId, product.productId, quantity);
        await loadActiveCart();
        showToast(`Added ${product.productName} to cart`);
      } catch (err: unknown) {
        showToast(err instanceof Error ? err.message : 'Could not add item to cart', 'error');
      } finally {
        setAddingProductId(null);
      }
    },
    [loadActiveCart, showToast]
  );

  const handlePurchaseAttempt = useCallback(
    async (product: ProductSummaryDTO, quantity = 1) => {
      if (!product.productAvailable) return;
      if (!user) {
        setPendingPurchase({ product, quantity });
        setAuthInitialMode('login');
        setAuthContextMessage(
          'Sign in to purchase this item. New customer? Switch to Register.'
        );
        setAuthModalOpen(true);
        return;
      }
      await executeAddToCart(product, quantity);
    },
    [user, executeAddToCart]
  );

  const handleAuthSuccess = async () => {
    const resolved = await hydrateSession();
    setLoginMessage(null);

    if (!resolved) return;

    const role = getEffectiveRole(resolved);
    if (role === 'ADMIN') {
      setPendingPurchase(null);
      setCart(null);
      showToast(`Signed in as ${resolved.email} (Admin)`);
      navigate('admin-dashboard', true);
      return;
    }

    await loadActiveCart();
    if (pendingPurchase) {
      const queued = pendingPurchase;
      setPendingPurchase(null);
      navigate('products', true);
      await executeAddToCart(queued.product, queued.quantity);
    } else {
      showToast(`Signed in as ${resolved.email}`);
      if (route === 'login' || isAdminRoute(route)) {
        navigate('user-dashboard', true);
      }
    }
  };

  const handleSignOut = () => {
    setStoredAccessToken(null);
    setStoredCartId(null);
    setUser(null);
    setCart(null);
    setPendingPurchase(null);
    setLoginMessage(null);
    navigate('products', true);
    showToast('Signed out');
  };

  const handleCreateCart = async (currency: string) => {
    setCartError(null);
    try {
      const created = await api.createCart(currency);
      setStoredCartId(created.cartId);
      await loadActiveCart();
      showToast(`Created ${created.currency} cart`);
    } catch (err: unknown) {
      setCartError(err instanceof Error ? err.message : 'Could not create cart');
    }
  };

  const handleLoadCartById = async (cartId: string) => {
    setCartError(null);
    setCartLoading(true);
    try {
      const loaded = await api.getCart(cartId);
      setStoredCartId(loaded.cartId);
      setCart(loaded);
      showToast('Cart loaded');
    } catch (err: unknown) {
      setCartError(err instanceof Error ? err.message : 'Cart not found');
    } finally {
      setCartLoading(false);
    }
  };

  const handleUpdateQuantity = async (productId: string, quantity: number) => {
    if (!cart) return;
    try {
      await api.updateCartItemQuantity(cart.cartId, productId, quantity);
      await loadActiveCart();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update quantity', 'error');
    }
  };

  const handleRemoveItem = async (productId: string) => {
    if (!cart) return;
    try {
      await api.removeItemFromCart(cart.cartId, productId);
      await loadActiveCart();
      showToast('Item removed');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to remove item', 'error');
    }
  };

  const handleClearCart = async () => {
    if (!cart) return;
    try {
      await api.clearCart(cart.cartId);
      await loadActiveCart();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to clear cart', 'error');
    }
  };

  // Admin handlers
  const handleCreateProduct = async (data: CreateProductRequestDTO) => {
    await api.createProduct(data);
    await loadProducts(0);
    setCurrentPage(0);
    showToast('Product created');
  };

  const handleUpdateProduct = async (productId: string, data: UpdateProductRequestDTO) => {
    await api.updateProduct(productId, data);
    await loadProducts(currentPage);
    if (cart) await loadActiveCart();
    showToast('Product updated');
  };

  const handleToggleProductStatus = async (productId: string, nextStatus: boolean) => {
    try {
      await api.changeProductStatus(productId, { productStatus: nextStatus });
      await loadProducts(currentPage);
      if (cart) await loadActiveCart();
      showToast(nextStatus ? 'Marked available' : 'Marked unavailable');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const cartItemCount =
    cart?.cartItemSnapshotDTOS.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  const inspectedInitial =
    pageData?.products.find((p) => p.productId === inspectedProductId) ?? null;

  const effectiveRole = getEffectiveRole(user);

  const renderWorkspace = () => {
    if (!sessionReady && (isAdminRoute(route) || isUserProtectedRoute(route))) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] text-sm text-[#6E6E73]">
          Verifying access...
        </div>
      );
    }

    if (route === 'login') {
      return (
        <LoginView
          contextMessage={loginMessage}
          onSuccess={handleAuthSuccess}
          onNavigate={(next) => {
            setLoginMessage(null);
            navigate(next);
          }}
          onApiBaseChanged={() => {
            setCurrentPage(0);
            loadProducts(0);
          }}
        />
      );
    }

    // Strict Admin Shell (ADMIN role only)
    if (effectiveRole === 'ADMIN' && user && isAdminRoute(route)) {
      return (
        <AdminLayout
          currentRoute={route}
          onNavigate={(next) => navigate(next)}
          user={user}
          onOpenAccount={() => setAccountModalOpen(true)}
          onSignOut={handleSignOut}
        >
          <AnimatePresence mode="wait">
            {route === 'admin-dashboard' && (
              <motion.div
                key="admin-dashboard"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <AdminDashboard
                  pageData={pageData}
                  onNavigate={(next) => navigate(next)}
                  onToggleStatus={handleToggleProductStatus}
                />
              </motion.div>
            )}

            {route === 'admin-products' && (
              <motion.div
                key="admin-products"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <AdminProductsView
                  pageData={pageData}
                  currentPage={currentPage}
                  onPageChange={setCurrentPage}
                  onNavigate={(next) => navigate(next)}
                  onUpdateProduct={handleUpdateProduct}
                  onToggleStatus={handleToggleProductStatus}
                />
              </motion.div>
            )}

            {route === 'admin-create' && (
              <motion.div
                key="admin-create"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <AdminCreateProductView
                  onNavigate={(next) => navigate(next)}
                  onCreateProduct={handleCreateProduct}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </AdminLayout>
      );
    }

    // Separate User Storefront & Customer Workspace Shell
    return (
      <UserLayout
        currentRoute={route}
        onNavigate={(next) => navigate(next)}
        user={user}
        cart={cart}
        cartCount={cartItemCount}
        onOpenAuth={() => {
          setPendingPurchase(null);
          setAuthInitialMode('login');
          setAuthContextMessage(null);
          setAuthModalOpen(true);
        }}
        onOpenAccount={() => setAccountModalOpen(true)}
      >
        <AnimatePresence mode="wait">
          {route === 'user-dashboard' && user && (
            <motion.div
              key="user-dashboard"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <UserDashboard
                user={user}
                cart={cart}
                pageData={pageData}
                onNavigate={(next) => navigate(next)}
                onOpenAccount={() => setAccountModalOpen(true)}
              />
            </motion.div>
          )}

          {route === 'user-cart' && (
            <motion.div
              key="user-cart"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <UserCartView
                user={user}
                cart={cart}
                loading={cartLoading}
                error={cartError}
                onOpenAuth={(mode) => {
                  setPendingPurchase(null);
                  setAuthInitialMode(mode);
                  setAuthContextMessage(null);
                  setAuthModalOpen(true);
                }}
                onCreateCart={handleCreateCart}
                onLoadCartById={handleLoadCartById}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onBrowseProducts={() => navigate('products')}
              />
            </motion.div>
          )}

          {(route === 'products' || (!isAdminRoute(route) && route !== 'user-dashboard' && route !== 'user-cart')) && (
            <motion.div
              key="user-products"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <UserProductsView
                pageData={pageData}
                loading={productsLoading}
                error={productsError}
                currentPage={currentPage}
                onPageChange={setCurrentPage}
                onRetry={() => loadProducts(currentPage)}
                onInspectProduct={setInspectedProductId}
                onPurchaseProduct={(product) => handlePurchaseAttempt(product, 1)}
                addingProductId={addingProductId}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </UserLayout>
    );
  };

  return (
    <>
      {renderWorkspace()}

      <ProductDetailModal
        productId={inspectedProductId}
        initialProduct={inspectedInitial}
        onClose={() => setInspectedProductId(null)}
        onAddToCart={handlePurchaseAttempt}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authInitialMode}
        contextMessage={authContextMessage}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingPurchase(null);
        }}
        onSuccess={handleAuthSuccess}
        onApiBaseChanged={() => {
          setCurrentPage(0);
          loadProducts(0);
        }}
      />

      <AccountModal
        open={accountModalOpen}
        user={user}
        onClose={() => setAccountModalOpen(false)}
        onSignOut={handleSignOut}
        onSessionRefreshed={async () => {
          const refreshed = await hydrateSession();
          await loadProducts(currentPage);
          if (refreshed && getEffectiveRole(refreshed) === 'USER') {
            await loadActiveCart();
          }
        }}
      />

      {/* Minimal Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={`fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-[7px] px-4 py-3 text-xs font-medium shadow-[0_12px_32px_-6px_rgba(0,0,0,0.25)] ${
              toast.tone === 'error'
                ? 'bg-[#BE123C] text-white'
                : 'bg-[#141416] text-white'
            }`}
          >
            {toast.tone === 'error' ? (
              <X className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
