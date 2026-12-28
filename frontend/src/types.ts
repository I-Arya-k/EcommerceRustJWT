export interface Product {
  id: number | string;
  name: string;
  description: string;
  longDescription?: string;
  price: number;
  originalPrice?: number;
  stock?: number;
  sku?: string;
  isActive?: boolean;
  category: string;
  image: string;
  fallbackImage?: string;
  badge?: string;
  rating?: number;
  reviewCount?: number;
  colorway?: string;
  specs?: string[];
}

export interface CartItem extends Product {
  quantity: number;
}

export type OrderStatus =
  | "pending"
  | "accepted"
  | "packaging"
  | "shipped"
  | "rejected";

export interface DeliveryLocation {
  label: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

export interface PurchaseOrder {
  id: string;
  cartName: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  createdAt: string;
  status?: OrderStatus;
  rejectionReason?: string;
  shipDate?: string;
  shippedAt?: string;
  updatedAt?: string;
  deliveryLocation?: DeliveryLocation;
  userEmail: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
}

export type HeroSecondaryAction = "product" | "cart" | "all";

export interface HeroSlide {
  id: string;
  discountBadge: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  image: string;
  imageAlt: string;
  primaryLabel: string;
  categoryFilter: string;
  secondaryLabel: string;
  secondaryAction: HeroSecondaryAction;
  featuredProductId?: number | string;
  featuredProductName?: string;
}

export type SortOption = "featured" | "price-asc" | "price-desc" | "rating";
