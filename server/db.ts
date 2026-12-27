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
import { DEFAULT_BUNDLES, DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, DEFAULT_SITE_SETTINGS } from './seed.ts';
import { pool } from '../src/db/index.ts';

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

export const UPLOADS_DIR = '/tmp/embercube-uploads';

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

let cachedDb: DatabaseSchema | null = null;
let initialization: Promise<void> | null = null;

function normalizeState(value: Partial<DatabaseSchema> | null | undefined): DatabaseSchema {
  const initial = createInitialState();
  const parsed = value || {};
  const upiEnabled =
    typeof parsed.settings?.upiEnabled === 'boolean'
      ? parsed.settings.upiEnabled
      : initial.settings.upiEnabled;
  const products = Array.isArray(parsed.products) ? parsed.products : initial.products;
  return {
    settings: {
      ...initial.settings,
      ...(parsed.settings || {}),
      upiEnabled,
      upiId: '9872225995@fam',
      upiAccountName: 'Meghansh Mittal',
      availableGamemodes: ['Survival'],
      supportedPaymentMethods: buildSupportedPaymentMethods(upiEnabled),
    },
    categories: DEFAULT_CATEGORIES,
    products: products.map((product) => {
      const seed = initial.products.find((item) => item.id === product.id);
      return {
        ...product,
        artworkUrl: product.artworkUrl || seed?.artworkUrl,
        gamemodesSupported: ['Survival'],
        ...(product.category === 'Ranks' ? { durationsSupported: ['Lifetime'], price30Days: undefined, originalPrice30Days: undefined } : {}),
      };
    }),
    bundles: (Array.isArray(parsed.bundles) ? parsed.bundles : initial.bundles).map((bundle) => ({
      ...bundle,
      description: bundle.description.replace(/Lifesteal/gi, 'Survival'),
      includedItems: bundle.includedItems.map((item) => ({ ...item, gamemode: 'Survival', ...(item.category === 'Ranks' ? { duration: 'Lifetime' as const } : {}) })),
    })),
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
}

export function buildSupportedPaymentMethods(upiEnabled: boolean): string[] {
  const methods: string[] = [];
  if (upiEnabled) methods.push('Manual UPI QR');
  if (process.env.PAYNOW_MERCHANT_ID && process.env.PAYNOW_API_KEY) methods.push('PayNow', 'UPI');
  return methods;
}

async function readState(): Promise<DatabaseSchema> {
  const result = await pool.query<{ state: Partial<DatabaseSchema> }>(
    'select state from public.embercube_state where id = 1'
  );
  if (result.rows[0]) return normalizeState(result.rows[0].state);
  const initial = createInitialState();
  await pool.query(
    'insert into public.embercube_state (id, state) values (1, $1::jsonb) on conflict (id) do nothing',
    [JSON.stringify(initial)]
  );
  const inserted = await pool.query<{ state: Partial<DatabaseSchema> }>(
    'select state from public.embercube_state where id = 1'
  );
  return normalizeState(inserted.rows[0]?.state);
}

export async function initializeDatabase(): Promise<void> {
  if (!initialization) {
    initialization = readState().then((state) => {
      cachedDb = state;
    }).catch((error) => {
      initialization = null;
      throw error;
    });
  }
  await initialization;
}

export async function refreshDatabase(): Promise<void> {
  cachedDb = await readState();
}

export function loadDatabase(): DatabaseSchema {
  if (!cachedDb) throw new Error('Database has not been initialized for this request.');
  return cachedDb;
}

export async function mutateDatabase<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const locked = await client.query<{ state: Partial<DatabaseSchema> }>(
      'select state from public.embercube_state where id = 1 for update'
    );
    const state = normalizeState(locked.rows[0]?.state);
    const output = await mutator(state);
    await client.query(
      'update public.embercube_state set state = $1::jsonb, updated_at = now() where id = 1',
      [JSON.stringify(state)]
    );
    await client.query('commit');
    cachedDb = state;
    return output;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
