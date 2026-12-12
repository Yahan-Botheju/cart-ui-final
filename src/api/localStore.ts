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
} from '../types/api';

const PRODUCTS_KEY = 'karto_static_products';
const USERS_KEY = 'karto_static_users';
const CARTS_KEY = 'karto_static_carts';

interface LocalUser {
  userId: string;
  email: string;
  password: string;
  role: 'USER' | 'ADMIN';
  active: boolean;
}

interface LocalCartItem {
  productId: string;
  quantity: number;
}

interface LocalCart {
  cartId: string;
  ownerId: string;
  currency: string;
  items: LocalCartItem[];
}

const CURRENCY_RATES_FROM_USD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  LKR: 300,
};

function convertAmount(amount: number, fromCurrency: string, toCurrency: string): number {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to) return Number(amount.toFixed(2));
  const fromRate = CURRENCY_RATES_FROM_USD[from] ?? 1;
  const toRate = CURRENCY_RATES_FROM_USD[to] ?? 1;
  return Number(((amount / fromRate) * toRate).toFixed(2));
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const INITIAL_PRODUCTS: ProductSummaryDTO[] = [
  {
    productId: 'a1b2c3d4-1111-4000-8000-000000000001',
    productName: 'Matte Gooseneck Kettle',
    productDescription: 'Variable temperature pour-over kettle in powder-coated stainless steel.',
    productPrice: { amount: 145.0, currency: 'USD' },
    productAvailable: true,
    imageUrl: '/src/assets/images/product_ceramic_kettle_1796886350661.jpg',
    category: 'Kitchen',
  },
  {
    productId: 'a1b2c3d4-2222-4000-8000-000000000002',
    productName: 'Cantilever Desk Lamp',
    productDescription: 'Brushed anodized aluminum luminaire with stepless warm dimming.',
    productPrice: { amount: 220.0, currency: 'USD' },
    productAvailable: true,
    imageUrl: '/src/assets/images/product_desk_lamp_1796886352943.jpg',
    category: 'Lighting',
  },
  {
    productId: 'a1b2c3d4-3333-4000-8000-000000000003',
    productName: 'Acoustic Studio Speaker',
    productDescription: 'Balanced stereo wireless monitor wrapped in woven charcoal wool.',
    productPrice: { amount: 340.0, currency: 'USD' },
    productAvailable: true,
    imageUrl: '/src/assets/images/product_audio_speaker_1796886353594.jpg',
    category: 'Audio',
  },
  {
    productId: 'a1b2c3d4-4444-4000-8000-000000000004',
    productName: 'Monolith 65% Keyboard',
    productDescription: 'CNC-milled silver aluminum deck with hot-swap tactile switches.',
    productPrice: { amount: 265.0, currency: 'USD' },
    productAvailable: true,
    imageUrl: '/src/assets/images/product_mechanical_keyboard_1796886355424.jpg',
    category: 'Hardware',
  },
  {
    productId: 'a1b2c3d4-5555-4000-8000-000000000005',
    productName: 'Titanium Field Watch',
    productDescription: 'Grade-2 brushed titanium case, sapphire glass, automatic caliber.',
    productPrice: { amount: 410.0, currency: 'USD' },
    productAvailable: true,
    imageUrl: '/src/assets/images/product_watch_chronograph_1796886353039.jpg',
    category: 'Timepieces',
  },
  {
    productId: 'a1b2c3d4-6666-4000-8000-000000000006',
    productName: 'Smoked Pour-Over Carafe',
    productDescription: 'Hand-blown borosilicate brewer fitted with a turned walnut collar.',
    productPrice: { amount: 88.0, currency: 'USD' },
    productAvailable: true,
    imageUrl: '/src/assets/images/product_glass_carafe_1796886353956.jpg',
    category: 'Kitchen',
  },
  {
    productId: 'a1b2c3d4-7777-4000-8000-000000000007',
    productName: 'Precision Aluminum Tray',
    productDescription: 'Bead-blasted desk organizer tray milled from solid 6061 billet.',
    productPrice: { amount: 64.0, currency: 'USD' },
    productAvailable: true,
    category: 'Workspace',
  },
  {
    productId: 'a1b2c3d4-8888-4000-8000-000000000008',
    productName: 'Studio Reference Stand',
    productDescription: 'Weighted cast-iron desktop stand for compact monitors and audio gear.',
    productPrice: { amount: 115.0, currency: 'USD' },
    productAvailable: false,
    category: 'Audio',
  },
];

function readProducts(): ProductSummaryDTO[] {
  const raw = localStorage.getItem(PRODUCTS_KEY);
  if (!raw) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(INITIAL_PRODUCTS));
    return [...INITIAL_PRODUCTS];
  }
  try {
    return JSON.parse(raw) as ProductSummaryDTO[];
  } catch {
    return [...INITIAL_PRODUCTS];
  }
}

function writeProducts(products: ProductSummaryDTO[]): void {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

function readUsers(): LocalUser[] {
  const raw = localStorage.getItem(USERS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as LocalUser[];
  } catch {
    return [];
  }
}

function writeUsers(users: LocalUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readCarts(): Record<string, LocalCart> {
  const raw = localStorage.getItem(CARTS_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, LocalCart>;
  } catch {
    return {};
  }
}

function writeCarts(carts: Record<string, LocalCart>): void {
  localStorage.setItem(CARTS_KEY, JSON.stringify(carts));
}

function encodeToken(user: LocalUser): string {
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      sub: user.userId,
      email: user.email,
      role: user.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  );
  return `${header}.${payload}.local`;
}

function decodeToken(token: string | null): LocalUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(atob(parts[1])) as { sub?: string; email?: string };
    const users = readUsers();
    return users.find((u) => u.userId === payload.sub || u.email === payload.email) ?? null;
  } catch {
    return null;
  }
}

export class LocalStoreError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function requireAuthUser(token: string | null): LocalUser {
  const user = decodeToken(token);
  if (!user) {
    throw new LocalStoreError(401, 'Please sign in first.');
  }
  return user;
}

function requireAdminUser(token: string | null): LocalUser {
  const user = requireAuthUser(token);
  if (user.role !== 'ADMIN') {
    throw new LocalStoreError(403, 'Admin access is required');
  }
  return user;
}

export const localStore = {
  register(body: RegisterUserRequestDTO): RegisterUserResponseDTO {
    const email = body.email.trim().toLowerCase();
    if (!email || !body.password || body.password.length < 8) {
      throw new LocalStoreError(400, 'Valid email and password (min 8 chars) are required.');
    }
    const users = readUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new LocalStoreError(409, 'An account with this email already exists.');
    }
    const hasAdmin = users.some((u) => u.role === 'ADMIN');
    const created: LocalUser = {
      userId: generateId(),
      email,
      password: body.password,
      role: hasAdmin ? 'USER' : 'ADMIN',
      active: true,
    };
    users.push(created);
    writeUsers(users);
    return {
      userId: created.userId,
      email: created.email,
      active: created.active,
    };
  },

  login(body: LoginRequest): AuthTokenResponse {
    const email = body.email.trim().toLowerCase();
    const users = readUsers();
    const found = users.find((u) => u.email.toLowerCase() === email);
    if (!found || found.password !== body.password) {
      throw new LocalStoreError(401, 'Invalid email or password.');
    }
    return {
      accessToken: encodeToken(found),
      tokenType: 'Bearer',
    };
  },

  getCurrentUser(token: string | null): CurrentUserResponse {
    const user = requireAuthUser(token);
    return {
      userId: user.userId,
      email: user.email,
      role: user.role,
      active: user.active,
    };
  },

  getAllProducts(page = 0, size = 6): GetAllProductsResponseDTO {
    const all = readProducts();
    const safeSize = Math.max(1, size);
    const totalElements = all.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / safeSize));
    const safePage = Math.max(0, Math.min(page, totalPages - 1));
    const start = safePage * safeSize;
    return {
      products: all.slice(start, start + safeSize),
      page: safePage,
      size: safeSize,
      totalElements,
      totalPages,
      last: safePage >= totalPages - 1,
    };
  },

  findProductById(productId: string): ProductSummaryDTO {
    const found = readProducts().find((p) => p.productId === productId);
    if (!found) {
      throw new LocalStoreError(404, 'Product not found');
    }
    return found;
  },

  createProduct(token: string | null, body: CreateProductRequestDTO): ProductSummaryDTO {
    requireAdminUser(token);
    const products = readProducts();
    const created: ProductSummaryDTO = {
      productId: generateId(),
      productName: body.productName.trim(),
      productDescription: body.productDescription.trim(),
      productPrice: {
        amount: Number(body.productPrice.amount),
        currency: (body.productPrice.currency || 'USD').toUpperCase(),
      },
      productAvailable: true,
    };
    products.unshift(created);
    writeProducts(products);
    return created;
  },

  updateProduct(
    token: string | null,
    productId: string,
    body: UpdateProductRequestDTO
  ): ProductSummaryDTO {
    requireAdminUser(token);
    const products = readProducts();
    const idx = products.findIndex((p) => p.productId === productId);
    if (idx === -1) {
      throw new LocalStoreError(404, 'Product not found');
    }
    const updated: ProductSummaryDTO = {
      ...products[idx],
      productName: body.productName.trim(),
      productDescription: body.productDescription.trim(),
      productPrice: {
        amount: Number(body.productPrice.amount),
        currency: (body.productPrice.currency || 'USD').toUpperCase(),
      },
    };
    products[idx] = updated;
    writeProducts(products);
    return updated;
  },

  changeProductStatus(
    token: string | null,
    productId: string,
    body: ChangeProductStatusRequestDTO
  ): ProductSummaryDTO {
    requireAdminUser(token);
    const products = readProducts();
    const idx = products.findIndex((p) => p.productId === productId);
    if (idx === -1) {
      throw new LocalStoreError(404, 'Product not found');
    }
    products[idx] = {
      ...products[idx],
      productAvailable: Boolean(body.productStatus),
    };
    writeProducts(products);
    return products[idx];
  },

  createCart(token: string | null, currency: string): CreateCartResponseDTO {
    const user = requireAuthUser(token);
    const carts = readCarts();
    const cartId = generateId();
    const normCurrency = (currency || 'USD').toUpperCase();
    carts[cartId] = {
      cartId,
      ownerId: user.userId,
      currency: normCurrency,
      items: [],
    };
    writeCarts(carts);
    return {
      cartId,
      currency: normCurrency,
      cartEmpty: true,
    };
  },

  getCart(token: string | null, cartId: string): GetCartResponseDTO {
    const user = requireAuthUser(token);
    const carts = readCarts();
    const cart = carts[cartId];
    if (!cart || cart.ownerId !== user.userId) {
      throw new LocalStoreError(404, 'Cart not found');
    }
    const products = readProducts();
    let totalAmount = 0;
    const snapshots = cart.items
      .map((item) => {
        const product = products.find((p) => p.productId === item.productId);
        if (!product) return null;
        const unitAmount = convertAmount(
          product.productPrice.amount,
          product.productPrice.currency,
          cart.currency
        );
        const subAmount = Number((unitAmount * item.quantity).toFixed(2));
        totalAmount += subAmount;
        return {
          productId: product.productId,
          productName: product.productName,
          productDescription: product.productDescription,
          quantity: item.quantity,
          unitPrice: { amount: unitAmount, currency: cart.currency },
          isAvailable: product.productAvailable,
          subTotal: { amount: subAmount, currency: cart.currency },
          imageUrl: product.imageUrl,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    return {
      cartId: cart.cartId,
      currency: cart.currency,
      cartItemSnapshotDTOS: snapshots,
      total: { amount: Number(totalAmount.toFixed(2)), currency: cart.currency },
      cartEmpty: snapshots.length === 0,
    };
  },

  addItemToCart(
    token: string | null,
    cartId: string,
    productId: string,
    quantity: number
  ): AddItemToCartResponseDTO {
    const user = requireAuthUser(token);
    const carts = readCarts();
    const cart = carts[cartId];
    if (!cart || cart.ownerId !== user.userId) {
      throw new LocalStoreError(404, 'Cart not found');
    }
    const product = readProducts().find((p) => p.productId === productId);
    if (!product) {
      throw new LocalStoreError(404, 'Product not found');
    }
    if (!product.productAvailable) {
      throw new LocalStoreError(400, 'Product is currently unavailable');
    }
    const existing = cart.items.find((i) => i.productId === productId);
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.items.push({ productId, quantity });
    }
    writeCarts(carts);
    const finalQty = existing ? existing.quantity : quantity;
    const unitAmount = convertAmount(
      product.productPrice.amount,
      product.productPrice.currency,
      cart.currency
    );
    return {
      cartId,
      productId,
      quantity: finalQty,
      subtotal: { amount: Number((unitAmount * finalQty).toFixed(2)), currency: cart.currency },
    };
  },

  updateCartItemQuantity(
    token: string | null,
    cartId: string,
    productId: string,
    quantity: number
  ): UpdateCartItemQuantityResponseDTO {
    const user = requireAuthUser(token);
    const carts = readCarts();
    const cart = carts[cartId];
    if (!cart || cart.ownerId !== user.userId) {
      throw new LocalStoreError(404, 'Cart not found');
    }
    const product = readProducts().find((p) => p.productId === productId);
    if (!product) {
      throw new LocalStoreError(404, 'Product not found');
    }
    const existing = cart.items.find((i) => i.productId === productId);
    if (!existing) {
      throw new LocalStoreError(404, 'Item not found in cart');
    }
    existing.quantity = quantity;
    writeCarts(carts);
    const unitAmount = convertAmount(
      product.productPrice.amount,
      product.productPrice.currency,
      cart.currency
    );
    return {
      cartId,
      productId,
      quantity,
      subtotal: { amount: Number((unitAmount * quantity).toFixed(2)), currency: cart.currency },
    };
  },

  removeItemFromCart(
    token: string | null,
    cartId: string,
    productId: string
  ): RemoveItemFromCartResponseDTO {
    const user = requireAuthUser(token);
    const carts = readCarts();
    const cart = carts[cartId];
    if (!cart || cart.ownerId !== user.userId) {
      throw new LocalStoreError(404, 'Cart not found');
    }
    cart.items = cart.items.filter((i) => i.productId !== productId);
    writeCarts(carts);
    return {
      cartId,
      removedProductId: productId,
      cartEmpty: cart.items.length === 0,
    };
  },

  clearCart(token: string | null, cartId: string): ClearCartResponseDTO {
    const user = requireAuthUser(token);
    const carts = readCarts();
    const cart = carts[cartId];
    if (!cart || cart.ownerId !== user.userId) {
      throw new LocalStoreError(404, 'Cart not found');
    }
    cart.items = [];
    writeCarts(carts);
    return {
      cartId,
      cartEmpty: true,
    };
  },
};
