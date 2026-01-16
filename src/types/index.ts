// Database Models (from Laravel backend)

export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  created_at?: string;
  updated_at?: string;
}

export interface Inventory {
  id: number;
  product_id: number;
  quantity: number;
  minimum_stock: number;
  created_at?: string;
  updated_at?: string;
  product?: Product;
}

export interface Sale {
  id: number;
  total_amount: number;
  payment_method: 'cash' | 'digital';
  created_at?: string;
  updated_at?: string;
  sale_items?: SaleItem[];
  // UI fields (not in database, for display only)
  items?: CartItem[];
  total?: number;
  tax?: number;
  discount?: number;
  grandTotal?: number;
  createdAt?: Date;
  status?: string;
  notes?: string;
}

export interface SaleItem {
  id?: number;
  sale_id?: number;
  product_id: number;
  quantity: number;
  price: number;
  created_at?: string;
  updated_at?: string;
  product?: Product;
}

// Local UI Models (for state management)

export interface CartItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface Damage {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  reason: string;
  reportedBy: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  approvedAt?: Date;
  notes?: string;
}

// Placeholder types for future implementation
export interface Order {
  id: string;
  status: 'pending' | 'ordered' | 'received' | 'cancelled';
}

export interface Supplier {
  id: string;
  name: string;
}

export type TableColumn<T> = {
  header: string;
  accessorKey: keyof T | string;
  cell?: (value: any, row: T) => React.ReactNode;
}
