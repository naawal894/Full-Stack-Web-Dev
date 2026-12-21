export interface Product {
  id: number;
  name: string;
  description: string;
  category: string;
  price: number;
  originalPrice: number | null;
  discount: string | null;
  stock: number;
  sizes: string[];
  colors: string[];
  imagePath: string | null;
  reviews: Review[];
}

export interface Review {
  id: number;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface CartItem {
  id?: number;
  productId: number;
  name: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  itemTotal: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  couponCode: string | null;
  discountPercentage: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  role: 'admin' | 'customer';
}

export interface StoreOrder {
  id: number;
  orderNumber: string;
  total: number;
  status: string;
  paymentMethod: string;
  createdAt: string;
  items?: CartItem[];
}
