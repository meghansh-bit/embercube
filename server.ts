import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  BundleOffer,
  CustomerNotification,
  DurationOption,
  Invoice,
  MinecraftPlatform,
  Order,
  OrderItemSnapshot,
  Product,
  SupportTicket,
  TicketCategory,
  TicketStatus,
  UpiAuditLog,
} from './src/types/store.ts';
import {
  buildOrderDeliveryActions,
  calculateBundleMetrics,
  calculateCouponDiscount,
  canDeliverOrder,
  findDuplicateUpiReference,
  getProductUnitPrice,
  normalizeCouponCode,
  PROMO_COUPONS,
  sanitizeQuantity,
  validateEmail,
  validateMinecraftUsername,
  validateProductCategory,
  validateUpiId,
  validateUpiReference,
} from './src/utils/storeLogic.ts';
import {
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  resolveOptionalAuth,
  signToken,
  timingSafeEqualString,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  buildSupportedPaymentMethods,
  loadDatabase,
  mutateDatabase,
  UPLOADS_DIR,
  initializeDatabase,
  refreshDatabase,
} from './server/db.ts';
import {
  getAllRecentLogins,
  getAllStoredUsers,
  getLoginHistoryByUid,
  getOrCreateUser,
  getUserByUid,
  recordLoginEvent,
  updateUserProfileByUid,
} from './src/db/users.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const screenshotRateMap = new Map<string, number[]>();

function checkScreenshotRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (screenshotRateMap.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= 20) {
    screenshotRateMap.set(ip, recent);
    return false;
  }
  recent.push(now);
  screenshotRateMap.set(ip, recent);
  return true;
}

function detectImageType(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Hydrate the persistent store before every serverless API request.
  app.use(async (_req, res, next) => {
    try {
      await initializeDatabase();
      await refreshDatabase();
      next();
    } catch (error) {
      console.error('EmberCube database initialization failed:', error);
      res.status(503).json({ error: 'Store database is temporarily unavailable. Please try again shortly.' });
    }
  });

  // Public SEO routes
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${
        process.env.APP_URL || 'https://embercube.rybernt.net'
      }/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const baseUrl = (process.env.APP_URL || 'https://embercube.rybernt.net').replace(
      /\/$/,
      ''
    );
    const urls = [
      '/',
      '/store/ranks',
      '/store/crates',
      '/bundles',
      '/rules',
      '/terms',
      '/privacy',
      '/refunds',
      '/faq',
      '/support',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url><loc>${baseUrl}${u}</loc><changefreq>daily</changefreq><priority>${
            u === '/' ? '1.0' : '0.8'
          }</priority></url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Safe static serving for uploaded images (product artwork, rank prefix PNGs, support screenshots)
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(png|jpg|webp)$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.type(mime).sendFile(resolved);
  });

  // Upload endpoint (admin or logged-in customer for support attachments)
  app.post('/api/uploads', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const { base64Data, purpose } = req.body as {
        base64Data?: string;
        purpose?: string;
      };
      if (!base64Data || typeof base64Data !== 'string') {
        res.status(400).json({ error: 'Image payload is required.' });
        return;
      }

      if (
        (purpose === 'product_artwork' ||
          purpose === 'prefix_texture' ||
          purpose === 'bundle_artwork' ||
          purpose === 'upi_qr') &&
        req.authUser?.role !== 'admin'
      ) {
        res.status(403).json({ error: 'Only administrators can upload store assets.' });
        return;
      }

      const stripped = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      const buffer = Buffer.from(stripped, 'base64');
      if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be under 2 MB.' });
        return;
      }

      const detected = detectImageType(buffer);
      if (!detected) {
        res
          .status(400)
          .json({ error: 'Only valid PNG, JPEG, or WEBP image files are accepted.' });
        return;
      }

      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const fileId = crypto.randomUUID();
      const fileName = `${fileId}.${detected.ext}`;
      const destPath = path.resolve(UPLOADS_DIR, fileName);
      if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      fs.writeFileSync(destPath, buffer);
      res.status(201).json({ url: `/api/uploads/${fileName}` });
    } catch {
      res.status(500).json({ error: 'Failed to store uploaded file.' });
    }
  });

  // Optional customer payment proof screenshot upload (supports guest & authenticated checkout)
  app.post('/api/checkout/screenshot', (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkScreenshotRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Too many screenshot uploads. Please wait a few minutes and try again.',
        });
        return;
      }

      const { base64Data } = req.body as { base64Data?: string };
      if (!base64Data || typeof base64Data !== 'string') {
        res.status(400).json({ error: 'Image payload is required.' });
        return;
      }

      const stripped = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      const buffer = Buffer.from(stripped, 'base64');
      if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
        res.status(400).json({ error: 'Payment screenshot must be under 2 MB.' });
        return;
      }

      const detected = detectImageType(buffer);
      if (!detected) {
        res
          .status(400)
          .json({ error: 'Only valid PNG, JPEG, or WEBP screenshots are accepted.' });
        return;
      }

      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const fileId = crypto.randomUUID();
      const fileName = `${fileId}.${detected.ext}`;
      const destPath = path.resolve(UPLOADS_DIR, fileName);
      if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      fs.writeFileSync(destPath, buffer);
      res.status(201).json({ url: `/api/uploads/${fileName}` });
    } catch {
      res.status(500).json({ error: 'Failed to store payment screenshot.' });
    }
  });

  // Public Store Bootstrap
  app.get('/api/store/bootstrap', (_req, res) => {
    const db = loadDatabase();
    res.json({
      settings: db.settings,
      categories: db.categories,
      products: db.products.filter((p) => p.enabled),
      bundles: db.bundles.filter((b) => b.enabled),
    });
  });

  // Customer Authentication
  app.post('/api/auth/register', async (req, res) => {
    const { email, password, minecraftUsername, platform } = req.body as {
      email?: string;
      password?: string;
      minecraftUsername?: string;
      platform?: MinecraftPlatform;
    };

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    const cleanPlatform: MinecraftPlatform = platform === 'Bedrock' ? 'Bedrock' : 'Java';

    if (!validateEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPass.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    const mcCheck = validateMinecraftUsername(
      String(minecraftUsername || ''),
      cleanPlatform
    );
    if (!mcCheck.valid) {
      res.status(400).json({ error: mcCheck.error });
      return;
    }

    const created = await mutateDatabase((db) => {
      const exists = db.users.some((u) => u.email === cleanEmail);
      if (exists) {
        return { conflict: true as const };
      }
      const user = {
        id: `usr_${crypto.randomUUID()}`,
        email: cleanEmail,
        passwordHash: hashPassword(cleanPass),
        minecraftUsername: mcCheck.normalized,
        platform: cleanPlatform,
        role: 'customer' as const,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      return { conflict: false as const, user };
    });

    if (created.conflict) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const token = signToken({
      sub: created.user.id,
      email: created.user.email,
      role: 'customer',
    });

    try {
      const pgUser = await getOrCreateUser({
        uid: created.user.id,
        email: created.user.email,
        minecraftUsername: created.user.minecraftUsername,
        platform: created.user.platform,
        role: 'customer',
        authProvider: created.user.email.endsWith('@xbox.live') ? 'xbox' : 'email',
      });
      await recordLoginEvent({
        userId: pgUser.id,
        uid: pgUser.uid,
        email: pgUser.email,
        minecraftUsername: pgUser.minecraftUsername,
        authProvider: pgUser.authProvider,
        ipAddress: req.ip,
        userAgent: String(req.headers['user-agent'] || ''),
      });
    } catch (err) {
      console.error('Failed to persist registration login in PostgreSQL:', err);
    }

    res.status(201).json({
      token,
      user: {
        id: created.user.id,
        email: created.user.email,
        minecraftUsername: created.user.minecraftUsername,
        platform: created.user.platform,
        role: created.user.role,
        createdAt: created.user.createdAt,
      },
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    const db = loadDatabase();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(cleanPass, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      role: 'customer',
    });

    try {
      const authProvider = user.email.endsWith('@xbox.live') ? 'xbox' : 'email';
      const pgUser = await getOrCreateUser({
        uid: user.id,
        email: user.email,
        minecraftUsername: user.minecraftUsername,
        platform: user.platform,
        role: 'customer',
        authProvider,
      });
      await recordLoginEvent({
        userId: pgUser.id,
        uid: pgUser.uid,
        email: pgUser.email,
        minecraftUsername: pgUser.minecraftUsername,
        authProvider,
        ipAddress: req.ip,
        userAgent: String(req.headers['user-agent'] || ''),
      });
    } catch (err) {
      console.error('Failed to persist login event in PostgreSQL:', err);
    }

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        minecraftUsername: user.minecraftUsername,
        platform: user.platform,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  });

  // Firebase Auth Google Sign-In Session & Persistent Login Recording
  app.post('/api/auth/firebase', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!req.authUser || req.authUser.role !== 'customer') {
      res.status(403).json({ error: 'Valid player authentication token required.' });
      return;
    }

    const { minecraftUsername, platform } = req.body as {
      minecraftUsername?: string;
      platform?: MinecraftPlatform;
    };
    const cleanPlatform: MinecraftPlatform = platform === 'Bedrock' ? 'Bedrock' : 'Java';
    let validMc = '';
    if (minecraftUsername && String(minecraftUsername).trim()) {
      const mcCheck = validateMinecraftUsername(String(minecraftUsername), cleanPlatform);
      if (mcCheck.valid) {
        validMc = mcCheck.normalized;
      }
    }

    try {
      const pgUser = await getOrCreateUser({
        uid: req.authUser.sub,
        email: req.authUser.email,
        minecraftUsername: validMc || undefined,
        platform: minecraftUsername ? cleanPlatform : undefined,
        role: 'customer',
        authProvider: 'firebase_google',
      });

      await recordLoginEvent({
        userId: pgUser.id,
        uid: pgUser.uid,
        email: pgUser.email,
        minecraftUsername: pgUser.minecraftUsername,
        authProvider: 'firebase_google',
        ipAddress: req.ip,
        userAgent: String(req.headers['user-agent'] || ''),
      });

      // Keep local relational-mirror user record synchronized for orders & tickets
      const syncedUser = await mutateDatabase((db) => {
        const existing = db.users.find(
          (u) => u.id === pgUser.uid || u.email === pgUser.email
        );
        if (existing) {
          existing.id = pgUser.uid;
          existing.email = pgUser.email;
          if (pgUser.minecraftUsername) {
            existing.minecraftUsername = pgUser.minecraftUsername;
          }
          existing.platform = (pgUser.platform === 'Bedrock' ? 'Bedrock' : 'Java');
          return existing;
        }
        const created = {
          id: pgUser.uid,
          email: pgUser.email,
          passwordHash: '',
          minecraftUsername: pgUser.minecraftUsername || '',
          platform: (pgUser.platform === 'Bedrock' ? 'Bedrock' : 'Java') as MinecraftPlatform,
          role: 'customer' as const,
          createdAt: (pgUser.createdAt || new Date()).toISOString(),
        };
        db.users.push(created);
        return created;
      });

      const loginHistory = await getLoginHistoryByUid(pgUser.uid, 10);

      res.json({
        user: {
          id: syncedUser.id,
          email: syncedUser.email,
          minecraftUsername: syncedUser.minecraftUsername,
          platform: syncedUser.platform,
          role: syncedUser.role,
          authProvider: pgUser.authProvider,
          lastLoginAt: pgUser.lastLoginAt?.toISOString(),
          createdAt: syncedUser.createdAt,
        },
        loginHistory: loginHistory.map((ev) => ({
          id: ev.id,
          uid: ev.uid,
          email: ev.email,
          minecraftUsername: ev.minecraftUsername,
          authProvider: ev.authProvider,
          loggedInAt: ev.loggedInAt?.toISOString() || new Date().toISOString(),
        })),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unable to save player login.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    const uid = req.authUser?.sub || '';
    let db = loadDatabase();
    let user = db.users.find((u) => u.id === uid);

    let pgUser = null;
    try {
      pgUser = await getUserByUid(uid);
      if (!pgUser && req.authUser?.authSource === 'firebase') {
        pgUser = await getOrCreateUser({
          uid,
          email: req.authUser.email,
          role: 'customer',
          authProvider: 'firebase_google',
        });
      }
      if (!user && pgUser) {
        user = await mutateDatabase((store) => {
          const found = store.users.find((u) => u.id === pgUser!.uid || u.email === pgUser!.email);
          if (found) return found;
          const next = {
            id: pgUser!.uid,
            email: pgUser!.email,
            passwordHash: '',
            minecraftUsername: pgUser!.minecraftUsername || '',
            platform: (pgUser!.platform === 'Bedrock' ? 'Bedrock' : 'Java') as MinecraftPlatform,
            role: 'customer' as const,
            createdAt: (pgUser!.createdAt || new Date()).toISOString(),
          };
          store.users.push(next);
          return next;
        });
        db = loadDatabase();
      }
    } catch (err) {
      console.error('Failed to load user from PostgreSQL in /api/auth/me:', err);
    }

    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    let loginHistory: Array<{
      id: number;
      uid: string;
      email: string;
      minecraftUsername: string;
      authProvider: string;
      loggedInAt: string;
    }> = [];
    try {
      const rows = await getLoginHistoryByUid(user.id, 15);
      loginHistory = rows.map((ev) => ({
        id: ev.id,
        uid: ev.uid,
        email: ev.email,
        minecraftUsername: ev.minecraftUsername,
        authProvider: ev.authProvider,
        loggedInAt: ev.loggedInAt?.toISOString() || new Date().toISOString(),
      }));
    } catch (err) {
      console.error('Failed to fetch login history:', err);
    }

    const orders = db.orders.filter(
      (o) => o.userId === user!.id || o.email === user!.email
    );
    const invoices = db.invoices.filter((inv) =>
      orders.some((o) => o.id === inv.orderId)
    );
    const tickets = db.tickets.filter((t) => t.userId === user!.id);
    const notifications = db.notifications.filter(
      (n) => n.userId === user!.id || n.customerEmail === user!.email
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        minecraftUsername: user.minecraftUsername,
        platform: user.platform,
        role: user.role,
        authProvider: pgUser?.authProvider,
        lastLoginAt: pgUser?.lastLoginAt?.toISOString(),
        createdAt: user.createdAt,
      },
      orders,
      invoices,
      tickets,
      notifications,
      loginHistory,
    });
  });

  app.patch('/api/notifications/read', requireAuth, async (req: AuthenticatedRequest, res) => {
    await mutateDatabase((db) => {
      const email = req.authUser?.email;
      const sub = req.authUser?.sub;
      for (const n of db.notifications) {
        if ((sub && n.userId === sub) || (email && n.customerEmail === email)) {
          n.read = true;
        }
      }
    });
    res.json({ ok: true });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (req.authUser?.role !== 'customer') {
      res.status(403).json({ error: 'Customer session required.' });
      return;
    }

    const { minecraftUsername, platform, email } = req.body as {
      minecraftUsername?: string;
      platform?: MinecraftPlatform;
      email?: string;
    };
    const nextPlatform: MinecraftPlatform = platform === 'Bedrock' ? 'Bedrock' : 'Java';
    const mcCheck = validateMinecraftUsername(
      String(minecraftUsername || ''),
      nextPlatform
    );
    if (!mcCheck.valid) {
      res.status(400).json({ error: mcCheck.error });
      return;
    }

    const cleanEmail = email ? String(email).trim().toLowerCase() : undefined;
    if (cleanEmail && !validateEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const updated = await mutateDatabase((db) => {
      const user = db.users.find((u) => u.id === req.authUser?.sub);
      if (!user) return { error: 'User not found.' as const };
      if (
        cleanEmail &&
        cleanEmail !== user.email &&
        db.users.some((u) => u.email === cleanEmail && u.id !== user.id)
      ) {
        return { error: 'Email is already linked to another account.' as const };
      }

      user.minecraftUsername = mcCheck.normalized;
      user.platform = nextPlatform;
      if (cleanEmail) user.email = cleanEmail;
      return { user };
    });

    if ('error' in updated) {
      res.status(400).json({ error: updated.error });
      return;
    }

    try {
      await updateUserProfileByUid(updated.user.id, {
        minecraftUsername: updated.user.minecraftUsername,
        platform: updated.user.platform,
        email: updated.user.email,
      });
    } catch (err) {
      console.error('Failed to update user profile in PostgreSQL:', err);
    }

    res.json({
      user: {
        id: updated.user.id,
        email: updated.user.email,
        minecraftUsername: updated.user.minecraftUsername,
        platform: updated.user.platform,
        role: updated.user.role,
        createdAt: updated.user.createdAt,
      },
    });
  });

  function hasRedeemedCoupon(
    db: ReturnType<typeof loadDatabase>,
    code: string,
    identity: { userId?: string; email?: string; minecraftUsername?: string }
  ): boolean {
    const cleanEmail = identity.email?.trim().toLowerCase() || '';
    const cleanMc = identity.minecraftUsername?.trim().toLowerCase() || '';
    const cleanUid = identity.userId?.trim() || '';

    if (!cleanEmail && !cleanMc && !cleanUid) return false;

    const orderMatch = db.orders.some((o) => {
      if (o.couponCode !== code) return false;
      // A coupon is redeemed only after payment is verified as paid.
      // Pending / awaiting-verification orders must not consume the customer's offer.
      if (o.paymentStatus !== 'paid') return false;
      if (cleanUid && o.userId && o.userId === cleanUid) return true;
      if (cleanEmail && o.email.toLowerCase() === cleanEmail) return true;
      if (cleanMc && o.minecraftUsername.toLowerCase() === cleanMc) return true;
      return false;
    });
    if (orderMatch) return true;

    return db.couponRedemptions.some((r) => {
      if (r.code !== code) return false;
      const linkedOrder = db.orders.find((o) => o.id === r.orderId);
      // Redemption records are created when an order is placed, but only a
      // successfully paid order should make the coupon unavailable.
      if (!linkedOrder || linkedOrder.paymentStatus !== 'paid') return false;
      if (cleanUid && r.userId && r.userId === cleanUid) return true;
      if (cleanEmail && r.email.toLowerCase() === cleanEmail) return true;
      if (cleanMc && r.minecraftUsername.toLowerCase() === cleanMc) return true;
      return false;
    });
  }

  app.post('/api/coupons/validate', async (req: AuthenticatedRequest, res) => {
    const authUser = await resolveOptionalAuth(req);
    const { code, email, minecraftUsername } = req.body as {
      code?: string;
      email?: string;
      minecraftUsername?: string;
    };

    const normalized = normalizeCouponCode(String(code || ''));
    if (!normalized) {
      res.status(400).json({ valid: false, error: 'Please enter a coupon code.' });
      return;
    }

    if (normalized !== PROMO_COUPONS.EMBER20.code) {
      res.status(400).json({
        valid: false,
        error: 'Invalid coupon code. Try EMBER20 for 20% off!',
      });
      return;
    }

    const db = loadDatabase();
    const alreadyUsed = hasRedeemedCoupon(db, normalized, {
      userId: authUser?.role === 'customer' ? authUser.sub : undefined,
      email: email || authUser?.email,
      minecraftUsername,
    });

    if (alreadyUsed) {
      res.status(409).json({
        valid: false,
        error: 'Coupon code EMBER20 is one-time use and has already been redeemed.',
      });
      return;
    }

    res.json({
      valid: true,
      code: PROMO_COUPONS.EMBER20.code,
      discountPercent: PROMO_COUPONS.EMBER20.discountPercent,
      message: 'EMBER20 applied for flat 20% off!',
    });
  });

  // Checkout & Server-Verified Payment Creation (Manual UPI QR + PayNow Gateway)
  app.post('/api/checkout', async (req: AuthenticatedRequest, res) => {
    const authUser = await resolveOptionalAuth(req);
    const {
      minecraftUsername,
      platform,
      email,
      paymentMethod,
      upiTransactionRef,
      paymentScreenshotUrl,
      couponCode,
      items,
    } = req.body as {
      minecraftUsername?: string;
      platform?: MinecraftPlatform;
      email?: string;
      paymentMethod?: string;
      upiTransactionRef?: string;
      paymentScreenshotUrl?: string;
      couponCode?: string;
      items?: Array<{
        itemType: 'product' | 'bundle';
        productId?: string;
        bundleId?: string;
        duration?: DurationOption;
        gamemode?: string;
        quantity: number;
      }>;
    };

    const cleanPlatform: MinecraftPlatform = platform === 'Bedrock' ? 'Bedrock' : 'Java';
    const mcCheck = validateMinecraftUsername(
      String(minecraftUsername || ''),
      cleanPlatform
    );
    if (!mcCheck.valid) {
      res.status(400).json({ error: mcCheck.error });
      return;
    }
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!validateEmail(cleanEmail)) {
      res.status(400).json({ error: 'Valid email address is required for receipts.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const requestedMethod = String(paymentMethod || '').trim() || 'Manual UPI QR';
    const isManualUpi = requestedMethod === 'Manual UPI QR';

    let normalizedUpiRef: string | undefined;
    if (isManualUpi) {
      const refCheck = validateUpiReference(String(upiTransactionRef || ''));
      if (!refCheck.valid) {
        res.status(400).json({ error: refCheck.error });
        return;
      }
      normalizedUpiRef = refCheck.normalized;
    }

    const safeScreenshot =
      paymentScreenshotUrl && /^\/api\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/i.test(paymentScreenshotUrl)
        ? paymentScreenshotUrl
        : undefined;

    const result = await mutateDatabase((db) => {
      if (isManualUpi && !db.settings.upiEnabled) {
        return {
          status: 400 as const,
          error: 'Manual UPI payments are currently disabled by store administrators.',
        };
      }

      if (isManualUpi && normalizedUpiRef) {
        const duplicateOrder = findDuplicateUpiReference(db.orders, normalizedUpiRef);
        if (duplicateOrder) {
          db.upiAuditLogs.unshift({
            id: `audit_${crypto.randomUUID()}`,
            orderId: duplicateOrder.id,
            action: 'duplicate_blocked',
            actorEmail: cleanEmail,
            actorRole: 'customer',
            upiTransactionRef: normalizedUpiRef,
            note: `Blocked duplicate UPI reference ${normalizedUpiRef} attempted by ${mcCheck.normalized} (already linked to ${duplicateOrder.id}).`,
            createdAt: new Date().toISOString(),
          });
          return {
            status: 409 as const,
            error:
              'This UPI Transaction Reference ID has already been submitted for another order. Please verify your UTR or contact Support.',
          };
        }
      }

      const snapshots: OrderItemSnapshot[] = [];
      let subtotal = 0;
      let totalAmount = 0;

      for (const reqItem of items) {
        const qty = sanitizeQuantity(Number(reqItem.quantity));
        if (reqItem.itemType === 'bundle' && reqItem.bundleId) {
          const bundle = db.bundles.find(
            (b) => b.id === reqItem.bundleId && b.enabled
          );
          if (!bundle) {
            return { status: 400 as const, error: 'One or more bundles in your cart are unavailable.' };
          }
          const metrics = calculateBundleMetrics(bundle);
          subtotal += metrics.originalPrice * qty;
          totalAmount += metrics.bundlePrice * qty;
          snapshots.push({
            itemType: 'bundle',
            bundleId: bundle.id,
            name: bundle.name,
            categoryLabel: 'Bundle Offer',
            gamemode: reqItem.gamemode || 'Lifesteal',
            unitPrice: metrics.bundlePrice,
            originalUnitPrice: metrics.originalPrice,
            quantity: qty,
            lineTotal: metrics.bundlePrice * qty,
          });
        } else if (reqItem.itemType === 'product' && reqItem.productId) {
          const product = db.products.find(
            (p) => p.id === reqItem.productId && p.enabled
          );
          if (!product) {
            return { status: 400 as const, error: 'One or more products in your cart are unavailable.' };
          }
          const duration: DurationOption =
            product.category === 'Ranks' && reqItem.duration === '30 Days'
              ? '30 Days'
              : 'Lifetime';
          const pricing = getProductUnitPrice(product, duration);
          const orig = pricing.originalPrice ?? pricing.price;
          subtotal += orig * qty;
          totalAmount += pricing.price * qty;

          snapshots.push({
            itemType: 'product',
            productId: product.id,
            name: product.name,
            categoryLabel: product.category,
            duration: product.category === 'Ranks' ? duration : undefined,
            gamemode:
              reqItem.gamemode && product.gamemodesSupported.includes(reqItem.gamemode)
                ? reqItem.gamemode
                : product.gamemodesSupported[0] || 'Lifesteal',
            unitPrice: pricing.price,
            originalUnitPrice: pricing.originalPrice,
            quantity: qty,
            lineTotal: pricing.price * qty,
            prefixTextureUrl: product.prefixTextureUrl,
            prefixTagText: product.prefixTagText,
          });
        } else {
          return { status: 400 as const, error: 'Invalid cart item payload.' };
        }
      }

      const normalizedCoupon = couponCode ? normalizeCouponCode(String(couponCode)) : '';
      let appliedCouponCode: string | undefined;
      let couponDiscount = 0;

      if (normalizedCoupon) {
        if (normalizedCoupon !== PROMO_COUPONS.EMBER20.code) {
          return { status: 400 as const, error: 'Invalid coupon code.' };
        }
        const alreadyRedeemed = hasRedeemedCoupon(db, normalizedCoupon, {
          userId: authUser?.role === 'customer' ? authUser.sub : undefined,
          email: cleanEmail,
          minecraftUsername: mcCheck.normalized,
        });
        if (alreadyRedeemed) {
          return {
            status: 409 as const,
            error:
              'Coupon code EMBER20 is one-time use and has already been redeemed for this player or email.',
          };
        }
        const couponResult = calculateCouponDiscount(totalAmount, normalizedCoupon);
        appliedCouponCode = couponResult.code || undefined;
        couponDiscount = couponResult.discountAmount;
        totalAmount = couponResult.finalTotal;
      }

      const now = new Date().toISOString();
      const orderSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      const orderId = `EC-${new Date().getFullYear()}-${orderSuffix}`;
      const invoiceNumber = `INV-${orderId}`;
      const discountTotal = Math.max(0, subtotal - totalAmount);
      const gatewayConfigured = Boolean(
        process.env.PAYNOW_MERCHANT_ID && process.env.PAYNOW_API_KEY
      );

      const providerName = isManualUpi
        ? 'Manual UPI'
        : process.env.PAYMENT_PROVIDER || db.settings.paymentProviderName || 'PayNow';
      const chosenMethod = isManualUpi
        ? 'Manual UPI QR'
        : gatewayConfigured && paymentMethod
        ? String(paymentMethod)
        : gatewayConfigured
        ? 'PayNow'
        : 'Gateway Pending Configuration';

      // NEVER auto-approve UPI payments or deliver before admin verification
      const paymentStatus = isManualUpi || gatewayConfigured ? 'awaiting_verification' : 'pending';
      const deliveryNote = isManualUpi
        ? 'Submitted for manual UPI verification against bank/UPI account records. Items remain locked until an administrator verifies payment.'
        : gatewayConfigured
        ? 'Awaiting PayNow server webhook verification.'
        : 'Order recorded. Payment verification requires PAYNOW_MERCHANT_ID and PAYNOW_API_KEY on the server.';

      const order: Order = {
        id: orderId,
        invoiceNumber,
        userId: authUser?.role === 'customer' ? authUser.sub : undefined,
        minecraftUsername: mcCheck.normalized,
        platform: cleanPlatform,
        email: cleanEmail,
        items: snapshots,
        subtotal,
        discountTotal,
        couponCode: appliedCouponCode,
        couponDiscount: couponDiscount || undefined,
        totalAmount,
        currency: 'INR',
        paymentProvider: providerName,
        paymentMethodLabel: chosenMethod,
        paymentStatus,
        paymentReference: normalizedUpiRef,
        upiTransactionRef: normalizedUpiRef,
        paymentScreenshotUrl: isManualUpi ? safeScreenshot : undefined,
        deliveryStatus: 'pending',
        deliveryNote,
        createdAt: now,
        updatedAt: now,
      };

      const invoice: Invoice = {
        invoiceNumber,
        orderId,
        customerEmail: cleanEmail,
        minecraftUsername: mcCheck.normalized,
        platform: cleanPlatform,
        items: snapshots,
        subtotal,
        discount: discountTotal,
        couponCode: appliedCouponCode,
        couponDiscount: couponDiscount || undefined,
        totalPaid: totalAmount,
        currency: 'INR',
        paymentMethod: chosenMethod,
        paymentStatus: order.paymentStatus,
        paymentReference: normalizedUpiRef,
        issuedAt: now,
      };

      db.orders.unshift(order);
      db.invoices.unshift(invoice);
      if (appliedCouponCode) {
        db.couponRedemptions.unshift({
          id: `cpn_${crypto.randomUUID()}`,
          code: appliedCouponCode,
          orderId,
          userId: authUser?.role === 'customer' ? authUser.sub : undefined,
          email: cleanEmail,
          minecraftUsername: mcCheck.normalized,
          discountAmount: couponDiscount,
          redeemedAt: now,
        });
      }
      db.payments.unshift({
        id: `pay_${crypto.randomUUID()}`,
        orderId,
        provider: providerName,
        providerTransactionId: normalizedUpiRef,
        amount: totalAmount,
        currency: 'INR',
        status: order.paymentStatus,
        createdAt: now,
        note: order.deliveryNote,
      });

      if (isManualUpi && normalizedUpiRef) {
        db.upiAuditLogs.unshift({
          id: `audit_${crypto.randomUUID()}`,
          orderId,
          action: 'submitted',
          actorEmail: cleanEmail,
          actorRole: 'customer',
          upiTransactionRef: normalizedUpiRef,
          amount: totalAmount,
          note: `Customer ${mcCheck.normalized} submitted Manual UPI order for ₹${totalAmount} (UTR: ${normalizedUpiRef}${
            appliedCouponCode ? `, coupon ${appliedCouponCode} (-₹${couponDiscount})` : ''
          }${safeScreenshot ? ', screenshot attached' : ''}). Status set to Pending Verification.`,
          createdAt: now,
        });
      }

      return {
        status: 201 as const,
        order,
        invoice,
        gatewayConfigured,
      };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.status(201).json({
      order: result.order,
      invoice: result.invoice,
      gatewayConfigured: result.gatewayConfigured,
    });
  });

  // Server-side Payment Provider Webhook Verification (PayNow / UPI)
  app.post('/api/payments/webhook', async (req, res) => {
    const webhookSecret = process.env.PAYNOW_WEBHOOK_SECRET;
    if (!webhookSecret) {
      res.status(503).json({
        error: 'Payment webhook secret is not configured on the server.',
      });
      return;
    }

    const signature = String(req.headers['x-paynow-signature'] || '');
    const payloadString = JSON.stringify(req.body || {});
    const expectedSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(payloadString)
      .digest('hex');

    if (!signature || !timingSafeEqualString(signature, expectedSig)) {
      res.status(401).json({ error: 'Invalid payment webhook signature.' });
      return;
    }

    const { orderId, status, transactionId } = req.body as {
      orderId?: string;
      status?: 'paid' | 'failed';
      transactionId?: string;
    };
    if (!orderId || !transactionId) {
      res.status(400).json({ error: 'Missing orderId or transactionId.' });
      return;
    }

    const updated = await mutateDatabase((db) => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return null;
      const now = new Date().toISOString();
      order.paymentReference = transactionId;
      order.updatedAt = now;
      if (status === 'paid') {
        order.paymentStatus = 'paid';
        order.paymentVerifiedAt = now;
        order.deliveryStatus = 'queued';
        order.deliveryNote = 'Payment verified via webhook. Queued for Minecraft server delivery.';
      } else {
        order.paymentStatus = 'failed';
        order.deliveryStatus = 'failed';
        order.deliveryNote = 'Payment failed at gateway.';
      }

      const invoice = db.invoices.find((i) => i.orderId === orderId);
      if (invoice) {
        invoice.paymentStatus = order.paymentStatus;
      }

      db.payments.unshift({
        id: `pay_${crypto.randomUUID()}`,
        orderId,
        provider: order.paymentProvider,
        providerTransactionId: transactionId,
        amount: order.totalAmount,
        currency: 'INR',
        status: order.paymentStatus,
        verifiedAt: status === 'paid' ? now : undefined,
        createdAt: now,
      });

      return order;
    });

    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    res.json({ ok: true, orderId: updated.id, paymentStatus: updated.paymentStatus });
  });

  // Public Order Lookup (only returns sanitized non-sensitive status for Order Confirmation if owned or by exact ID + email verification)
  app.get('/api/orders/:id', async (req: AuthenticatedRequest, res) => {
    const authUser = await resolveOptionalAuth(req);
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const verifyEmail = String(req.query.email || '').trim().toLowerCase();
    const isOwner =
      (authUser && (authUser.role === 'admin' || order.userId === authUser.sub || order.email === authUser.email)) ||
      (verifyEmail && verifyEmail === order.email);

    if (!isOwner) {
      res.status(403).json({ error: 'Provide the order email or sign in to view full order details.' });
      return;
    }
    const invoice = db.invoices.find((i) => i.orderId === order.id);
    const notifications = db.notifications.filter((n) => n.orderId === order.id);
    res.json({ order, invoice, notifications });
  });

  // Customer Support Tickets
  app.get('/api/tickets', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    if (req.authUser?.role === 'admin') {
      res.json({ tickets: db.tickets });
      return;
    }
    const ownTickets = db.tickets.filter((t) => t.userId === req.authUser?.sub);
    res.json({ tickets: ownTickets });
  });

  app.post('/api/tickets', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (req.authUser?.role !== 'customer') {
      res.status(403).json({ error: 'Sign in with a player account to open a ticket.' });
      return;
    }

    const { category, subject, message, attachmentUrl } = req.body as {
      category?: TicketCategory;
      subject?: string;
      message?: string;
      attachmentUrl?: string;
    };

    const allowedCategories: TicketCategory[] = [
      'Purchase Support',
      'Payment Verification Issue (UPI)',
      'Rank Not Received',
      'Crate Key Delivery Issue',
    ];
    if (!category || !allowedCategories.includes(category)) {
      res.status(400).json({ error: 'Please select a valid ticket category.' });
      return;
    }
    const cleanSubject = String(subject || '').trim();
    const cleanMessage = String(message || '').trim();
    if (cleanSubject.length < 4 || cleanMessage.length < 10) {
      res.status(400).json({
        error: 'Subject (4+ chars) and explanation (10+ chars) are required.',
      });
      return;
    }

    const safeAttachment =
      attachmentUrl && attachmentUrl.startsWith('/api/uploads/')
        ? attachmentUrl
        : undefined;

    const ticket = await mutateDatabase((db) => {
      const user = db.users.find((u) => u.id === req.authUser?.sub);
      if (!user) return null;
      const now = new Date().toISOString();
      const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const newTicket: SupportTicket = {
        id: ticketId,
        userId: user.id,
        customerEmail: user.email,
        minecraftUsername: user.minecraftUsername,
        category,
        subject: cleanSubject,
        status: 'Open',
        unreadByAdmin: true,
        unreadByCustomer: false,
        createdAt: now,
        updatedAt: now,
        messages: [
          {
            id: `msg_${crypto.randomUUID()}`,
            ticketId,
            senderRole: 'customer',
            senderName: user.minecraftUsername || user.email,
            body: cleanMessage,
            attachmentUrl: safeAttachment,
            createdAt: now,
          },
        ],
      };
      db.tickets.unshift(newTicket);
      return newTicket;
    });

    if (!ticket) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }
    res.status(201).json({ ticket });
  });

  app.post('/api/tickets/:id/messages', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { body, attachmentUrl } = req.body as {
      body?: string;
      attachmentUrl?: string;
    };
    const cleanBody = String(body || '').trim();
    if (!cleanBody) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const safeAttachment =
      attachmentUrl && attachmentUrl.startsWith('/api/uploads/')
        ? attachmentUrl
        : undefined;

    const updated = await mutateDatabase((db) => {
      const ticket = db.tickets.find((t) => t.id === req.params.id);
      if (!ticket) return { status: 404 as const, error: 'Ticket not found.' };

      const isAdmin = req.authUser?.role === 'admin';
      if (!isAdmin && ticket.userId !== req.authUser?.sub) {
        return { status: 403 as const, error: 'You can only reply to your own tickets.' };
      }

      const now = new Date().toISOString();
      const senderUser = !isAdmin
        ? db.users.find((u) => u.id === req.authUser?.sub)
        : null;

      ticket.messages.push({
        id: `msg_${crypto.randomUUID()}`,
        ticketId: ticket.id,
        senderRole: isAdmin ? 'admin' : 'customer',
        senderName: isAdmin
          ? req.authUser?.email || 'EmberCube Staff'
          : senderUser?.minecraftUsername || ticket.minecraftUsername,
        body: cleanBody,
        attachmentUrl: safeAttachment,
        createdAt: now,
      });

      ticket.updatedAt = now;
      if (isAdmin) {
        ticket.unreadByCustomer = true;
        ticket.unreadByAdmin = false;
        if (ticket.status === 'Open') ticket.status = 'Waiting for Customer';
      } else {
        ticket.unreadByAdmin = true;
        ticket.unreadByCustomer = false;
        if (ticket.status === 'Waiting for Customer' || ticket.status === 'Resolved') {
          ticket.status = 'In Progress';
        }
      }
      return { status: 200 as const, ticket };
    });

    if (updated.status !== 200) {
      res.status(updated.status).json({ error: updated.error });
      return;
    }
    res.json({ ticket: updated.ticket });
  });

  app.patch('/api/tickets/:id/close', requireAuth, async (req: AuthenticatedRequest, res) => {
    const updated = await mutateDatabase((db) => {
      const ticket = db.tickets.find((t) => t.id === req.params.id);
      if (!ticket) return { status: 404 as const, error: 'Ticket not found.' };
      const isAdmin = req.authUser?.role === 'admin';
      if (!isAdmin && ticket.userId !== req.authUser?.sub) {
        return { status: 403 as const, error: 'Unauthorized.' };
      }
      ticket.status = 'Closed';
      ticket.updatedAt = new Date().toISOString();
      return { status: 200 as const, ticket };
    });

    if (updated.status !== 200) {
      res.status(updated.status).json({ error: updated.error });
      return;
    }
    res.json({ ticket: updated.ticket });
  });

  // =========================================================================
  // ADMIN AUTHENTICATION & PROTECTED DASHBOARD ROUTES (/api/admin/*)
  // =========================================================================

  app.get('/api/admin/status', (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const hasClaimed = Boolean(db.adminCredential?.passwordHash);
    const needsBootstrap = !envPass && !hasClaimed;
    const authUser = optionalAuth(req);

    res.json({
      needsBootstrap,
      envConfigured: Boolean(envPass),
      configuredEmailHint: envEmail || db.adminCredential?.email || null,
      authenticated: authUser?.role === 'admin',
      adminEmail: authUser?.role === 'admin' ? authUser.email : null,
    });
  });

  // One-time atomic first-run admin setup when ADMIN_PASSCODE env var is unset
  app.post('/api/admin/bootstrap', async (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass) {
      res.status(409).json({
        error: 'Admin credentials are managed via environment variables.',
      });
      return;
    }

    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    if (!validateEmail(cleanEmail)) {
      res.status(400).json({ error: 'Enter a valid administrator email.' });
      return;
    }
    if (cleanPass.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    const claimed = await mutateDatabase((db) => {
      if (db.adminCredential?.passwordHash) {
        return { alreadyClaimed: true as const };
      }
      db.adminCredential = {
        email: cleanEmail,
        passwordHash: hashPassword(cleanPass),
        claimedAt: new Date().toISOString(),
      };
      return { alreadyClaimed: false as const, email: cleanEmail };
    });

    if (claimed.alreadyClaimed) {
      res.status(409).json({ error: 'Admin account has already been initialized.' });
      return;
    }

    const token = signToken({
      sub: 'admin_root',
      email: claimed.email,
      role: 'admin',
    });

    res.status(201).json({
      token,
      admin: { email: claimed.email, role: 'admin' },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const db = loadDatabase();

    if (envPass) {
      // Configured env passcode always overrides claimed fallback hash
      const emailOk = !envEmail || cleanEmail === envEmail;
      if (!emailOk || !timingSafeEqualString(cleanPass, envPass)) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const token = signToken({
        sub: 'admin_env',
        email: cleanEmail || envEmail || 'admin@embercube.rybernt.net',
        role: 'admin',
      });
      res.json({
        token,
        admin: {
          email: cleanEmail || envEmail || 'admin@embercube.rybernt.net',
          role: 'admin',
        },
      });
      return;
    }

    if (!db.adminCredential) {
      res.status(400).json({
        error: 'Administrator account not initialized yet. Complete first-run setup.',
      });
      return;
    }

    if (
      cleanEmail !== db.adminCredential.email ||
      !verifyPassword(cleanPass, db.adminCredential.passwordHash)
    ) {
      res.status(401).json({ error: 'Invalid administrator email or password.' });
      return;
    }

    const token = signToken({
      sub: 'admin_root',
      email: db.adminCredential.email,
      role: 'admin',
    });
    res.json({
      token,
      admin: { email: db.adminCredential.email, role: 'admin' },
    });
  });

  app.get('/api/admin/dashboard', requireAdmin, async (_req, res) => {
    const db = loadDatabase();
    const paidOrders = db.orders.filter((o) => o.paymentStatus === 'paid');
    const totalRevenue = paidOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const pendingOrders = db.orders.filter(
      (o) => o.deliveryStatus === 'pending' || o.paymentStatus !== 'paid'
    ).length;
    const completedOrders = db.orders.filter(
      (o) => o.deliveryStatus === 'delivered' && o.paymentStatus === 'paid'
    ).length;
    const openTickets = db.tickets.filter(
      (t) => t.status !== 'Closed' && t.status !== 'Resolved'
    ).length;

    let pgUsers: Awaited<ReturnType<typeof getAllStoredUsers>> = [];
    let pgLogins: Awaited<ReturnType<typeof getAllRecentLogins>> = [];
    try {
      [pgUsers, pgLogins] = await Promise.all([
        getAllStoredUsers(),
        getAllRecentLogins(50),
      ]);
    } catch (err) {
      console.error('Failed to load PostgreSQL users/logins for admin dashboard:', err);
    }

    const pgUserByUid = new Map(pgUsers.map((u) => [u.uid, u]));
    const seenUids = new Set<string>();

    const customers = db.users.map((u) => {
      seenUids.add(u.id);
      const pgMatch = pgUserByUid.get(u.id);
      const customerOrders = db.orders.filter(
        (o) => o.userId === u.id || o.email === u.email
      );
      return {
        id: u.id,
        email: u.email,
        minecraftUsername: pgMatch?.minecraftUsername || u.minecraftUsername,
        platform: pgMatch?.platform || u.platform,
        authProvider: pgMatch?.authProvider || 'email',
        lastLoginAt: pgMatch?.lastLoginAt?.toISOString() || u.createdAt,
        createdAt: u.createdAt,
        orderCount: customerOrders.length,
        totalSpent: customerOrders
          .filter((o) => o.paymentStatus === 'paid')
          .reduce((s, o) => s + o.totalAmount, 0),
        orders: customerOrders,
      };
    });

    for (const pgU of pgUsers) {
      if (seenUids.has(pgU.uid)) continue;
      const customerOrders = db.orders.filter(
        (o) => o.userId === pgU.uid || o.email === pgU.email
      );
      customers.push({
        id: pgU.uid,
        email: pgU.email,
        minecraftUsername: pgU.minecraftUsername,
        platform: pgU.platform,
        authProvider: pgU.authProvider,
        lastLoginAt: pgU.lastLoginAt?.toISOString() || new Date().toISOString(),
        createdAt: pgU.createdAt?.toISOString() || new Date().toISOString(),
        orderCount: customerOrders.length,
        totalSpent: customerOrders
          .filter((o) => o.paymentStatus === 'paid')
          .reduce((s, o) => s + o.totalAmount, 0),
        orders: customerOrders,
      });
    }

    res.json({
      stats: {
        totalRevenue,
        totalOrders: db.orders.length,
        pendingOrders,
        completedOrders,
        totalCustomers: customers.length,
        openSupportTickets: openTickets,
        productsListed: db.products.length,
      },
      settings: db.settings,
      categories: db.categories,
      products: db.products,
      bundles: db.bundles,
      orders: db.orders,
      invoices: db.invoices,
      customers,
      loginLogs: pgLogins.map((l) => ({
        id: l.id,
        uid: l.uid,
        email: l.email,
        minecraftUsername: l.minecraftUsername,
        authProvider: l.authProvider,
        loggedInAt: l.loggedInAt?.toISOString() || new Date().toISOString(),
      })),
      tickets: db.tickets,
      upiAuditLogs: db.upiAuditLogs,
    });
  });

  // Admin Product CRUD (strictly enforces Ranks & Crate Keys only)
  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    const body = req.body as Partial<Product>;
    if (!body.name || !body.category || !validateProductCategory(body.category)) {
      res.status(400).json({
        error: 'Product name and valid category ("Ranks" or "Crate Keys") are required.',
      });
      return;
    }

    const priceLifetime = Math.max(0, Math.round(Number(body.priceLifetime || 0)));
    if (priceLifetime <= 0) {
      res.status(400).json({ error: 'Lifetime / base INR price must be greater than 0.' });
      return;
    }

    const product = await mutateDatabase((db) => {
      const slugBase = String(body.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const id = `${body.category === 'Ranks' ? 'rank' : 'crate'}-${slugBase}-${crypto
        .randomBytes(2)
        .toString('hex')}`;

      const newProduct: Product = {
        id,
        slug: slugBase || id,
        name: String(body.name).trim(),
        category: body.category!,
        shortDescription: String(body.shortDescription || '').trim(),
        artworkUrl: String(body.artworkUrl || '').trim(),
        artworkTheme: body.artworkTheme || (body.category === 'Ranks' ? 'knight' : 'rare'),
        prefixTextureUrl: body.prefixTextureUrl ? String(body.prefixTextureUrl).trim() : undefined,
        prefixTagText:
          body.category === 'Ranks'
            ? String(body.prefixTagText || body.name).toUpperCase().slice(0, 14)
            : undefined,
        prefixColors: body.prefixColors || {
          bg: '#1A2026',
          border: '#F0A52B',
          text: '#FFFFFF',
          accent: '#F0A52B',
        },
        price30Days:
          body.category === 'Ranks' && Number(body.price30Days) > 0
            ? Math.round(Number(body.price30Days))
            : undefined,
        originalPrice30Days:
          body.category === 'Ranks' && Number(body.originalPrice30Days) > 0
            ? Math.round(Number(body.originalPrice30Days))
            : undefined,
        priceLifetime,
        originalPriceLifetime:
          Number(body.originalPriceLifetime) > 0
            ? Math.round(Number(body.originalPriceLifetime))
            : undefined,
        durationsSupported:
          body.category === 'Ranks' && Array.isArray(body.durationsSupported) && body.durationsSupported.length > 0
            ? body.durationsSupported
            : ['Lifetime'],
        gamemodesSupported:
          Array.isArray(body.gamemodesSupported) && body.gamemodesSupported.length > 0
            ? body.gamemodesSupported
            : db.settings.availableGamemodes,
        perks: Array.isArray(body.perks) ? body.perks.filter(Boolean) : [],
        crateRewards: Array.isArray(body.crateRewards) ? body.crateRewards : undefined,
        enabled: body.enabled !== false,
        featured: Boolean(body.featured),
        isDemoData: Boolean(body.isDemoData),
        sortOrder: db.products.length + 1,
        updatedAt: new Date().toISOString(),
      };

      db.products.push(newProduct);
      return newProduct;
    });

    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const body = req.body as Partial<Product>;
    if (body.category && !validateProductCategory(body.category)) {
      res.status(400).json({ error: 'Category must be "Ranks" or "Crate Keys".' });
      return;
    }

    const updated = await mutateDatabase((db) => {
      const idx = db.products.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return null;
      const existing = db.products[idx];
      const nextCategory = body.category || existing.category;

      const merged: Product = {
        ...existing,
        ...body,
        id: existing.id,
        category: nextCategory,
        name: body.name !== undefined ? String(body.name).trim() : existing.name,
        shortDescription:
          body.shortDescription !== undefined
            ? String(body.shortDescription).trim()
            : existing.shortDescription,
        priceLifetime:
          body.priceLifetime !== undefined
            ? Math.max(1, Math.round(Number(body.priceLifetime)))
            : existing.priceLifetime,
        isDemoData: body.isDemoData !== undefined ? body.isDemoData : false,
        updatedAt: new Date().toISOString(),
      };
      db.products[idx] = merged;
      return merged;
    });

    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const removed = await mutateDatabase((db) => {
      const before = db.products.length;
      db.products = db.products.filter((p) => p.id !== req.params.id);
      return db.products.length < before;
    });

    if (!removed) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Orders Delivery Management (Blocks marking unverified payments as paid)
  app.patch('/api/admin/orders/:id/delivery', requireAdmin, async (req, res) => {
    const { deliveryStatus, deliveryNote } = req.body as {
      deliveryStatus?: Order['deliveryStatus'];
      deliveryNote?: string;
    };
    const allowed = ['pending', 'queued', 'delivered', 'failed'];
    if (!deliveryStatus || !allowed.includes(deliveryStatus)) {
      res.status(400).json({ error: 'Invalid delivery status.' });
      return;
    }

    const result = await mutateDatabase((db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return { status: 404 as const, error: 'Order not found.' };

      if (
        (deliveryStatus === 'queued' || deliveryStatus === 'delivered') &&
        !canDeliverOrder(order)
      ) {
        return {
          status: 400 as const,
          error:
            'Cannot queue or mark delivery completed until payment has been verified by the payment gateway.',
        };
      }

      order.deliveryStatus = deliveryStatus;
      if (deliveryNote !== undefined) {
        order.deliveryNote = String(deliveryNote).trim();
      }
      order.updatedAt = new Date().toISOString();
      return { status: 200 as const, order };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ order: result.order });
  });

  // Admin Manual UPI Payment Verification (Approve / Reject against real UPI account records)
  app.post('/api/admin/orders/:id/verify-upi', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const { decision, note, confirmedAgainstBank } = req.body as {
      decision?: 'approve' | 'reject';
      note?: string;
      confirmedAgainstBank?: boolean;
    };

    if (decision !== 'approve' && decision !== 'reject') {
      res.status(400).json({ error: 'Decision must be either "approve" or "reject".' });
      return;
    }

    const adminEmail = req.authUser?.email || 'admin@embercube.rybernt.net';
    const cleanNote = String(note || '').trim();

    if (decision === 'approve' && confirmedAgainstBank !== true) {
      res.status(400).json({
        error: 'Confirm that you verified the credit against actual UPI / bank account records before approving.',
      });
      return;
    }
    if (decision === 'reject' && cleanNote.length < 4) {
      res.status(400).json({
        error: 'Please enter a clear rejection reason (at least 4 characters) for the customer and audit log.',
      });
      return;
    }

    const result = await mutateDatabase((db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        return { status: 404 as const, error: 'Order not found.' };
      }

      if (order.paymentStatus === 'paid') {
        return {
          status: 409 as const,
          error: 'Order payment has already been verified and approved.',
        };
      }

      if (order.paymentStatus !== 'awaiting_verification' && order.paymentStatus !== 'pending') {
        return {
          status: 409 as const,
          error: `Cannot verify order in status "${order.paymentStatus}".`,
        };
      }

      const now = new Date().toISOString();

      if (decision === 'approve') {
        if (order.upiTransactionRef) {
          const dup = findDuplicateUpiReference(db.orders, order.upiTransactionRef, order.id);
          if (dup) {
            return {
              status: 409 as const,
              error: `Duplicate transaction reference ${order.upiTransactionRef} is already linked to active order ${dup.id}.`,
            };
          }
        }

        order.paymentStatus = 'paid';
        order.paymentVerifiedAt = now;
        order.verifiedByAdmin = adminEmail;
        order.updatedAt = now;

        // Generate/update verified Invoice
        let invoice = db.invoices.find((i) => i.orderId === order.id);
        if (!invoice) {
          invoice = {
            invoiceNumber: order.invoiceNumber,
            orderId: order.id,
            customerEmail: order.email,
            minecraftUsername: order.minecraftUsername,
            platform: order.platform,
            items: order.items,
            subtotal: order.subtotal,
            discount: order.discountTotal,
            totalPaid: order.totalAmount,
            currency: 'INR',
            paymentMethod: order.paymentMethodLabel,
            paymentStatus: 'paid',
            paymentReference: order.upiTransactionRef || order.paymentReference,
            verifiedByAdmin: adminEmail,
            issuedAt: now,
          };
          db.invoices.unshift(invoice);
        } else {
          invoice.paymentStatus = 'paid';
          invoice.paymentReference = order.upiTransactionRef || order.paymentReference;
          invoice.verifiedByAdmin = adminEmail;
          invoice.issuedAt = now;
        }

        db.payments.unshift({
          id: `pay_${crypto.randomUUID()}`,
          orderId: order.id,
          provider: order.paymentProvider,
          providerTransactionId: order.upiTransactionRef || order.paymentReference,
          amount: order.totalAmount,
          currency: 'INR',
          status: 'paid',
          verifiedAt: now,
          createdAt: now,
          note: cleanNote || `Verified against UPI account records by ${adminEmail}`,
        });

        db.upiAuditLogs.unshift({
          id: `audit_${crypto.randomUUID()}`,
          orderId: order.id,
          action: 'approved',
          actorEmail: adminEmail,
          actorRole: 'admin',
          upiTransactionRef: order.upiTransactionRef,
          amount: order.totalAmount,
          note:
            cleanNote ||
            `Approved ₹${order.totalAmount} for ${order.minecraftUsername} after verifying UPI records.`,
          createdAt: now,
        });

        // Trigger Minecraft rank / crate-key delivery ONLY after verified approval
        const delivery = buildOrderDeliveryActions(order, db.products, db.bundles);
        order.deliveryLog = delivery.commands;

        if (delivery.allSucceeded && delivery.commands.length > 0) {
          order.deliveryStatus = 'delivered';
          order.deliveryNote = `Payment verified by ${adminEmail}. Delivered ${delivery.commands.length} rank/crate command(s) to ${order.minecraftUsername}.`;
          db.upiAuditLogs.unshift({
            id: `audit_${crypto.randomUUID()}`,
            orderId: order.id,
            action: 'delivery_triggered',
            actorEmail: adminEmail,
            actorRole: 'system',
            upiTransactionRef: order.upiTransactionRef,
            amount: order.totalAmount,
            note: `Dispatched ${delivery.commands.length} Minecraft delivery command(s) for ${order.minecraftUsername}.`,
            createdAt: now,
          });
        } else {
          order.deliveryStatus = 'failed';
          order.deliveryNote =
            'Payment verified, but delivery execution encountered an issue. Review item configuration and click Retry Delivery.';
          db.upiAuditLogs.unshift({
            id: `audit_${crypto.randomUUID()}`,
            orderId: order.id,
            action: 'delivery_failed',
            actorEmail: adminEmail,
            actorRole: 'system',
            upiTransactionRef: order.upiTransactionRef,
            amount: order.totalAmount,
            note: `Delivery could not complete for ${order.minecraftUsername} after verification.`,
            createdAt: now,
          });
        }

        // Automatically open one support ticket after payment is verified.
        // Link it to the customer's EmberCube account so it appears in their account page.
        if (order.userId && !order.supportTicketId) {
          const ticketUser = db.users.find((user) => user.id === order.userId);
          if (ticketUser) {
            const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
            const ticketNow = new Date().toISOString();
            const ticket: SupportTicket = {
              id: ticketId,
              userId: ticketUser.id,
              customerEmail: ticketUser.email || order.email,
              minecraftUsername: ticketUser.minecraftUsername || order.minecraftUsername,
              category: delivery.allSucceeded ? 'Purchase Support' : 'Rank Not Received',
              subject: `Payment confirmed — Order ${order.id}`,
              status: 'Open',
              unreadByAdmin: true,
              unreadByCustomer: false,
              createdAt: ticketNow,
              updatedAt: ticketNow,
              messages: [{
                id: `msg_${crypto.randomUUID()}`,
                ticketId,
                senderRole: 'admin',
                senderName: 'EmberCube System',
                body: delivery.allSucceeded
                  ? `Your payment of ₹${order.totalAmount} has been verified for order ${order.id}. Your order is marked as delivered. This ticket was created automatically so you can contact support if anything is missing.`
                  : `Your payment of ₹${order.totalAmount} has been verified for order ${order.id}, but item delivery needs staff attention. Our team has been notified and will follow up here.`,
                createdAt: ticketNow,
              }],
            };
            db.tickets.unshift(ticket);
            order.supportTicketId = ticketId;
          }
        }

        // Notify customer
        const notification: CustomerNotification = {
          id: `notif_${crypto.randomUUID()}`,
          userId: order.userId,
          customerEmail: order.email,
          orderId: order.id,
          type: delivery.allSucceeded ? 'delivery_completed' : 'payment_verified',
          title: delivery.allSucceeded
            ? `Payment Verified & Items Delivered (${order.id})`
            : `Payment Verified (${order.id})`,
          message: delivery.allSucceeded
            ? `Your UPI payment of ₹${order.totalAmount} (UTR: ${order.upiTransactionRef || 'Verified'}) has been approved! Your items have been delivered to ${order.minecraftUsername} (${order.platform}). Invoice ${invoice.invoiceNumber} is ready.`
            : `Your UPI payment of ₹${order.totalAmount} has been verified. Delivery is queued for manual staff completion.`,
          read: false,
          createdAt: now,
        };
        db.notifications.unshift(notification);
        order.customerNotifiedAt = now;

        return { status: 200 as const, order, invoice, notification };
      }

      // Decision: reject
      order.paymentStatus = 'failed';
      order.deliveryStatus = 'failed';
      order.rejectedAt = now;
      order.verifiedByAdmin = adminEmail;
      order.rejectionReason = cleanNote;
      order.deliveryNote = `Payment rejected: ${cleanNote}`;
      order.updatedAt = now;

      const invoice = db.invoices.find((i) => i.orderId === order.id);
      if (invoice) {
        invoice.paymentStatus = 'failed';
        invoice.verifiedByAdmin = adminEmail;
      }

      db.payments.unshift({
        id: `pay_${crypto.randomUUID()}`,
        orderId: order.id,
        provider: order.paymentProvider,
        providerTransactionId: order.upiTransactionRef || order.paymentReference,
        amount: order.totalAmount,
        currency: 'INR',
        status: 'failed',
        createdAt: now,
        note: `Rejected by ${adminEmail}: ${cleanNote}`,
      });

      db.upiAuditLogs.unshift({
        id: `audit_${crypto.randomUUID()}`,
        orderId: order.id,
        action: 'rejected',
        actorEmail: adminEmail,
        actorRole: 'admin',
        upiTransactionRef: order.upiTransactionRef,
        amount: order.totalAmount,
        note: `Rejected order ${order.id} (UTR: ${order.upiTransactionRef || 'N/A'}). Reason: ${cleanNote}`,
        createdAt: now,
      });

      const notification: CustomerNotification = {
        id: `notif_${crypto.randomUUID()}`,
        userId: order.userId,
        customerEmail: order.email,
        orderId: order.id,
        type: 'payment_rejected',
        title: `UPI Verification Declined (${order.id})`,
        message: `We could not confirm your UPI payment (UTR: ${order.upiTransactionRef || 'N/A'}) against our account records. Reason: ${cleanNote}. Please check your transaction or open a Support Ticket.`,
        read: false,
        createdAt: now,
      };
      db.notifications.unshift(notification);
      order.customerNotifiedAt = now;

      return { status: 200 as const, order, invoice, notification };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.json({
      order: result.order,
      invoice: result.invoice,
      notification: result.notification,
    });
  });

  // Admin Retry Failed Delivery (Strictly blocked if payment is not verified/paid)
  app.post('/api/admin/orders/:id/retry-delivery', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const adminEmail = req.authUser?.email || 'admin@embercube.rybernt.net';
    const result = await mutateDatabase((db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return { status: 404 as const, error: 'Order not found.' };
      if (!canDeliverOrder(order)) {
        return {
          status: 400 as const,
          error: 'Cannot deliver items until payment is verified.',
        };
      }

      const now = new Date().toISOString();
      const delivery = buildOrderDeliveryActions(order, db.products, db.bundles);
      order.deliveryLog = delivery.commands;
      order.updatedAt = now;

      if (delivery.allSucceeded && delivery.commands.length > 0) {
        order.deliveryStatus = 'delivered';
        order.deliveryNote = `Delivery retried and completed by ${adminEmail}.`;
        db.upiAuditLogs.unshift({
          id: `audit_${crypto.randomUUID()}`,
          orderId: order.id,
          action: 'delivery_retried',
          actorEmail: adminEmail,
          actorRole: 'admin',
          upiTransactionRef: order.upiTransactionRef,
          amount: order.totalAmount,
          note: `Retried and completed delivery for ${order.minecraftUsername}.`,
          createdAt: now,
        });
        db.notifications.unshift({
          id: `notif_${crypto.randomUUID()}`,
          userId: order.userId,
          customerEmail: order.email,
          orderId: order.id,
          type: 'delivery_completed',
          title: `Order Delivered (${order.id})`,
          message: `Your verified items for ${order.id} have now been delivered to ${order.minecraftUsername}.`,
          read: false,
          createdAt: now,
        });
      } else {
        order.deliveryStatus = 'failed';
        order.deliveryNote = 'Retry delivery failed. Check product/bundle IDs.';
      }

      return { status: 200 as const, order };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ order: result.order });
  });

  // Admin Ticket Controls
  app.patch('/api/admin/tickets/:id', requireAdmin, async (req, res) => {
    const { status, assignedStaff } = req.body as {
      status?: TicketStatus;
      assignedStaff?: string;
    };
    const allowedStatuses: TicketStatus[] = [
      'Open',
      'In Progress',
      'Waiting for Customer',
      'Resolved',
      'Closed',
    ];
    if (status && !allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid ticket status.' });
      return;
    }

    const updated = await mutateDatabase((db) => {
      const ticket = db.tickets.find((t) => t.id === req.params.id);
      if (!ticket) return null;
      if (status) ticket.status = status;
      if (assignedStaff !== undefined) {
        ticket.assignedStaff = String(assignedStaff).trim() || undefined;
      }
      ticket.unreadByAdmin = false;
      ticket.updatedAt = new Date().toISOString();
      return ticket;
    });

    if (!updated) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.json({ ticket: updated });
  });

  // Admin Bundle Offers CRUD
  app.post('/api/admin/bundles', requireAdmin, async (req, res) => {
    const body = req.body as Partial<BundleOffer>;
    if (!body.name || !Number(body.bundlePrice)) {
      res.status(400).json({ error: 'Bundle name and price are required.' });
      return;
    }

    const bundle = await mutateDatabase((db) => {
      const newBundle: BundleOffer = {
        id: `bundle-${crypto.randomBytes(3).toString('hex')}`,
        name: String(body.name).trim(),
        tagline: String(body.tagline || 'Unlock more. Save more.').trim(),
        description: String(body.description || '').trim(),
        artworkUrl: String(
          body.artworkUrl || '/src/assets/images/ember_bundle_banner_1796544504947.jpg'
        ),
        includedItems: Array.isArray(body.includedItems) ? body.includedItems : [],
        originalPrice: Math.max(1, Math.round(Number(body.originalPrice || body.bundlePrice))),
        bundlePrice: Math.max(1, Math.round(Number(body.bundlePrice))),
        enabled: body.enabled !== false,
        featured: body.featured !== false,
        updatedAt: new Date().toISOString(),
      };
      db.bundles.push(newBundle);
      return newBundle;
    });

    res.status(201).json({ bundle });
  });

  app.put('/api/admin/bundles/:id', requireAdmin, async (req, res) => {
    const body = req.body as Partial<BundleOffer>;
    const updated = await mutateDatabase((db) => {
      const idx = db.bundles.findIndex((b) => b.id === req.params.id);
      if (idx === -1) return null;
      const merged: BundleOffer = {
        ...db.bundles[idx],
        ...body,
        id: db.bundles[idx].id,
        originalPrice:
          body.originalPrice !== undefined
            ? Math.max(1, Math.round(Number(body.originalPrice)))
            : db.bundles[idx].originalPrice,
        bundlePrice:
          body.bundlePrice !== undefined
            ? Math.max(1, Math.round(Number(body.bundlePrice)))
            : db.bundles[idx].bundlePrice,
        updatedAt: new Date().toISOString(),
      };
      db.bundles[idx] = merged;
      return merged;
    });

    if (!updated) {
      res.status(404).json({ error: 'Bundle not found.' });
      return;
    }
    res.json({ bundle: updated });
  });

  // Admin Homepage & Store Settings Editor (includes Manual UPI QR configuration)
  app.put('/api/admin/settings', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const body = req.body as Partial<Record<string, unknown>>;

    let validatedUpiId: string | undefined;
    if (typeof body.upiId === 'string') {
      const check = validateUpiId(body.upiId);
      if (body.upiEnabled !== false && !check.valid) {
        res.status(400).json({ error: check.error });
        return;
      }
      validatedUpiId = check.normalized;
    }

    let safeQrUrl: string | undefined;
    if (typeof body.upiQrUrl === 'string') {
      const trimmedQr = body.upiQrUrl.trim();
      if (
        trimmedQr &&
        !trimmedQr.startsWith('/api/uploads/') &&
        !trimmedQr.startsWith('/assets/')
      ) {
        res.status(400).json({
          error: 'UPI QR image must be uploaded via the Store Admin uploader.',
        });
        return;
      }
      safeQrUrl = trimmedQr;
    }

    const adminEmail = req.authUser?.email || 'admin@embercube.rybernt.net';

    const updated = await mutateDatabase((db) => {
      const nextUpiEnabled =
        typeof body.upiEnabled === 'boolean'
          ? body.upiEnabled
          : db.settings.upiEnabled;

      const upiTouched =
        typeof body.upiEnabled === 'boolean' ||
        typeof body.upiId === 'string' ||
        typeof body.upiQrUrl === 'string' ||
        typeof body.upiInstructions === 'string' ||
        typeof body.upiAccountName === 'string';

      db.settings = {
        ...db.settings,
        serverName:
          typeof body.serverName === 'string' && body.serverName.trim()
            ? body.serverName.trim()
            : db.settings.serverName,
        serverIp:
          typeof body.serverIp === 'string' && body.serverIp.trim()
            ? body.serverIp.trim()
            : db.settings.serverIp,
        heroHeading:
          typeof body.heroHeading === 'string' && body.heroHeading.trim()
            ? body.heroHeading.trim()
            : db.settings.heroHeading,
        heroSubheading:
          typeof body.heroSubheading === 'string' && body.heroSubheading.trim()
            ? body.heroSubheading.trim()
            : db.settings.heroSubheading,
        promoBannerText:
          typeof body.promoBannerText === 'string'
            ? body.promoBannerText.trim()
            : db.settings.promoBannerText,
        promoBannerEnabled:
          typeof body.promoBannerEnabled === 'boolean'
            ? body.promoBannerEnabled
            : db.settings.promoBannerEnabled,
        discordUrl:
          typeof body.discordUrl === 'string'
            ? body.discordUrl.trim()
            : db.settings.discordUrl,
        youtubeUrl:
          typeof body.youtubeUrl === 'string'
            ? body.youtubeUrl.trim()
            : db.settings.youtubeUrl,
        twitterUrl:
          typeof body.twitterUrl === 'string'
            ? body.twitterUrl.trim()
            : db.settings.twitterUrl,
        availableGamemodes: Array.isArray(body.availableGamemodes)
          ? (body.availableGamemodes as string[]).map((g) => String(g).trim()).filter(Boolean)
          : db.settings.availableGamemodes,
        featuredProductIds: Array.isArray(body.featuredProductIds)
          ? (body.featuredProductIds as string[])
          : db.settings.featuredProductIds,
        upiEnabled: nextUpiEnabled,
        upiId: validatedUpiId !== undefined ? validatedUpiId : db.settings.upiId,
        upiAccountName:
          typeof body.upiAccountName === 'string'
            ? body.upiAccountName.trim()
            : db.settings.upiAccountName,
        upiQrUrl: safeQrUrl !== undefined ? safeQrUrl : db.settings.upiQrUrl,
        upiInstructions:
          typeof body.upiInstructions === 'string'
            ? body.upiInstructions.trim()
            : db.settings.upiInstructions,
        supportedPaymentMethods: buildSupportedPaymentMethods(nextUpiEnabled),
      };

      if (upiTouched) {
        db.upiAuditLogs.unshift({
          id: `audit_${crypto.randomUUID()}`,
          action: 'upi_settings_updated',
          actorEmail: adminEmail,
          actorRole: 'admin',
          note: `Updated Manual UPI settings (Enabled: ${db.settings.upiEnabled ? 'Yes' : 'No'}, UPI ID: ${db.settings.upiId}).`,
          createdAt: new Date().toISOString(),
        });
      }

      return db.settings;
    });

    res.json({ settings: updated });
  });

  // Vite middleware is local-only; Vercel serves the frontend and /api/* separately.
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

if (!process.env.VERCEL) {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`EmberCube Store server listening on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start EmberCube server:', err);
      process.exit(1);
    });
}
