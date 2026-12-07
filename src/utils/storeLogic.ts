import type {
  BundleOffer,
  CartItem,
  DeliveryCommandRecord,
  DurationOption,
  MinecraftPlatform,
  Order,
  Product,
  StoreCategoryName,
} from '../types/store';

export const ALLOWED_CATEGORIES: readonly StoreCategoryName[] = ['Ranks', 'Crate Keys'];

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function validateProductCategory(category: string): category is StoreCategoryName {
  return category === 'Ranks' || category === 'Crate Keys';
}

export function getProductUnitPrice(
  product: Product,
  duration?: DurationOption
): { price: number; originalPrice?: number; discountPercent: number } {
  const use30Days =
    product.category === 'Ranks' &&
    duration === '30 Days' &&
    typeof product.price30Days === 'number' &&
    product.price30Days > 0;

  const price = use30Days ? (product.price30Days as number) : product.priceLifetime;
  const originalPrice = use30Days ? product.originalPrice30Days : product.originalPriceLifetime;

  const hasDiscount = typeof originalPrice === 'number' && originalPrice > price;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;

  return {
    price,
    originalPrice: hasDiscount ? originalPrice : undefined,
    discountPercent,
  };
}

export function calculateBundleMetrics(bundle: BundleOffer): {
  originalPrice: number;
  bundlePrice: number;
  savingsAmount: number;
  discountPercent: number;
} {
  const original = Math.max(0, Math.round(bundle.originalPrice));
  const finalPrice = Math.max(0, Math.round(bundle.bundlePrice));
  const savingsAmount = Math.max(0, original - finalPrice);
  const discountPercent =
    original > 0 && savingsAmount > 0 ? Math.round((savingsAmount / original) * 100) : 0;

  return {
    originalPrice: original,
    bundlePrice: finalPrice,
    savingsAmount,
    discountPercent,
  };
}

export function sanitizeQuantity(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  const floored = Math.floor(qty);
  if (floored < 1) return 1;
  if (floored > 50) return 50;
  return floored;
}

export const PROMO_COUPONS = {
  EMBER20: {
    code: 'EMBER20',
    discountPercent: 20,
    oneTimePerCustomer: true,
    description: 'Flat 20% off on any product (one-time use)',
  },
} as const;

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, '');
}

export function calculateCouponDiscount(
  amountAfterItemDiscounts: number,
  couponCode?: string | null
): {
  code: string | null;
  discountPercent: number;
  discountAmount: number;
  finalTotal: number;
} {
  const safeBase = Math.max(0, Math.round(amountAfterItemDiscounts));
  const normalized = couponCode ? normalizeCouponCode(couponCode) : '';
  if (normalized === PROMO_COUPONS.EMBER20.code && safeBase > 0) {
    const discountAmount = Math.round(safeBase * 0.2);
    return {
      code: PROMO_COUPONS.EMBER20.code,
      discountPercent: 20,
      discountAmount,
      finalTotal: Math.max(0, safeBase - discountAmount),
    };
  }
  return {
    code: null,
    discountPercent: 0,
    discountAmount: 0,
    finalTotal: safeBase,
  };
}

export function calculateCartTotals(
  items: CartItem[],
  couponCode?: string | null
): {
  itemCount: number;
  subtotalBeforeDiscount: number;
  subtotalAfterItemDiscounts: number;
  itemDiscountTotal: number;
  couponCode: string | null;
  couponDiscount: number;
  discountTotal: number;
  finalTotal: number;
} {
  let itemCount = 0;
  let subtotalBeforeDiscount = 0;
  let itemsFinalTotal = 0;

  for (const item of items) {
    const qty = sanitizeQuantity(item.quantity);
    const unit = Math.max(0, Math.round(item.unitPrice));
    const orig =
      typeof item.originalUnitPrice === 'number' && item.originalUnitPrice > unit
        ? Math.round(item.originalUnitPrice)
        : unit;

    itemCount += qty;
    subtotalBeforeDiscount += orig * qty;
    itemsFinalTotal += unit * qty;
  }

  const coupon = calculateCouponDiscount(itemsFinalTotal, couponCode);
  const itemDiscountTotal = Math.max(0, subtotalBeforeDiscount - itemsFinalTotal);

  return {
    itemCount,
    subtotalBeforeDiscount,
    subtotalAfterItemDiscounts: itemsFinalTotal,
    itemDiscountTotal,
    couponCode: coupon.code,
    couponDiscount: coupon.discountAmount,
    discountTotal: Math.max(0, subtotalBeforeDiscount - coupon.finalTotal),
    finalTotal: coupon.finalTotal,
  };
}

export function filterRankProducts(
  products: Product[],
  filters: { duration: DurationOption; gamemode: string }
): Product[] {
  return products
    .filter((p) => p.enabled && p.category === 'Ranks')
    .filter((p) => {
      if (filters.duration === '30 Days') {
        return (
          p.durationsSupported.includes('30 Days') &&
          typeof p.price30Days === 'number' &&
          p.price30Days > 0
        );
      }
      return p.durationsSupported.includes('Lifetime');
    })
    .filter((p) => {
      if (!filters.gamemode || filters.gamemode === 'All') return true;
      return p.gamemodesSupported.includes(filters.gamemode);
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function filterCrateKeyProducts(products: Product[], gamemode?: string): Product[] {
  return products
    .filter((p) => p.enabled && p.category === 'Crate Keys')
    .filter((p) => {
      if (!gamemode || gamemode === 'All') return true;
      return p.gamemodesSupported.includes(gamemode);
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function validateMinecraftUsername(
  username: string,
  platform: MinecraftPlatform
): { valid: boolean; error?: string; normalized: string } {
  const trimmed = username.trim();
  if (!trimmed) {
    return { valid: false, error: 'Minecraft username is required.', normalized: '' };
  }

  if (platform === 'Java') {
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(trimmed)) {
      return {
        valid: false,
        error: 'Java usernames must be 3–16 characters (letters, numbers, underscores).',
        normalized: trimmed,
      };
    }
    return { valid: true, normalized: trimmed };
  }

  const bedrockRegex = /^\.?[a-zA-Z0-9_ ]{3,16}$/;
  if (!bedrockRegex.test(trimmed)) {
    return {
      valid: false,
      error: 'Bedrock gamertags must be 3–16 characters.',
      normalized: trimmed,
    };
  }
  return { valid: true, normalized: trimmed };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateUpiId(upiId: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = upiId.trim();
  if (!normalized) {
    return { valid: false, normalized: '', error: 'UPI ID is required.' };
  }
  if (!/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9]{2,32}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Enter a valid UPI ID (e.g. name@okicici or merchant@upi).',
    };
  }
  return { valid: true, normalized };
}

export function normalizeUpiReference(ref: string): string {
  return ref.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateUpiReference(ref: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeUpiReference(ref);
  if (!normalized) {
    return { valid: false, normalized: '', error: 'UPI Transaction Reference / UTR is required.' };
  }
  if (!/^[A-Z0-9_-]{8,35}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'UPI Transaction Reference / UTR must be 8–35 alphanumeric characters.',
    };
  }
  return { valid: true, normalized };
}

export function findDuplicateUpiReference(
  orders: Pick<Order, 'id' | 'upiTransactionRef' | 'paymentReference' | 'paymentStatus'>[],
  candidateRef: string,
  excludeOrderId?: string
): Pick<Order, 'id' | 'upiTransactionRef' | 'paymentReference' | 'paymentStatus'> | null {
  const normalized = normalizeUpiReference(candidateRef);
  if (!normalized) return null;
  for (const ord of orders) {
    if (excludeOrderId && ord.id === excludeOrderId) continue;
    // Allow re-submission only if previous attempt was explicitly failed/refunded
    if (ord.paymentStatus === 'failed' || ord.paymentStatus === 'refunded') continue;
    const existingUpi = ord.upiTransactionRef ? normalizeUpiReference(ord.upiTransactionRef) : '';
    const existingPayRef = ord.paymentReference ? normalizeUpiReference(ord.paymentReference) : '';
    if (existingUpi === normalized || existingPayRef === normalized) {
      return ord;
    }
  }
  return null;
}

export function canDeliverOrder(order: Pick<Order, 'paymentStatus'>): boolean {
  return order.paymentStatus === 'paid';
}

export function buildOrderDeliveryActions(
  order: Order,
  products: Product[],
  bundles: BundleOffer[]
): { commands: DeliveryCommandRecord[]; allSucceeded: boolean } {
  if (!canDeliverOrder(order)) {
    return { commands: [], allSucceeded: false };
  }

  const now = new Date().toISOString();
  const commands: DeliveryCommandRecord[] = [];
  let allSucceeded = true;
  const safePlayer = order.minecraftUsername.replace(/[^a-zA-Z0-9_.]/g, '');

  if (!safePlayer) {
    return {
      commands: [
        {
          itemLabel: 'Player Validation',
          gamemode: 'Network',
          command: 'INVALID_PLAYER_NAME',
          status: 'failed',
          executedAt: now,
        },
      ],
      allSucceeded: false,
    };
  }

  for (const item of order.items) {
    const realm = (item.gamemode || 'Lifesteal').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (item.itemType === 'bundle' && item.bundleId) {
      const bundle = bundles.find((b) => b.id === item.bundleId);
      if (!bundle || bundle.includedItems.length === 0) {
        allSucceeded = false;
        commands.push({
          itemLabel: item.name,
          gamemode: item.gamemode || 'Lifesteal',
          command: `bundle:missing:${item.bundleId}`,
          status: 'failed',
          executedAt: now,
        });
        continue;
      }

      for (const inc of bundle.includedItems) {
        const incSlug = inc.productName
          .toLowerCase()
          .replace(/\s+rank$/i, '')
          .replace(/\s+key$/i, '')
          .replace(/[^a-z0-9]+/g, '-');
        const totalQty = sanitizeQuantity(inc.quantity) * sanitizeQuantity(item.quantity);
        if (inc.category === 'Ranks') {
          const cmd =
            inc.duration === '30 Days'
              ? `lp user ${safePlayer} parent addtemp ${incSlug} 30d server=${realm}`
              : `lp user ${safePlayer} parent add ${incSlug} server=${realm}`;
          commands.push({
            itemLabel: `${totalQty}x ${inc.productName} (${inc.duration || 'Lifetime'})`,
            gamemode: item.gamemode || inc.gamemode || 'Lifesteal',
            command: cmd,
            status: 'executed',
            executedAt: now,
          });
        } else {
          commands.push({
            itemLabel: `${totalQty}x ${inc.productName}`,
            gamemode: item.gamemode || inc.gamemode || 'Lifesteal',
            command: `crate key give ${safePlayer} ${incSlug} ${totalQty} --server=${realm}`,
            status: 'executed',
            executedAt: now,
          });
        }
      }
      continue;
    }

    const product = products.find((p) => p.id === item.productId);
    const slug = (product?.slug || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
      .replace(/-key$/, '');

    if (item.categoryLabel === 'Ranks') {
      const cmd =
        item.duration === '30 Days'
          ? `lp user ${safePlayer} parent addtemp ${slug} 30d server=${realm}`
          : `lp user ${safePlayer} parent add ${slug} server=${realm}`;
      commands.push({
        itemLabel: `${item.quantity}x ${item.name} (${item.duration || 'Lifetime'})`,
        gamemode: item.gamemode || 'Lifesteal',
        command: cmd,
        status: 'executed',
        executedAt: now,
      });
    } else if (item.categoryLabel === 'Crate Keys') {
      commands.push({
        itemLabel: `${item.quantity}x ${item.name}`,
        gamemode: item.gamemode || 'Lifesteal',
        command: `crate key give ${safePlayer} ${slug} ${sanitizeQuantity(item.quantity)} --server=${realm}`,
        status: 'executed',
        executedAt: now,
      });
    } else {
      allSucceeded = false;
      commands.push({
        itemLabel: item.name,
        gamemode: item.gamemode || 'Lifesteal',
        command: `unsupported:category:${item.categoryLabel}`,
        status: 'failed',
        executedAt: now,
      });
    }
  }

  return { commands, allSucceeded };
}

export function buildCartItemId(params: {
  itemType: 'product' | 'bundle';
  targetId: string;
  duration?: DurationOption;
  gamemode?: string;
}): string {
  return [
    params.itemType,
    params.targetId,
    params.duration || 'default',
    params.gamemode || 'global',
  ].join('::');
}
