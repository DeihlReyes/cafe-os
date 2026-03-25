// Shared test fixtures

export const mockAddOns = [
  { id: 1, name: 'Extra Shot', price: 30 },
  { id: 2, name: 'Oat Milk', price: 40 },
  { id: 3, name: 'Vanilla Syrup', price: 20 },
];

export const mockMenuItems = [
  { id: 1, name: 'Americano', price: 110, is_available: true, add_ons: mockAddOns },
  { id: 2, name: 'Cappuccino', price: 130, is_available: true, add_ons: [] },
  { id: 3, name: 'Cold Brew', price: 145, is_available: false, add_ons: mockAddOns },
];

export const mockCategories = [
  { id: 1, name: 'Coffee', menu_items: mockMenuItems },
  { id: 2, name: 'Pastries', menu_items: [{ id: 4, name: 'Croissant', price: 75, is_available: true, add_ons: [] }] },
];

export const mockTables = [
  { id: 1, documentId: 'tbl-doc-1', table_number: 1, label: 'Table 1', status: 'available' as const, capacity: 4, orders: [] },
  { id: 2, documentId: 'tbl-doc-2', table_number: 2, label: 'Table 2', status: 'occupied' as const, capacity: 2, orders: [{ documentId: 'ord-doc-active', status: 'pending' }] },
  { id: 3, documentId: 'tbl-doc-3', table_number: 3, label: 'Table 3', status: 'billed' as const, capacity: 6, orders: [] },
];

export const mockOrderItems = [
  {
    id: 10,
    documentId: 'oi-doc-1',
    quantity: 2,
    item_status: 'pending' as const,
    menu_item: { id: 1, name: 'Americano' },
    add_ons: [{ id: 1, name: 'Extra Shot' }],
  },
  {
    id: 11,
    documentId: 'oi-doc-2',
    quantity: 1,
    item_status: 'preparing' as const,
    menu_item: { id: 2, name: 'Cappuccino' },
    add_ons: [],
  },
];

export const mockOrder = {
  id: 100,
  documentId: 'ord-doc-1',
  order_number: 'ORD-20260324-123456',
  status: 'pending',
  notes: 'Less ice please',
  createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 min ago
  table: { table_number: 1, label: 'Table 1' },
  order_items: mockOrderItems,
};

export const mockReceipt = {
  subtotal: 350,
  discount_applied: 0,
  tax: 37.5,
  total: 350,
  payment_method: 'cash' as const,
  issued_at: new Date().toISOString(),
};

export const mockOrderWithReceipt = {
  id: 101,
  order_number: 'ORD-20260324-654321',
  notes: null,
  createdAt: new Date().toISOString(),
  table: { label: 'Table 2' },
  cashier: { username: 'john_cashier' },
  order_items: [
    {
      id: 20,
      quantity: 1,
      menu_item: { name: 'Café Latte', price: 140 },
      add_ons: [],
    },
  ],
};

export const mockCartItems = [
  {
    lineId: 'line-1',
    menuItemId: 1,
    name: 'Americano',
    price: 110,
    quantity: 2,
    addOns: [{ id: 1, name: 'Extra Shot', price: 30 }],
  },
  {
    lineId: 'line-2',
    menuItemId: 2,
    name: 'Cappuccino',
    price: 130,
    quantity: 1,
    addOns: [],
  },
];

export const mockDiscounts = [
  { id: 1, name: 'Senior Citizen (20%)', type: 'percentage' as const, value: 20, is_active: true, applies_to: 'senior' },
  { id: 2, name: '₱50 Off Voucher', type: 'fixed' as const, value: 50, is_active: true, applies_to: null },
];
