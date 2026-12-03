export type Role = "manager" | "sales" | "driver" | "warehouse";

export interface Session {
  role: Role;
  userId: string;
}

export interface Salesperson {
  id: string;
  name: string;
  phone: string;
  region: string;
  target: number;
  color: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  plate: string;
  capacity: number;
  color: string;
}

export type CustomerType =
  | "سوپرمارکت"
  | "هایپر"
  | "رستوران"
  | "کافه"
  | "بقالی"
  | "فروشگاه زنجیره‌ای";

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  expiry: string | null;
  batch: string;
  supplier: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  ownerId: string;
  contact: string;
  phone: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  creditLimit: number;
  type: CustomerType;
  notes: string;
  createdAt: string;
}

export type CustomerInput = Omit<Customer, "id" | "code" | "createdAt">;

export type OrderStatus =
  | "draft"
  | "confirmed"
  | "loaded"
  | "delivering"
  | "delivered"
  | "canceled";

export interface OrderItem {
  productId: string;
  qty: number;
  price: number;
}

export type PaymentMethod = "نقدی" | "کارت به کارت" | "چک" | "واریز بانکی";

export interface Order {
  id: string;
  code: string;
  customerId: string;
  salesId: string;
  driverId: string | null;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: string;
  deliveryDate: string;
  deliveredAt: string | null;
  method: PaymentMethod;
  note: string;
}

export interface Payment {
  id: string;
  customerId: string;
  salesId: string;
  amount: number;
  method: PaymentMethod;
  createdAt: string;
  note: string;
  orderId: string | null;
}

export type ActivityKind = "order" | "delivery" | "payment" | "customer" | "stock";

export interface Activity {
  id: string;
  at: string;
  kind: ActivityKind;
  text: string;
  actor: string;
}

export interface AppState {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  payments: Payment[];
  salespeople: Salesperson[];
  drivers: Driver[];
  activities: Activity[];
  session: Session | null;
}

export interface NewOrderInput {
  customerId: string;
  salesId: string;
  items: OrderItem[];
  deliveryDate: string;
  method: PaymentMethod;
  note: string;
  reserve: boolean;
  driverId?: string | null;
}

export interface NewPaymentInput {
  customerId: string;
  salesId: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  orderId?: string | null;
}
