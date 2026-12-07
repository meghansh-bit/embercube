import fs from 'node:fs';
import path from 'node:path';
import type {
  BundleOffer,
  CategoryInfo,
  CouponRedemptionRecord,
  CustomerNotification,
  Invoice,
  MinecraftPlatform,
  Order,
  Product,
  SiteSettings,
  SupportTicket,
  UpiAuditLog,
} from '../src/types/store.ts';
import {
  DEFAULT_BUNDLES,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
} from './seed.ts';

export interface StoredUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  minecraftUsername: string;
  platform: MinecraftPlatform;
  role: 'customer' | 'admin';
  createdAt: string;
}

export interface StoredAdminCredential {
  email: string;
  passwordHash: string;
  claimedAt: string;
}

export interface StoredPaymentLog {
  id: string;
  orderId: string;
  provider: string;
  providerTransactionId?: string;
  amount: number;
  currency: 'INR';
  status: string;
  verifiedAt?: string;
  createdAt: string;
  note?: string;
}

export interface DatabaseSchema {
  settings: SiteSettings;
  categories: CategoryInfo[];
  products: Product[];
  bundles: BundleOffer[];
  users: StoredUserRecord[];
  adminCredential: StoredAdminCredential | null;
  orders: Order[];
  invoices: Invoice[];
  payments: StoredPaymentLog[];
  tickets: SupportTicket[];
  upiAuditLogs: UpiAuditLog[];
  notifications: CustomerNotification[];
  couponRedemptions: CouponRedemptionRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'embercube.db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function createInitialState(): DatabaseSchema {
  return {
    settings: { ...DEFAULT_SITE_SETTINGS },
    categories: [...DEFAULT_CATEGORIES],
    products: [...DEFAULT_PRODUCTS],
    bundles: [...DEFAULT_BUNDLES],
    users: [],
    adminCredential: null,
    orders: [],
    invoices: [],
    payments: [],
    tickets: [],
    upiAuditLogs: [],
    notifications: [],
    couponRedemptions: [],
  };
}

let writeQueue: Promise<void> = Promise.resolve();
let cachedDb: DatabaseSchema | null = null;

export function buildSupportedPaymentMethods(upiEnabled: boolean): string[] {
  const methods: string[] = [];
  if (upiEnabled) {
    methods.push('Manual UPI QR');
  }
  if (process.env.PAYNOW_MERCHANT_ID && process.env.PAYNOW_API_KEY) {
    methods.push('PayNow', 'UPI');
  }
  return methods;
}

export function loadDatabase(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDirectories();

  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialState();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    cachedDb = initial;
    return cachedDb;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const initial = createInitialState();

    const upiEnabled =
      typeof parsed.settings?.upiEnabled === 'boolean'
        ? parsed.settings.upiEnabled
        : initial.settings.upiEnabled;

    const defaultArtworkById = new Map(
      initial.products.map((p) => [p.id, p.artworkUrl] as const)
    );
    const loadedProducts = (Array.isArray(parsed.products) ? parsed.products : initial.products).map((p) => {
      const seedArt = defaultArtworkById.get(p.id);
      const isLegacyAllRealms =
        Array.isArray(p.gamemodesSupported) &&
        p.gamemodesSupported.length === 3 &&
        p.gamemodesSupported.includes('Survival') &&
        p.gamemodesSupported.includes('Skyblock');
      return {
        ...p,
        artworkUrl: !p.artworkUrl && seedArt ? seedArt : p.artworkUrl,
        gamemodesSupported: isLegacyAllRealms ? ['Lifesteal'] : p.gamemodesSupported,
      };
    });

    const loadedGamemodes = Array.isArray(parsed.settings?.availableGamemodes)
      ? parsed.settings.availableGamemodes
      : initial.settings.availableGamemodes;
    const normalizedGamemodes =
      loadedGamemodes.length === 3 &&
      loadedGamemodes.includes('Survival') &&
      loadedGamemodes.includes('Skyblock')
        ? ['Lifesteal']
        : loadedGamemodes;

    cachedDb = {
      settings: {
        ...initial.settings,
        ...(parsed.settings || {}),
        availableGamemodes: normalizedGamemodes,
        discordUrl:
          !parsed.settings?.discordUrl ||
          parsed.settings.discordUrl === 'https://discord.gg/embercube'
            ? initial.settings.discordUrl
            : parsed.settings.discordUrl,
        upiEnabled,
        upiId: parsed.settings?.upiId ?? initial.settings.upiId,
        upiAccountName: parsed.settings?.upiAccountName ?? initial.settings.upiAccountName,
        upiQrUrl:
          !parsed.settings?.upiQrUrl ||
          parsed.settings.upiQrUrl === '/assets/aistudio/IMG-20260803-WA0003_04271607.jpg'
            ? initial.settings.upiQrUrl
            : parsed.settings.upiQrUrl,
        upiInstructions: parsed.settings?.upiInstructions ?? initial.settings.upiInstructions,
        paymentProviderName: process.env.PAYMENT_PROVIDER || parsed.settings?.paymentProviderName || 'PayNow',
        paymentProviderConfigured: Boolean(
          process.env.PAYNOW_MERCHANT_ID && process.env.PAYNOW_API_KEY
        ),
        supportedPaymentMethods: buildSupportedPaymentMethods(upiEnabled),
      },
      categories: DEFAULT_CATEGORIES, // Strictly enforce ONLY Ranks & Crate Keys
      products: loadedProducts,
      bundles: Array.isArray(parsed.bundles) ? parsed.bundles : initial.bundles,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      adminCredential: parsed.adminCredential || null,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      upiAuditLogs: Array.isArray(parsed.upiAuditLogs) ? parsed.upiAuditLogs : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      couponRedemptions: Array.isArray(parsed.couponRedemptions) ? parsed.couponRedemptions : [],
    };
    return cachedDb;
  } catch {
    const fallback = createInitialState();
    cachedDb = fallback;
    return cachedDb;
  }
}

export async function mutateDatabase<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  const result = writeQueue.then(async () => {
    const db = loadDatabase();
    const out = await mutator(db);
    ensureDirectories();
    const tmpPath = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpPath, DB_FILE);
    return out;
  });

  writeQueue = result.then(
    () => undefined,
    () => undefined
  );

  return result;
}
