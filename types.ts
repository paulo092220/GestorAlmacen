
export interface Product {
  id: string;
  name: string;
  category: string;
  sku: string;
  quantity: number;
  unit: string;
  price: number;
  lastUpdated: string;
  imageUrl?: string;
}

export interface StockEntry {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  date: string;
  note?: string;
}

export interface ConsumptionEntry {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  type: 'Regalo' | 'Consumo Personal' | 'Merma';
  date: string;
  note?: string;
}

export interface TransactionItem {
  productId: string;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  items: TransactionItem[];
  clientId: string; 
  clientName: string;
  clientCI: string;
  clientAddress: string;
  total: number;
  paymentMethod: 'Efectivo' | 'Transferencia';
  date: string;
  note?: string;
}

export interface Transaction {
  id: string;
  type: 'Cargo' | 'Abono';
  amount: number;
  description: string;
  note?: string;
  date: string;
  resultingBalance: number;
  relatedId?: string; 
}

export interface Client {
  id: string;
  name: string;
  ci: string;
  address: string;
  contact: string;
  email: string;
  balance: number;
  history: Transaction[];
  footerNote?: string;
}

export interface Consignment {
  id: string;
  clientId: string;
  items: TransactionItem[];
  totalPrice: number;
  date: string;
  status: 'Activo' | 'Devuelto' | 'Vendido';
}

export interface InventoryStats {
  totalValue: number;
  lowStockItems: number;
  activeConsignments: number;
}

export interface AppConfig {
  autoBackupOnStart: boolean;
  backupDirectoryName: string | null;
  ticketTitle: string;
  adminPassword?: string;
  ventasPassword?: string;
}

export interface VoidRecord {
  id: string;
  type: 'Venta' | 'Consignacion';
  originalId: string;
  clientName: string;
  total: number;
  date: string;
  deletedAt: string;
  reason?: string;
  items?: TransactionItem[];
}
