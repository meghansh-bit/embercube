import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderDeliveryActions,
  calculateBundleMetrics,
  calculateCartTotals,
  calculateCouponDiscount,
  canDeliverOrder,
  filterCrateKeyProducts,
  filterRankProducts,
  findDuplicateUpiReference,
  formatINR,
  getProductUnitPrice,
  sanitizeQuantity,
  validateMinecraftUsername,
  validateProductCategory,
  validateUpiId,
  validateUpiReference,
} from './storeLogic';
import type { BundleOffer, CartItem, Order, Product } from '../types/store';

const sampleRanks: Product[] = [
  {
    id: 'rank-knight',
    slug: 'knight',
    name: 'Knight',
    category: 'Ranks',
    shortDescription: 'Noble combat rank.',
    artworkUrl: '/img/knight.jpg',
    artworkTheme: 'knight',
    prefixTagText: 'KNIGHT',
    price30Days: 199,
    originalPrice30Days: 299,
    priceLifetime: 499,
    originalPriceLifetime: 699,
    durationsSupported: ['30 Days', 'Lifetime'],
    gamemodesSupported: ['Lifesteal', 'Survival'],
    perks: ['/kit knight'],
    enabled: true,
    featured: true,
    isDemoData: true,
    sortOrder: 2,
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'rank-emperor',
    slug: 'emperor',
    name: 'Emperor',
    category: 'Ranks',
    shortDescription: 'Imperial tier.',
    artworkUrl: '/img/emperor.jpg',
    artworkTheme: 'emperor',
    prefixTagText: 'EMPEROR',
    priceLifetime: 1499,
    originalPriceLifetime: 1999,
    durationsSupported: ['Lifetime'],
    gamemodesSupported: ['Lifesteal', 'Skyblock'],
    perks: ['/fly', '/enderchest'],
    enabled: true,
    featured: true,
    isDemoData: true,
    sortOrder: 4,
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'crate-mythic',
    slug: 'mythic-key',
    name: 'Mythic Key',
    category: 'Crate Keys',
    shortDescription: 'Top crate key.',
    artworkUrl: '/img/mythic.jpg',
    artworkTheme: 'mythic',
    priceLifetime: 249,
    originalPriceLifetime: 349,
    durationsSupported: ['Lifetime'],
    gamemodesSupported: ['Lifesteal', 'Survival', 'Skyblock'],
    perks: ['Ember Blade'],
    enabled: true,
    featured: true,
    isDemoData: true,
    sortOrder: 5,
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

test('validateProductCategory strictly allows only Ranks and Crate Keys', () => {
  assert.equal(validateProductCategory('Ranks'), true);
  assert.equal(validateProductCategory('Crate Keys'), true);
  assert.equal(validateProductCategory('MineGems'), false);
  assert.equal(validateProductCategory('Pets'), false);
  assert.equal(validateProductCategory('Bundles'), false);
});

test('getProductUnitPrice calculates 30 Days and Lifetime discounts accurately', () => {
  const knight = sampleRanks[0];
  const thirty = getProductUnitPrice(knight, '30 Days');
  assert.equal(thirty.price, 199);
  assert.equal(thirty.originalPrice, 299);
  assert.equal(thirty.discountPercent, 33);

  const lifetime = getProductUnitPrice(knight, 'Lifetime');
  assert.equal(lifetime.price, 499);
  assert.equal(lifetime.originalPrice, 699);
  assert.equal(lifetime.discountPercent, 29);
});

test('filterRankProducts filters by duration and gamemode without crate keys', () => {
  const thirtyDayLifesteal = filterRankProducts(sampleRanks, {
    duration: '30 Days',
    gamemode: 'Lifesteal',
  });
  assert.equal(thirtyDayLifesteal.length, 1);
  assert.equal(thirtyDayLifesteal[0].id, 'rank-knight');

  const lifetimeSkyblock = filterRankProducts(sampleRanks, {
    duration: 'Lifetime',
    gamemode: 'Skyblock',
  });
  assert.equal(lifetimeSkyblock.length, 1);
  assert.equal(lifetimeSkyblock[0].id, 'rank-emperor');

  const crates = filterCrateKeyProducts(sampleRanks, 'Skyblock');
  assert.equal(crates.length, 1);
  assert.equal(crates[0].id, 'crate-mythic');
});

test('calculateBundleMetrics computes savings and discount percentage', () => {
  const bundle: BundleOffer = {
    id: 'ember-bundle',
    name: 'THE EMBER BUNDLE',
    tagline: 'Unlock more. Save more.',
    description: 'Combined offer',
    artworkUrl: '/img/bundle.jpg',
    includedItems: [],
    originalPrice: 2499,
    bundlePrice: 1699,
    enabled: true,
    featured: true,
    updatedAt: '2026-01-01T00:00:00Z',
  };
  const metrics = calculateBundleMetrics(bundle);
  assert.equal(metrics.savingsAmount, 800);
  assert.equal(metrics.discountPercent, 32);
});

test('calculateCartTotals computes subtotal, discount, and final INR total', () => {
  const items: CartItem[] = [
    {
      id: 'item-1',
      itemType: 'product',
      productId: 'rank-knight',
      name: 'Knight',
      categoryLabel: 'Ranks',
      artworkUrl: '/img/knight.jpg',
      duration: 'Lifetime',
      gamemode: 'Lifesteal',
      unitPrice: 499,
      originalUnitPrice: 699,
      quantity: 1,
    },
    {
      id: 'item-2',
      itemType: 'product',
      productId: 'crate-mythic',
      name: 'Mythic Key',
      categoryLabel: 'Crate Keys',
      artworkUrl: '/img/mythic.jpg',
      gamemode: 'Lifesteal',
      unitPrice: 249,
      originalUnitPrice: 349,
      quantity: 2,
    },
  ];

  const totals = calculateCartTotals(items);
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.subtotalBeforeDiscount, 699 + 349 * 2);
  assert.equal(totals.finalTotal, 499 + 249 * 2);
  assert.equal(totals.discountTotal, 200 + 200);

  const withCoupon = calculateCartTotals(items, ' ember20 ');
  assert.equal(withCoupon.couponCode, 'EMBER20');
  assert.equal(withCoupon.couponDiscount, Math.round((499 + 249 * 2) * 0.2));
  assert.equal(withCoupon.finalTotal, 499 + 249 * 2 - withCoupon.couponDiscount);

  const badCoupon = calculateCouponDiscount(1000, 'INVALID10');
  assert.equal(badCoupon.code, null);
  assert.equal(badCoupon.discountAmount, 0);
  assert.equal(badCoupon.finalTotal, 1000);
});

test('sanitizeQuantity bounds invalid quantities cleanly', () => {
  assert.equal(sanitizeQuantity(0), 1);
  assert.equal(sanitizeQuantity(-5), 1);
  assert.equal(sanitizeQuantity(NaN), 1);
  assert.equal(sanitizeQuantity(999), 50);
  assert.equal(sanitizeQuantity(3.9), 3);
});

test('validateMinecraftUsername enforces Java and Bedrock constraints', () => {
  assert.equal(validateMinecraftUsername('Steve_99', 'Java').valid, true);
  assert.equal(validateMinecraftUsername('ab', 'Java').valid, false);
  assert.equal(validateMinecraftUsername('bad name!', 'Java').valid, false);
  assert.equal(validateMinecraftUsername('.BedrockPlayer', 'Bedrock').valid, true);
});

test('canDeliverOrder prevents delivering unpaid or unverified orders', () => {
  assert.equal(canDeliverOrder({ paymentStatus: 'pending' }), false);
  assert.equal(canDeliverOrder({ paymentStatus: 'awaiting_verification' }), false);
  assert.equal(canDeliverOrder({ paymentStatus: 'failed' }), false);
  assert.equal(canDeliverOrder({ paymentStatus: 'paid' }), true);
});

test('formatINR formats Indian Rupee totals without decimals', () => {
  assert.equal(formatINR(1499), '₹1,499');
});

test('validateUpiId and validateUpiReference enforce valid formats', () => {
  assert.equal(validateUpiId('poojaggarwal15683-1@okicici').valid, true);
  assert.equal(validateUpiId('invalid-upi').valid, false);
  assert.equal(validateUpiReference('434012894512').valid, true);
  assert.equal(validateUpiReference('short').valid, false);
});

test('findDuplicateUpiReference blocks duplicates on active/paid orders while allowing reuse of failed orders', () => {
  const existingOrders = [
    { id: 'EC-2026-111111', upiTransactionRef: '434012894512', paymentStatus: 'awaiting_verification' as const },
    { id: 'EC-2026-222222', upiTransactionRef: '999988887777', paymentStatus: 'failed' as const },
  ];
  assert.equal(findDuplicateUpiReference(existingOrders, ' 434012894512 ')?.id, 'EC-2026-111111');
  assert.equal(findDuplicateUpiReference(existingOrders, '999988887777'), null);
});

test('buildOrderDeliveryActions refuses unverified orders and generates rank/crate commands once paid', () => {
  const baseOrder: Order = {
    id: 'EC-2026-TEST01',
    invoiceNumber: 'INV-EC-2026-TEST01',
    minecraftUsername: 'Steve_99',
    platform: 'Java',
    email: 'steve@example.com',
    items: [
      {
        itemType: 'product',
        productId: 'rank-knight',
        name: 'Knight',
        categoryLabel: 'Ranks',
        duration: '30 Days',
        gamemode: 'Lifesteal',
        unitPrice: 199,
        quantity: 1,
        lineTotal: 199,
      },
      {
        itemType: 'product',
        productId: 'crate-mythic',
        name: 'Mythic Key',
        categoryLabel: 'Crate Keys',
        gamemode: 'Survival',
        unitPrice: 249,
        quantity: 2,
        lineTotal: 498,
      },
    ],
    subtotal: 697,
    discountTotal: 0,
    totalAmount: 697,
    currency: 'INR',
    paymentProvider: 'Manual UPI',
    paymentMethodLabel: 'Manual UPI QR',
    paymentStatus: 'awaiting_verification',
    deliveryStatus: 'pending',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  assert.equal(buildOrderDeliveryActions(baseOrder, sampleRanks, []).commands.length, 0);

  const paidOrder: Order = { ...baseOrder, paymentStatus: 'paid' };
  const result = buildOrderDeliveryActions(paidOrder, sampleRanks, []);
  assert.equal(result.allSucceeded, true);
  assert.equal(result.commands.length, 2);
  assert.match(result.commands[0].command, /lp user Steve_99 parent addtemp knight 30d server=lifesteal/);
  assert.match(result.commands[1].command, /crate key give Steve_99 mythic 2 --server=survival/);
});
