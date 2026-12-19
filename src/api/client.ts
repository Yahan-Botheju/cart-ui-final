import type {
  AddItemToCartResponseDTO,
  AuthTokenResponse,
  ChangeProductStatusRequestDTO,
  ClearCartResponseDTO,
  CreateCartResponseDTO,
  CreateProductRequestDTO,
  CurrentUserResponse,
  GetAllProductsResponseDTO,
  GetCartResponseDTO,
  LoginRequest,
  ProductSummaryDTO,
  RegisterUserRequestDTO,
  RegisterUserResponseDTO,
  RemoveItemFromCartResponseDTO,
  UpdateCartItemQuantityResponseDTO,
  UpdateProductRequestDTO,
  UserRole,
} from '../types/api';
import { localStore, LocalStoreError } from './localStore';

const API_BASE_STORAGE_KEY = 'karto_api_base_url';
const ACCESS_TOKEN_STORAGE_KEY = 'karto_access_token';
const CART_ID_STORAGE_KEY = 'karto_active_cart_id';

let staticFallbackActive = false;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

function normalizeApiBase(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  if (!cleaned) return '/api/v1';
  if (/^https?:\/\/[^/]+$/i.test(cleaned)) {
    return `${cleaned}/api/v1`;
  }
  return cleaned;
}

export function getApiBaseUrl(): string {
  const stored = localStorage.getItem(API_BASE_STORAGE_KEY);
  if (stored && stored.trim()) {
    return normalizeApiBase(stored);
  }
  const envBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (envBase && envBase.trim()) {
    return normalizeApiBase(envBase);
  }
  return '/api/v1';
}

export function setApiBaseUrl(url: string): void {
  staticFallbackActive = false;
  const cleaned = url.trim().replace(/\/+$/, '');
  if (!cleaned || cleaned === '/api/v1') {
    localStorage.removeItem(API_BASE_STORAGE_KEY);
  } else {
    localStorage.setItem(API_BASE_STORAGE_KEY, normalizeApiBase(cleaned));
  }
}

export function getStoredAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function setStoredAccessToken(token: string | null): void {
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  }
}

export function getStoredCartId(): string | null {
  return localStorage.getItem(CART_ID_STORAGE_KEY);
}

export function setStoredCartId(cartId: string | null): void {
  if (cartId) {
    localStorage.setItem(CART_ID_STORAGE_KEY, cartId);
  } else {
    localStorage.removeItem(CART_ID_STORAGE_KEY);
  }
}

function extractRoleStrings(input: unknown): string[] {
  if (!input) return [];
  if (typeof input === 'string') return [input];
  if (Array.isArray(input)) {
    return input.flatMap((item) => extractRoleStrings(item));
  }
  if (typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    return [
      ...extractRoleStrings(obj.role),
      ...extractRoleStrings(obj.roles),
      ...extractRoleStrings(obj.authorities),
      ...extractRoleStrings(obj.authority),
      ...extractRoleStrings(obj.userRole),
      ...extractRoleStrings(obj.scope),
    ];
  }
  return [];
}

export function decodeRoleFromToken(token: string | null): UserRole | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const raw = parts[1].replaceAll('-', '+').replaceAll('_', '/');
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const json = JSON.parse(atob(padded)) as Record<string, unknown>;
    const roles = extractRoleStrings(json).map((r) => r.toUpperCase());
    if (roles.some((r) => r.includes('ADMIN'))) return 'ADMIN';
    if (roles.some((r) => r.includes('USER'))) return 'USER';
    return null;
  } catch {
    return null;
  }
}

export function resolveUserRole(
  currentUser: unknown,
  token: string | null
): UserRole | null {
  const fromUser = extractRoleStrings(currentUser).map((r) => r.toUpperCase());
  if (fromUser.some((r) => r.includes('ADMIN'))) return 'ADMIN';
  if (fromUser.some((r) => r.includes('USER'))) return 'USER';
  return decodeRoleFromToken(token);
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessTokenRaw(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh-token`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) {
        setStoredAccessToken(null);
        return null;
      }
      const data = (await response.json()) as AuthTokenResponse;
      setStoredAccessToken(data.accessToken);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

function executeLocalRequest<T>(
  path: string,
  method: string,
  rawBody: BodyInit | null | undefined,
  token: string | null
): T {
  const body = typeof rawBody === 'string' && rawBody ? JSON.parse(rawBody) : undefined;
  const [pathname, queryString] = path.split('?');
  const params = new URLSearchParams(queryString || '');

  try {
    if (pathname === '/auth/register' && method === 'POST') {
      return localStore.register(body) as T;
    }
    if (pathname === '/auth/login' && method === 'POST') {
      return localStore.login(body) as T;
    }
    if (pathname === '/auth/access-token' && method === 'GET') {
      return localStore.getCurrentUser(token) as T;
    }
    if (pathname === '/products' && method === 'GET') {
      const page = Number(params.get('page') ?? 0);
      const size = Number(params.get('size') ?? 6);
      return localStore.getAllProducts(page, size) as T;
    }
    if (pathname === '/products/create' && method === 'POST') {
      return localStore.createProduct(token, body) as T;
    }

    const statusMatch = pathname.match(/^\/products\/([^/]+)\/product-status$/);
    if (statusMatch && method === 'POST') {
      return localStore.changeProductStatus(
        token,
        decodeURIComponent(statusMatch[1]),
        body
      ) as T;
    }

    const productMatch = pathname.match(/^\/products\/([^/]+)$/);
    if (productMatch) {
      const productId = decodeURIComponent(productMatch[1]);
      if (method === 'GET') return localStore.findProductById(productId) as T;
      if (method === 'PUT') return localStore.updateProduct(token, productId, body) as T;
    }

    if (pathname === '/carts' && method === 'POST') {
      return localStore.createCart(token, body?.currency) as T;
    }

    const cartItemsMatch = pathname.match(/^\/carts\/([^/]+)\/items$/);
    if (cartItemsMatch) {
      const cartId = decodeURIComponent(cartItemsMatch[1]);
      if (method === 'POST') {
        return localStore.addItemToCart(token, cartId, body.productId, body.quantity) as T;
      }
      if (method === 'DELETE') {
        return localStore.clearCart(token, cartId) as T;
      }
    }

    const cartItemMatch = pathname.match(/^\/carts\/([^/]+)\/items\/([^/]+)$/);
    if (cartItemMatch) {
      const cartId = decodeURIComponent(cartItemMatch[1]);
      const productId = decodeURIComponent(cartItemMatch[2]);
      if (method === 'PATCH') {
        return localStore.updateCartItemQuantity(token, cartId, productId, body.quantity) as T;
      }
      if (method === 'DELETE') {
        return localStore.removeItemFromCart(token, cartId, productId) as T;
      }
    }

    const cartMatch = pathname.match(/^\/carts\/([^/]+)$/);
    if (cartMatch && method === 'GET') {
      return localStore.getCart(token, decodeURIComponent(cartMatch[1])) as T;
    }

    throw new ApiError(404, 'Endpoint not found');
  } catch (err: unknown) {
    if (err instanceof LocalStoreError) {
      throw new ApiError(err.status, err.message);
    }
    throw err;
  }
}

const ALLOW_LOCAL_FALLBACK =
  (import.meta.env.VITE_DISABLE_LOCAL_FALLBACK as string | undefined) !== 'true';

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean; retryOn401?: boolean } = {}
): Promise<T> {
  const { auth = false, retryOn401 = true, headers, ...fetchOptions } = options;
  const token = getStoredAccessToken();
  const baseUrl = getApiBaseUrl();
  const method = (fetchOptions.method || 'GET').toUpperCase();

  if (ALLOW_LOCAL_FALLBACK && staticFallbackActive && baseUrl === '/api/v1') {
    return executeLocalRequest<T>(path, method, fetchOptions.body, token);
  }

  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (auth && token) {
    mergedHeaders.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...fetchOptions,
      headers: mergedHeaders,
      credentials: 'include',
    });
  } catch (err: unknown) {
    if (ALLOW_LOCAL_FALLBACK && baseUrl === '/api/v1') {
      staticFallbackActive = true;
      return executeLocalRequest<T>(path, method, fetchOptions.body, token);
    }
    throw err;
  }

  if (res.status === 401 && auth && retryOn401 && token) {
    const refreshed = await refreshAccessTokenRaw();
    if (refreshed) {
      return request<T>(path, { ...options, retryOn401: false });
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();

  const isStaticHostFallback =
    ALLOW_LOCAL_FALLBACK &&
    baseUrl === '/api/v1' &&
    (contentType.includes('text/html') ||
      text.trimStart().startsWith('<!') ||
      ((res.status === 404 || res.status === 405) && !contentType.includes('application/json')));

  if (isStaticHostFallback) {
    staticFallbackActive = true;
    return executeLocalRequest<T>(path, method, fetchOptions.body, token);
  }

  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text };
    }
  }

  if (!res.ok) {
    const errObj = parsed as { message?: string; error?: string } | null;
    throw new ApiError(
      res.status,
      errObj?.message || errObj?.error || `Request failed (${res.status})`
    );
  }

  return parsed as T;
}

export const api = {
  // AuthController
  register: (body: RegisterUserRequestDTO) =>
    request<RegisterUserResponseDTO>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: async (body: LoginRequest) => {
    const data = await request<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setStoredAccessToken(data.accessToken);
    return data;
  },

  refreshToken: async () => {
    const data = await request<AuthTokenResponse>('/auth/refresh-token', {
      method: 'POST',
    });
    setStoredAccessToken(data.accessToken);
    return data;
  },

  getCurrentUser: () =>
    request<CurrentUserResponse>('/auth/access-token', {
      method: 'GET',
      auth: true,
    }),

  // ProductController
  getAllProducts: (page = 0, size = 6) =>
    request<GetAllProductsResponseDTO>(`/products?page=${page}&size=${size}`, {
      method: 'GET',
    }),

  findProductById: (productId: string) =>
    request<ProductSummaryDTO>(`/products/${encodeURIComponent(productId)}`, {
      method: 'GET',
    }),

  createProduct: (body: CreateProductRequestDTO) =>
    request<ProductSummaryDTO>('/products/create', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(body),
    }),

  updateProduct: (productId: string, body: UpdateProductRequestDTO) =>
    request<ProductSummaryDTO>(`/products/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(body),
    }),

  changeProductStatus: (productId: string, body: ChangeProductStatusRequestDTO) =>
    request<ProductSummaryDTO>(`/products/${encodeURIComponent(productId)}/product-status`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(body),
    }),

  // CartController
  createCart: (currency: string) =>
    request<CreateCartResponseDTO>('/carts', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ currency }),
    }),

  getCart: (cartId: string) =>
    request<GetCartResponseDTO>(`/carts/${encodeURIComponent(cartId)}`, {
      method: 'GET',
      auth: true,
    }),

  addItemToCart: (cartId: string, productId: string, quantity: number) =>
    request<AddItemToCartResponseDTO>(`/carts/${encodeURIComponent(cartId)}/items`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ productId, quantity }),
    }),

  updateCartItemQuantity: (cartId: string, productId: string, quantity: number) =>
    request<UpdateCartItemQuantityResponseDTO>(
      `/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(productId)}`,
      {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify({ quantity }),
      }
    ),

  removeItemFromCart: (cartId: string, productId: string) =>
    request<RemoveItemFromCartResponseDTO>(
      `/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(productId)}`,
      {
        method: 'DELETE',
        auth: true,
      }
    ),

  clearCart: (cartId: string) =>
    request<ClearCartResponseDTO>(`/carts/${encodeURIComponent(cartId)}/items`, {
      method: 'DELETE',
      auth: true,
    }),
};
