import { db } from '../lib/db';

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

const customers = [
  { id: 'cust_001', email: 'alice@example.com', name: 'Alice Johnson', phone: '+1-555-0101' },
  { id: 'cust_002', email: 'bob@example.com',   name: 'Bob Martinez',  phone: '+1-555-0102' },
  { id: 'cust_003', email: 'carol@example.com', name: 'Carol Singh',   phone: '+1-555-0103' },
  { id: 'cust_004', email: 'dan@example.com',   name: 'Dan Lee',       phone: '+1-555-0104' },
  { id: 'cust_005', email: 'eve@example.com',   name: 'Eve Patel',     phone: '+1-555-0105' },
];

const orders = [
  {
    id: 'ord_001', order_number: 'ORD-1001', customer_id: 'cust_001',
    status: 'shipped', total_amount: 89.99,
    items: JSON.stringify([{ name: 'Wireless Headphones', qty: 1, price: 89.99 }]),
    carrier: 'FedEx', tracking_number: 'FX-7821934',
    estimated_delivery: daysFromNow(2),
  },
  {
    id: 'ord_002', order_number: 'ORD-1002', customer_id: 'cust_001',
    status: 'delivered', total_amount: 45.50,
    items: JSON.stringify([{ name: 'Phone Case', qty: 2, price: 22.75 }]),
    carrier: 'FedEx', tracking_number: 'FX-7821935',
    estimated_delivery: 'Delivered',
  },
  {
    id: 'ord_003', order_number: 'ORD-1003', customer_id: 'cust_002',
    status: 'processing', total_amount: 199.00,
    items: JSON.stringify([{ name: 'Smart Watch', qty: 1, price: 199.00 }]),
    carrier: null, tracking_number: null,
    estimated_delivery: daysFromNow(4),
  },
  {
    id: 'ord_004', order_number: 'ORD-1004', customer_id: 'cust_002',
    status: 'out_for_delivery', total_amount: 32.00,
    items: JSON.stringify([{ name: 'USB-C Cable', qty: 4, price: 8.00 }]),
    carrier: 'FedEx', tracking_number: 'FX-7821936',
    estimated_delivery: daysFromNow(0),
  },
  {
    id: 'ord_005', order_number: 'ORD-1005', customer_id: 'cust_003',
    status: 'cancelled', total_amount: 120.00,
    items: JSON.stringify([{ name: 'Mechanical Keyboard', qty: 1, price: 120.00 }]),
    carrier: null, tracking_number: null,
    estimated_delivery: null,
  },
  {
    id: 'ord_006', order_number: 'ORD-1006', customer_id: 'cust_003',
    status: 'confirmed', total_amount: 67.25,
    items: JSON.stringify([{ name: 'Desk Lamp', qty: 1, price: 67.25 }]),
    carrier: null, tracking_number: null,
    estimated_delivery: daysFromNow(5),
  },
  {
    id: 'ord_007', order_number: 'ORD-1007', customer_id: 'cust_004',
    status: 'shipped', total_amount: 250.00,
    items: JSON.stringify([
      { name: 'Mechanical Keyboard', qty: 1, price: 120.00 },
      { name: 'Mouse Pad', qty: 2, price: 65.00 },
    ]),
    carrier: 'DHL', tracking_number: 'DH-4491023',
    estimated_delivery: daysFromNow(3),
  },
  {
    id: 'ord_008', order_number: 'ORD-1008', customer_id: 'cust_005',
    status: 'refunded', total_amount: 55.00,
    items: JSON.stringify([{ name: 'Laptop Stand', qty: 1, price: 55.00 }]),
    carrier: 'FedEx', tracking_number: 'FX-7821937',
    estimated_delivery: 'Delivered',
  },
];

const insertCustomer = db.prepare(`
  INSERT OR IGNORE INTO customers (id, email, name, phone)
  VALUES (@id, @email, @name, @phone)
`);

const insertOrder = db.prepare(`
  INSERT OR IGNORE INTO orders
    (id, order_number, customer_id, status, total_amount, items,
     carrier, tracking_number, estimated_delivery)
  VALUES
    (@id, @order_number, @customer_id, @status, @total_amount, @items,
     @carrier, @tracking_number, @estimated_delivery)
`);

const seedAll = db.transaction(() => {
  for (const c of customers) insertCustomer.run(c);
  for (const o of orders)    insertOrder.run(o);
});

seedAll();

const custCount = (db.prepare('SELECT COUNT(*) AS n FROM customers').get() as any).n;
const ordCount  = (db.prepare('SELECT COUNT(*) AS n FROM orders').get() as any).n;
console.log(`Seed complete — ${custCount} customers, ${ordCount} orders in DB.`);
