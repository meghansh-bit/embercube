export type StoreCategoryName = 'Ranks' | 'Crate Keys';

export type DurationOption = '30 Days' | 'Lifetime';

export type MinecraftPlatform = 'Java' | 'Bedrock';

export type PaymentStatus = 'pending' | 'awaiting_verification' | 'paid' | 'failed' | 'refunded';

export type DeliveryStatus = 'pending' | 'queued' | 'delivered' | 'failed';

export type TicketStatus =
  | 'Open'
  | 'In Progress'
  | 'Waiting for Customer'
  | 'Resolved'
  | 'Closed';

export type TicketCategory =
  | 'Purchase Support'
  | 'Payment Verification Issue (UPI)'
  | 'Rank Not Received'
  | 'Crate Key Delivery Issue';

export interface PrefixColorPalette {
  bg: string;
  border: string;
  text: string;
  accent: string;
}

export interface CrateRewardPreview {
  item: string;
  rarity: string;
  chance: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: StoreCategoryName;
  shortDescription: string;
  artworkUrl: string;
  artworkTheme: string;
  prefixTextureUrl?: string;
  prefixTagText?: string;
  prefixColors?: PrefixColorPalette;
  price30Days?: number;
  originalPrice30Days?: number;
  priceLifetime: number;
  originalPriceLifetime?: number;
  durationsSupported: DurationOption[];
  gamemodesSupported: string[];
  perks: string[];
  crateRewards?: CrateRewardPreview[];
  enabled: boolean;
  featured: boolean;
  isDemoData: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface CategoryInfo {
  id: string;
  name: StoreCategoryName;
  slug: 'ranks' | 'crate-keys';
  description: string;
  artworkUrl: string;
}

export interface BundleIncludedItem {
  productId: string;
  productName: string;
  category: StoreCategoryName;
  quantity: number;
  duration?: DurationOption;
  gamemode?: string;
}

export interface BundleOffer {
  id: string;
  name: string;
  tagline: string;
  description: string;
  artworkUrl: string;
  includedItems: BundleIncludedItem[];
  originalPrice: number;
  bundlePrice: number;
  enabled: boolean;
  featured: boolean;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  itemType: 'product' | 'bundle';
  productId?: string;
  bundleId?: string;
  name: string;
  categoryLabel: string;
  artworkUrl: string;
  prefixTextureUrl?: string;
  prefixTagText?: string;
  prefixColors?: PrefixColorPalette;
  duration?: DurationOption;
  gamemode?: string;
  unitPrice: number;
  originalUnitPrice?: number;
  quantity: number;
}

export interface OrderItemSnapshot {
  itemType: 'product' | 'bundle';
  productId?: string;
  bundleId?: string;
  name: string;
  categoryLabel: string;
  duration?: DurationOption;
  gamemode?: string;
  unitPrice: number;
  originalUnitPrice?: number;
  quantity: number;
  lineTotal: number;
  prefixTextureUrl?: string;
  prefixTagText?: string;
}

export interface DeliveryCommandRecord {
  itemLabel: string;
  gamemode: string;
  command: string;
  status: 'executed' | 'failed';
  executedAt: string;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  userId?: string;
  minecraftUsername: string;
  platform: MinecraftPlatform;
  email: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discountTotal: number;
  couponCode?: string;
  couponDiscount?: number;
  totalAmount: number;
  currency: 'INR';
  paymentProvider: string;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  upiTransactionRef?: string;
  paymentScreenshotUrl?: string;
  paymentVerifiedAt?: string;
  verifiedByAdmin?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  deliveryStatus: DeliveryStatus;
  deliveryNote?: string;
  deliveryLog?: DeliveryCommandRecord[];
  customerNotifiedAt?: string;
  supportTicketId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpiAuditLog {
  id: string;
  orderId?: string;
  action:
    | 'submitted'
    | 'duplicate_blocked'
    | 'approved'
    | 'rejected'
    | 'delivery_triggered'
    | 'delivery_failed'
    | 'delivery_retried'
    | 'upi_settings_updated';
  actorEmail: string;
  actorRole: 'customer' | 'admin' | 'system';
  upiTransactionRef?: string;
  amount?: number;
  note: string;
  createdAt: string;
}

export interface CustomerNotification {
  id: string;
  userId?: string;
  customerEmail: string;
  orderId?: string;
  type: 'payment_verified' | 'payment_rejected' | 'delivery_completed' | 'delivery_failed';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Invoice {
  invoiceNumber: string;
  orderId: string;
  customerEmail: string;
  minecraftUsername: string;
  platform: MinecraftPlatform;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  couponDiscount?: number;
  totalPaid: number;
  currency: 'INR';
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  verifiedByAdmin?: string;
  issuedAt: string;
}

export interface CouponRedemptionRecord {
  id: string;
  code: string;
  orderId: string;
  userId?: string;
  email: string;
  minecraftUsername: string;
  discountAmount: number;
  redeemedAt: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderRole: 'customer' | 'admin';
  senderName: string;
  body: string;
  attachmentUrl?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  customerEmail: string;
  minecraftUsername: string;
  category: TicketCategory;
  subject: string;
  status: TicketStatus;
  assignedStaff?: string;
  unreadByAdmin: boolean;
  unreadByCustomer: boolean;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export interface LoginEventRecord {
  id: number;
  uid: string;
  email: string;
  minecraftUsername: string;
  authProvider: string;
  loggedInAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  minecraftUsername: string;
  platform: MinecraftPlatform;
  role: 'customer' | 'admin';
  authProvider?: string;
  lastLoginAt?: string;
  createdAt: string;
}

export interface SiteSettings {
  serverName: string;
  serverIp: string;
  heroHeading: string;
  heroSubheading: string;
  promoBannerText: string;
  promoBannerEnabled: boolean;
  discordUrl: string;
  youtubeUrl: string;
  twitterUrl: string;
  availableGamemodes: string[];
  featuredProductIds: string[];
  paymentProviderName: string;
  paymentProviderConfigured: boolean;
  supportedPaymentMethods: string[];
  upiEnabled: boolean;
  upiId: string;
  upiAccountName: string;
  upiQrUrl: string;
  upiInstructions: string;
}

export interface PublicStoreBootstrap {
  settings: SiteSettings;
  categories: CategoryInfo[];
  products: Product[];
  bundles: BundleOffer[];
}
