// Core types for Lanchonete HM

export interface Category {
  id: string;
  name: string;
  slug: string;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  category_id: string | null;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface Ingredient {
  id: string;
  name: string;
  is_additional: boolean;
  price: number;
  is_available: boolean;
  created_at: string;
}

export interface ProductIngredient {
  id: string;
  product_id: string;
  ingredient_id: string;
  ingredient?: Ingredient;
}

export interface Customization {
  removed: string[];
  added: { id: string; name: string; price: number }[];
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  customizations: Customization;
  unitPrice: number;
}

export type OrderType = 'delivery' | 'dine_in';
export type PaymentMethod = 'cash' | 'card' | 'pix';
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'delivered' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  customer_name: string;
  phone: string | null;
  address: string | null;
  order_type: OrderType;
  table_number: number | null;
  payment_method: PaymentMethod;
  status: OrderStatus;
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  customizations: Customization;
  removed_ingredients: { id: string; name: string }[] | null;
  added_ingredients: { id: string; name: string; price: number }[] | null;
  created_at: string;
  product?: Product;
}

export type OrderWithItems = Order & {
  order_items: (OrderItem & { product?: Product })[];
};

// Category placeholders for fallback images
export const CATEGORY_PLACEHOLDERS: Record<string, string> = {
  hamburger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop',
  pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop',
  hotdog: 'https://images.unsplash.com/photo-1612392062631-94a1620f09f7?w=400&h=300&fit=crop',
  bebida: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop',
  sobremesa: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=300&fit=crop',
  lanche: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=400&h=300&fit=crop',
  porcao: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=400&h=300&fit=crop',
  default: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop',
};

export function getProductImage(product: Product): string {
  if (product.image_url) return product.image_url;
  const category = product.category.toLowerCase();
  return CATEGORY_PLACEHOLDERS[category] || CATEGORY_PLACEHOLDERS.default;
}

// Payment method labels
export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Dinheiro',
  card: 'Cartão',
  pix: 'PIX',
};

// Order type labels
export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  delivery: 'Entrega',
  dine_in: 'Comer no Local',
};

// PIX key for payments (fictitious)
export const PIX_KEY = 'lanchonete.hm@pix.com.br';
