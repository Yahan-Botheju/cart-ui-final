import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type Role = 'USER' | 'ADMIN';

interface Money {
  amount: number;
  currency: string;
}

interface UserRecord {
  userId: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: Role;
  active: boolean;
}

interface ProductRecord {
  productId: string;
  productName: string;
  productDescription: string;
  productPrice: Money;
  productAvailable: boolean;
  imageUrl?: string;
  category?: string;
}

interface CartItemRecord {
  productId: string;
  quantity: number;
}

interface CartRecord {
  cartId: string;
  ownerId: string;
  currency: string;
  items: CartItemRecord[];
}

interface RefreshTokenRecord {
  token: string;
  userId: string;
  expiresAt: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: {
    userId: string;
    email: string;
    role: Role;
  };
}

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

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
  const usdValue = amount / fromRate;
  return Number((usdValue * toRate).toFixed(2));
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function base64UrlDecode(input: string): string {
  const padded = input.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signAccessToken(payload: { sub: string; email: string; role: Role }): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: Date.now(),
      exp: Date.now() + ACCESS_TOKEN_TTL_MS,
    })
  );
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  return `${header}.${body}.${signature}`;
}

function verifyAccessToken(token: string): { sub: string; email: string; role: Role } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(base64UrlDecode(body)) as {
      sub: string;
      email: string;
      role: Role;
      exp: number;
    };
    if (decoded.exp < Date.now()) return null;
    return { sub: decoded.sub, email: decoded.email, role: decoded.role };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  return cookieHeader.split(';').reduce<Record<string, string>>((acc, pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return acc;
    const key = pair.slice(0, idx).trim();
    const val = decodeURIComponent(pair.slice(idx + 1).trim());
    acc[key] = val;
    return acc;
  }, {});
}

// In-memory store matching Clean Architecture entities
const users: UserRecord[] = [];
const refreshTokens = new Map<string, RefreshTokenRecord>();
const carts = new Map<string, CartRecord>();

function seedUsers() {
  const adminCreds = hashPassword('Admin1234!');
  users.push({
    userId: '11111111-1111-4111-8111-111111111111',
    email: 'admin@karto.store',
    passwordHash: adminCreds.hash,
    salt: adminCreds.salt,
    role: 'ADMIN',
    active: true,
  });

  const userCreds = hashPassword('User1234!');
  users.push({
    userId: '22222222-2222-4222-8222-222222222222',
    email: 'user@karto.store',
    passwordHash: userCreds.hash,
    salt: userCreds.salt,
    role: 'USER',
    active: true,
  });
}

const products: ProductRecord[] = [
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

seedUsers();

function setRefreshCookie(res: Response, token: string) {
  const maxAgeSeconds = Math.floor(REFRESH_TOKEN_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `refresh_token=${encodeURIComponent(token)}; HttpOnly; Path=/api/v1/auth; SameSite=Lax; Max-Age=${maxAgeSeconds}`
  );
}

function authenticateJwt(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      status: 401,
      error: 'Unauthorized',
      message: 'Please, login with valid credentials!',
    });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({
      status: 401,
      error: 'Unauthorized',
      message: 'Please, login with valid credentials!',
    });
    return;
  }
  req.authUser = {
    userId: payload.sub,
    email: payload.email,
    role: payload.role,
  };
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) {
    res.status(401).json({
      status: 401,
      error: 'Unauthorized',
      message: 'Please, login with valid credentials!',
    });
    return;
  }
  if (req.authUser.role !== 'ADMIN') {
    res.status(403).json({
      status: 403,
      error: 'Forbidden',
      message: 'Admin access is required',
    });
    return;
  }
  next();
}

function buildCartSnapshot(cart: CartRecord) {
  const cartItemSnapshotDTOS = cart.items.map((item) => {
    const product = products.find((p) => p.productId === item.productId);
    const unitAmount = product
      ? convertAmount(product.productPrice.amount, product.productPrice.currency, cart.currency)
      : 0;
    const subTotalAmount = Number((unitAmount * item.quantity).toFixed(2));
    return {
      productId: item.productId,
      productName: product?.productName ?? 'Unavailable Product',
      productDescription: product?.productDescription ?? '',
      quantity: item.quantity,
      unitPrice: {
        amount: unitAmount,
        currency: cart.currency,
      },
      isAvailable: product?.productAvailable ?? false,
      available: product?.productAvailable ?? false,
      subTotal: {
        amount: subTotalAmount,
        currency: cart.currency,
      },
      imageUrl: product?.imageUrl,
    };
  });

  const totalAmount = Number(
    cartItemSnapshotDTOS.reduce((sum, item) => sum + item.subTotal.amount, 0).toFixed(2)
  );
  const cartEmpty = cartItemSnapshotDTOS.length === 0;

  return {
    cartId: cart.cartId,
    currency: cart.currency,
    cartItemSnapshotDTOS,
    total: {
      amount: totalAmount,
      currency: cart.currency,
    },
    cartEmpty,
    isCartEmpty: cartEmpty,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Basic CORS headers so external origins can also test cleanly
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Requested-With');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Optional reverse proxy to external Spring Boot backend (e.g. SPRING_BACKEND_URL=http://localhost:5000)
  const springBackendUrl = process.env.SPRING_BACKEND_URL?.trim().replace(/\/+$/, '');
  if (springBackendUrl) {
    app.use('/api/v1', async (req, res) => {
      try {
        const targetUrl = `${springBackendUrl}${req.originalUrl}`;
        const forwardHeaders: Record<string, string> = {};
        if (req.headers.authorization) forwardHeaders.authorization = req.headers.authorization;
        if (req.headers['content-type']) forwardHeaders['content-type'] = req.headers['content-type'];
        if (req.headers.cookie) forwardHeaders.cookie = req.headers.cookie;

        const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
        const upstream = await fetch(targetUrl, {
          method: req.method,
          headers: forwardHeaders,
          body: hasBody && req.body !== undefined ? JSON.stringify(req.body) : undefined,
        });

        const setCookies = upstream.headers.getSetCookie?.() ?? [];
        if (setCookies.length > 0) {
          res.setHeader('Set-Cookie', setCookies);
        } else {
          const singleCookie = upstream.headers.get('set-cookie');
          if (singleCookie) res.setHeader('Set-Cookie', singleCookie);
        }

        const contentType = upstream.headers.get('content-type');
        if (contentType) res.setHeader('Content-Type', contentType);
        const bodyText = await upstream.text();
        res.status(upstream.status).send(bodyText);
      } catch (err) {
        res.status(502).json({
          status: 502,
          error: 'Bad Gateway',
          message: err instanceof Error ? err.message : 'Unable to reach Spring Boot backend',
        });
      }
    });
  }

  // =========================================================================
  // AuthController (/api/v1/auth)
  // =========================================================================
  app.post('/api/v1/auth/register', (req, res) => {
    const { email, password } = req.body ?? {};
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

    if (!trimmedEmail || !emailValid) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Invalid email format' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
      res.status(400).json({
        status: 400,
        error: 'Bad Request',
        message: 'Password must be between 8 and 72 characters',
      });
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === trimmedEmail)) {
      res.status(409).json({
        status: 409,
        error: 'Conflict',
        message: 'An account with this email already exists',
      });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser: UserRecord = {
      userId: crypto.randomUUID(),
      email: trimmedEmail,
      passwordHash: hash,
      salt,
      role: 'USER',
      active: true,
    };
    users.push(newUser);

    res.status(201).json({
      userId: newUser.userId,
      email: newUser.email,
      active: newUser.active,
    });
  });

  app.post('/api/v1/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!trimmedEmail || typeof password !== 'string' || !password) {
      res.status(400).json({
        status: 400,
        error: 'Bad Request',
        message: 'Email and password are required',
      });
      return;
    }

    const user = users.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      res.status(401).json({
        status: 401,
        error: 'Unauthorized',
        message: 'Invalid email or password',
      });
      return;
    }

    const accessToken = signAccessToken({ sub: user.userId, email: user.email, role: user.role });
    const rawRefresh = crypto.randomBytes(32).toString('hex');
    refreshTokens.set(rawRefresh, {
      token: rawRefresh,
      userId: user.userId,
      expiresAt: Date.now() + REFRESH_TOKEN_TTL_MS,
    });
    setRefreshCookie(res, rawRefresh);

    res.status(200).json({
      accessToken,
      tokenType: 'Bearer',
    });
  });

  app.post('/api/v1/auth/refresh-token', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const rawRefreshToken = cookies.refresh_token;
    if (!rawRefreshToken) {
      res.status(401).json({
        status: 401,
        error: 'Unauthorized',
        message: 'Refresh token cookie is missing',
      });
      return;
    }

    const existing = refreshTokens.get(rawRefreshToken);
    if (!existing || existing.expiresAt < Date.now()) {
      refreshTokens.delete(rawRefreshToken);
      res.status(401).json({
        status: 401,
        error: 'Unauthorized',
        message: 'Refresh token is invalid or expired',
      });
      return;
    }

    const user = users.find((u) => u.userId === existing.userId);
    if (!user) {
      res.status(401).json({
        status: 401,
        error: 'Unauthorized',
        message: 'User no longer exists',
      });
      return;
    }

    refreshTokens.delete(rawRefreshToken);
    const rotatedRefresh = crypto.randomBytes(32).toString('hex');
    refreshTokens.set(rotatedRefresh, {
      token: rotatedRefresh,
      userId: user.userId,
      expiresAt: Date.now() + REFRESH_TOKEN_TTL_MS,
    });
    setRefreshCookie(res, rotatedRefresh);

    const accessToken = signAccessToken({ sub: user.userId, email: user.email, role: user.role });
    res.status(200).json({
      accessToken,
      tokenType: 'Bearer',
    });
  });

  app.get('/api/v1/auth/access-token', authenticateJwt, (req: AuthenticatedRequest, res) => {
    const user = users.find((u) => u.userId === req.authUser?.userId);
    if (!user) {
      res.status(401).json({
        status: 401,
        error: 'Unauthorized',
        message: 'Please, login with valid credentials!',
      });
      return;
    }

    res.status(200).json({
      userId: user.userId,
      email: user.email,
      role: user.role,
      active: user.active,
    });
  });

  // =========================================================================
  // ProductController (/api/v1/products)
  // =========================================================================
  app.get('/api/v1/products', (req, res) => {
    const page = Math.max(0, Number.parseInt(String(req.query.page ?? '0'), 10) || 0);
    const size = Math.min(50, Math.max(1, Number.parseInt(String(req.query.size ?? '6'), 10) || 6));

    const totalElements = products.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const start = page * size;
    const slice = products.slice(start, start + size);

    res.status(200).json({
      products: slice,
      page,
      size,
      totalElements,
      totalPages,
      last: page + 1 >= totalPages,
    });
  });

  app.post('/api/v1/products/create', authenticateJwt, requireAdmin, (req, res) => {
    const { productName, productDescription, productPrice } = req.body ?? {};
    if (typeof productName !== 'string' || !productName.trim()) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Product name cannot be empty' });
      return;
    }
    if (typeof productDescription !== 'string' || !productDescription.trim()) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Product description cannot be empty' });
      return;
    }
    const amount = Number(productPrice?.amount);
    const currency = typeof productPrice?.currency === 'string' ? productPrice.currency.trim().toUpperCase() : '';
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Amount must be greater than zero' });
      return;
    }
    if (!currency) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Currency cannot be empty' });
      return;
    }

    const created: ProductRecord = {
      productId: crypto.randomUUID(),
      productName: productName.trim(),
      productDescription: productDescription.trim(),
      productPrice: { amount: Number(amount.toFixed(2)), currency },
      productAvailable: true,
    };
    products.unshift(created);

    res.status(201).json(created);
  });

  app.get('/api/v1/products/:productId', (req, res) => {
    const product = products.find((p) => p.productId === req.params.productId);
    if (!product) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Product not found' });
      return;
    }
    res.status(200).json(product);
  });

  app.put('/api/v1/products/:productId', authenticateJwt, requireAdmin, (req, res) => {
    const product = products.find((p) => p.productId === req.params.productId);
    if (!product) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Product not found' });
      return;
    }

    const { productName, productDescription, productPrice } = req.body ?? {};
    if (typeof productName !== 'string' || !productName.trim()) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Product name cannot be empty' });
      return;
    }
    if (typeof productDescription !== 'string' || !productDescription.trim()) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Product description cannot be empty' });
      return;
    }
    const amount = Number(productPrice?.amount);
    const currency = typeof productPrice?.currency === 'string' ? productPrice.currency.trim().toUpperCase() : '';
    if (!Number.isFinite(amount) || amount <= 0 || !currency) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Valid product price is required' });
      return;
    }

    product.productName = productName.trim();
    product.productDescription = productDescription.trim();
    product.productPrice = { amount: Number(amount.toFixed(2)), currency };

    res.status(200).json(product);
  });

  app.post('/api/v1/products/:productId/product-status', authenticateJwt, requireAdmin, (req, res) => {
    const product = products.find((p) => p.productId === req.params.productId);
    if (!product) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Product not found' });
      return;
    }
    if (typeof req.body?.productStatus !== 'boolean') {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Product state cannot be empty' });
      return;
    }
    product.productAvailable = req.body.productStatus;
    res.status(200).json(product);
  });

  // =========================================================================
  // CartController (/api/v1/carts)
  // =========================================================================
  app.post('/api/v1/carts', authenticateJwt, (req: AuthenticatedRequest, res) => {
    const currency = typeof req.body?.currency === 'string' ? req.body.currency.trim().toUpperCase() : '';
    if (!currency) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Currency cannot be empty' });
      return;
    }

    const cartId = crypto.randomUUID();
    const cart: CartRecord = {
      cartId,
      ownerId: req.authUser!.userId,
      currency,
      items: [],
    };
    carts.set(cartId, cart);

    res.status(201).json({
      cartId,
      currency,
      isCartEmpty: true,
      cartEmpty: true,
    });
  });

  app.get('/api/v1/carts/:cartId', authenticateJwt, (req: AuthenticatedRequest, res) => {
    const cart = carts.get(String(req.params.cartId));
    if (!cart) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Cart not found' });
      return;
    }
    if (cart.ownerId !== req.authUser!.userId) {
      res.status(403).json({ status: 403, error: 'Forbidden', message: 'You do not own this cart' });
      return;
    }
    res.status(200).json(buildCartSnapshot(cart));
  });

  app.post('/api/v1/carts/:cartId/items', authenticateJwt, (req: AuthenticatedRequest, res) => {
    const cart = carts.get(String(req.params.cartId));
    if (!cart) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Cart not found' });
      return;
    }
    if (cart.ownerId !== req.authUser!.userId) {
      res.status(403).json({ status: 403, error: 'Forbidden', message: 'You do not own this cart' });
      return;
    }
    const { productId, quantity } = req.body ?? {};
    const qty = Number(quantity);
    if (!productId || !Number.isInteger(qty) || qty < 1) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Add at least one quantity' });
      return;
    }

    const product = products.find((p) => p.productId === productId);
    if (!product) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Product not found' });
      return;
    }
    if (!product.productAvailable) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Product is currently unavailable' });
      return;
    }

    const existing = cart.items.find((i) => i.productId === productId);
    if (existing) {
      existing.quantity += qty;
    } else {
      cart.items.push({ productId, quantity: qty });
    }

    const newQuantity = existing ? existing.quantity : qty;
    const unitAmount = convertAmount(product.productPrice.amount, product.productPrice.currency, cart.currency);

    res.status(200).json({
      cartId: cart.cartId,
      productId,
      quantity: newQuantity,
      subtotal: {
        amount: Number((unitAmount * newQuantity).toFixed(2)),
        currency: cart.currency,
      },
    });
  });

  app.patch('/api/v1/carts/:cartId/items/:productId', authenticateJwt, (req: AuthenticatedRequest, res) => {
    const cart = carts.get(String(req.params.cartId));
    if (!cart) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Cart not found' });
      return;
    }
    if (cart.ownerId !== req.authUser!.userId) {
      res.status(403).json({ status: 403, error: 'Forbidden', message: 'You do not own this cart' });
      return;
    }
    const productId = String(req.params.productId);
    const qty = Number(req.body?.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      res.status(400).json({ status: 400, error: 'Bad Request', message: 'Add at least one item as quantity' });
      return;
    }

    const item = cart.items.find((i) => i.productId === productId);
    if (!item) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Item not found in cart' });
      return;
    }

    item.quantity = qty;
    const product = products.find((p) => p.productId === productId);
    const unitAmount = product
      ? convertAmount(product.productPrice.amount, product.productPrice.currency, cart.currency)
      : 0;

    res.status(200).json({
      cartId: cart.cartId,
      productId,
      quantity: qty,
      subtotal: {
        amount: Number((unitAmount * qty).toFixed(2)),
        currency: cart.currency,
      },
    });
  });

  app.delete('/api/v1/carts/:cartId/items/:productId', authenticateJwt, (req: AuthenticatedRequest, res) => {
    const cart = carts.get(String(req.params.cartId));
    if (!cart) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Cart not found' });
      return;
    }
    if (cart.ownerId !== req.authUser!.userId) {
      res.status(403).json({ status: 403, error: 'Forbidden', message: 'You do not own this cart' });
      return;
    }
    const productId = String(req.params.productId);
    cart.items = cart.items.filter((i) => i.productId !== productId);
    const isEmpty = cart.items.length === 0;

    res.status(200).json({
      cartId: cart.cartId,
      removedProductId: productId,
      isCartEmpty: isEmpty,
      cartEmpty: isEmpty,
    });
  });

  app.delete('/api/v1/carts/:cartId/items', authenticateJwt, (req: AuthenticatedRequest, res) => {
    const cart = carts.get(String(req.params.cartId));
    if (!cart) {
      res.status(404).json({ status: 404, error: 'Not Found', message: 'Cart not found' });
      return;
    }
    if (cart.ownerId !== req.authUser!.userId) {
      res.status(403).json({ status: 403, error: 'Forbidden', message: 'You do not own this cart' });
      return;
    }
    cart.items = [];
    res.status(200).json({
      cartId: cart.cartId,
      isCartEmpty: true,
      cartEmpty: true,
    });
  });

  // =========================================================================
  // Vite / Static Asset Serving
  // =========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
