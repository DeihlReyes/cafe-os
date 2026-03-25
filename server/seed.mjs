/**
 * CaféOS seed script
 * Run: node seed.mjs
 * Requires Strapi to be running at http://localhost:1337
 * Uses the ADMIN credentials below — change if needed.
 */

const BASE = process.env.STRAPI_URL ?? 'http://localhost:1337';
const ADMIN_EMAIL = process.env.STRAPI_EMAIL ?? process.env.ADMIN_EMAIL ?? 'reyes.deihlarron@gmail.com';
const ADMIN_PASSWORD = process.env.STRAPI_PASSWORD ?? process.env.ADMIN_PASSWORD ?? 'Deihldaluz13';

// ─── helpers ────────────────────────────────────────────────────────────────

let jwt = '';

async function login() {
  const res = await fetch(`${BASE}/api/auth/local`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!res.ok) {
    // Try to login via admin API (Strapi admin user is different from Users & Permissions)
    throw new Error(
      `Login failed (${res.status}). Make sure a Users & Permissions user exists with email=${ADMIN_EMAIL} and password=${ADMIN_PASSWORD} and role=Owner, or update the credentials at the top of seed.mjs`
    );
  }
  const data = await res.json();
  jwt = data.jwt;
  console.log(`✓ Logged in as ${ADMIN_EMAIL}`);
}

const headers = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${jwt}`,
});

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ data: body }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`POST ${path} failed (${res.status}): ${JSON.stringify(json?.error)}`);
  }
  return json.data;
}

async function put(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify({ data: body }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`PUT ${path} failed (${res.status}): ${JSON.stringify(json?.error)}`);
  }
  return json.data;
}

async function getAll(path) {
  const res = await fetch(`${BASE}${path}`, { headers: headers() });
  const json = await res.json();
  if (!res.ok) throw new Error(`GET ${path} failed (${res.status})`);
  return json.data ?? [];
}

async function clearAll(path, label) {
  const existing = await getAll(`${path}?pagination[limit]=200`);
  for (const item of existing) {
    const id = item.documentId ?? item.id;
    await fetch(`${BASE}${path}/${id}`, { method: 'DELETE', headers: headers() });
  }
  if (existing.length) console.log(`  cleared ${existing.length} existing ${label}`);
}

// ─── seed data ──────────────────────────────────────────────────────────────

const CATEGORIES = [
  { name: 'Coffee', sort_order: 1 },
  { name: 'Non-Coffee', sort_order: 2 },
  { name: 'Pastries', sort_order: 3 },
  { name: 'Rice Meals', sort_order: 4 },
  { name: 'Drinks', sort_order: 5 },
];

// add_ons assigned by category name
const MENU_ITEMS = [
  // Coffee
  { category: 'Coffee', name: 'Brewed Coffee', price: 80, description: 'Classic drip brewed coffee', is_available: true },
  { category: 'Coffee', name: 'Americano', price: 110, description: 'Espresso with hot water', is_available: true },
  { category: 'Coffee', name: 'Cappuccino', price: 130, description: 'Espresso with steamed milk foam', is_available: true },
  { category: 'Coffee', name: 'Café Latte', price: 140, description: 'Espresso with lots of steamed milk', is_available: true },
  { category: 'Coffee', name: 'Caramel Macchiato', price: 155, description: 'Vanilla, steamed milk, espresso, caramel drizzle', is_available: true },
  { category: 'Coffee', name: 'Spanish Latte', price: 150, description: 'Espresso with condensed milk', is_available: true },
  { category: 'Coffee', name: 'Cold Brew', price: 145, description: '16-hour cold-steeped coffee', is_available: true },
  // Non-Coffee
  { category: 'Non-Coffee', name: 'Matcha Latte', price: 145, description: 'Japanese matcha with steamed milk', is_available: true },
  { category: 'Non-Coffee', name: 'Chocolate Latte', price: 140, description: 'Rich dark chocolate with steamed milk', is_available: true },
  { category: 'Non-Coffee', name: 'Taro Milk Tea', price: 135, description: 'Creamy taro with milk tea base', is_available: true },
  { category: 'Non-Coffee', name: 'Strawberry Milkshake', price: 155, description: 'Fresh strawberry blended shake', is_available: true },
  // Pastries
  { category: 'Pastries', name: 'Croissant', price: 75, description: 'Buttery flaky croissant', is_available: true },
  { category: 'Pastries', name: 'Blueberry Muffin', price: 85, description: 'Moist blueberry muffin', is_available: true },
  { category: 'Pastries', name: 'Banana Bread', price: 90, description: 'Homemade banana bread slice', is_available: true },
  { category: 'Pastries', name: 'Ensaymada', price: 70, description: 'Filipino soft brioche with cheese', is_available: true },
  // Rice Meals
  { category: 'Rice Meals', name: 'Tapsilog', price: 195, description: 'Beef tapa, sinangag, itlog', is_available: true },
  { category: 'Rice Meals', name: 'Longsilog', price: 185, description: 'Longganisa, sinangag, itlog', is_available: true },
  { category: 'Rice Meals', name: 'Chicksilog', price: 190, description: 'Chicken, sinangag, itlog', is_available: true },
  // Drinks
  { category: 'Drinks', name: 'Bottled Water', price: 40, description: '500ml mineral water', is_available: true },
  { category: 'Drinks', name: 'Canned Soda', price: 55, description: 'Coke, Sprite, or Royal', is_available: true },
  { category: 'Drinks', name: 'Fresh Lemonade', price: 95, description: 'Freshly squeezed lemonade', is_available: true },
];

const ADD_ONS = [
  { name: 'Extra Shot', price: 30 },
  { name: 'Oat Milk', price: 40 },
  { name: 'Almond Milk', price: 40 },
  { name: 'Vanilla Syrup', price: 20 },
  { name: 'Caramel Syrup', price: 20 },
  { name: 'Less Sugar', price: 0 },
  { name: 'No Ice', price: 0 },
  { name: 'Extra Rice', price: 30 },
  { name: 'Extra Egg', price: 25 },
];

const TABLES = [
  { table_number: 1, label: 'Table 1', capacity: 2, status: 'available' },
  { table_number: 2, label: 'Table 2', capacity: 2, status: 'available' },
  { table_number: 3, label: 'Table 3', capacity: 4, status: 'available' },
  { table_number: 4, label: 'Table 4', capacity: 4, status: 'available' },
  { table_number: 5, label: 'Table 5', capacity: 6, status: 'available' },
  { table_number: 6, label: 'Table 6', capacity: 6, status: 'available' },
  { table_number: 7, label: 'Table 7', capacity: 4, status: 'available' },
  { table_number: 8, label: 'Table 8', capacity: 8, status: 'available' },
  { table_number: 0, label: 'Takeout', capacity: 0, status: 'available' },
];

const DISCOUNTS = [
  { name: 'Senior Citizen (20%)', type: 'percentage', value: 20, is_active: true, applies_to: 'senior' },
  { name: 'PWD (20%)', type: 'percentage', value: 20, is_active: true, applies_to: 'pwd' },
  { name: 'Student Promo (10%)', type: 'percentage', value: 10, is_active: true, applies_to: 'student' },
  { name: 'Staff Meal', type: 'percentage', value: 50, is_active: true, applies_to: 'staff' },
  { name: '₱50 Off Voucher', type: 'fixed', value: 50, is_active: true, applies_to: null },
];

const STORE_SETTING = {
  store_name: 'Brewed Awakenings Café',
  address: '123 Café Street, Makati City, Metro Manila',
  tin: '123-456-789-000',
  receipt_footer: 'Thank you for visiting Brewed Awakenings! Follow us @brewedawakenings',
};

// ─── receipts for dashboard data ────────────────────────────────────────────

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

// ─── main ────────────────────────────────────────────────────────────────────

async function seed() {
  console.log('\n🌱 CaféOS Seed Script\n');

  await login();

  // ── Store setting ──────────────────────────────────────────────────────────
  console.log('\n📋 Store setting…');
  try {
    await put('/api/store-setting', STORE_SETTING);
    console.log('  ✓ store setting updated');
  } catch (e) {
    console.warn('  ⚠ store setting skipped:', e.message);
  }

  // ── Discounts ──────────────────────────────────────────────────────────────
  console.log('\n🏷  Discounts…');
  await clearAll('/api/discounts', 'discounts');
  for (const d of DISCOUNTS) {
    await post('/api/discounts', d);
    console.log(`  ✓ ${d.name}`);
  }

  // ── Tables ────────────────────────────────────────────────────────────────
  console.log('\n🪑 Tables…');
  await clearAll('/api/tables', 'tables');
  const tableMap = {};
  for (const t of TABLES) {
    const created = await post('/api/tables', t);
    tableMap[t.label] = created.documentId ?? created.id;
    console.log(`  ✓ ${t.label}`);
  }

  // ── Add-ons ───────────────────────────────────────────────────────────────
  console.log('\n➕ Add-ons…');
  await clearAll('/api/add-ons', 'add-ons');
  const addOnMap = {};
  for (const a of ADD_ONS) {
    const created = await post('/api/add-ons', a);
    addOnMap[a.name] = created.documentId ?? created.id;
    console.log(`  ✓ ${a.name}`);
  }

  // ── Categories ────────────────────────────────────────────────────────────
  console.log('\n📂 Categories…');
  await clearAll('/api/categories', 'categories');
  const categoryMap = {};
  for (const c of CATEGORIES) {
    const created = await post('/api/categories', c);
    categoryMap[c.name] = created.documentId ?? created.id;
    console.log(`  ✓ ${c.name}`);
  }

  // ── Menu items ────────────────────────────────────────────────────────────
  console.log('\n🍽  Menu items…');
  await clearAll('/api/menu-items', 'menu-items');

  // Assign add-ons per category
  const addOnsByCategory = {
    Coffee: ['Extra Shot', 'Oat Milk', 'Almond Milk', 'Vanilla Syrup', 'Caramel Syrup', 'Less Sugar', 'No Ice'],
    'Non-Coffee': ['Oat Milk', 'Almond Milk', 'Vanilla Syrup', 'Less Sugar', 'No Ice'],
    Pastries: [],
    'Rice Meals': ['Extra Rice', 'Extra Egg'],
    Drinks: ['No Ice'],
  };

  const menuItemMap = {};
  for (const item of MENU_ITEMS) {
    const catId = categoryMap[item.category];
    const aoNames = addOnsByCategory[item.category] ?? [];
    const aoIds = aoNames.map((n) => addOnMap[n]).filter(Boolean);
    const created = await post('/api/menu-items', {
      name: item.name,
      description: item.description,
      price: item.price,
      is_available: item.is_available,
      category: catId,
      add_ons: aoIds,
    });
    menuItemMap[item.name] = created.documentId ?? created.id;
    console.log(`  ✓ ${item.name} — ₱${item.price}`);
  }

  // ── Historical orders & receipts (last 7 days for dashboard) ──────────────
  console.log('\n📊 Historical orders (7 days)…');

  const paymentMethods = ['cash', 'gcash', 'card'];
  const menuItemNames = Object.keys(menuItemMap);
  let orderCounter = 1000;

  for (let day = 6; day >= 0; day--) {
    const orderCount = randomBetween(8, 20);
    const dateStr = daysAgo(day).toISOString().split('T')[0];

    for (let i = 0; i < orderCount; i++) {
      orderCounter++;
      const orderNumber = `ORD-${orderCounter}`;

      // Pick 1-4 random items
      const itemCount = randomBetween(1, 4);
      const chosenItems = [];
      for (let j = 0; j < itemCount; j++) {
        const name = menuItemNames[randomBetween(0, menuItemNames.length - 1)];
        chosenItems.push({ name, id: menuItemMap[name] });
      }

      // Create order
      const tableDocId = tableMap['Takeout'];
      const order = await post('/api/orders', {
        order_number: orderNumber,
        table: tableDocId,
        status: 'billed',
        notes: '',
      });
      const orderDocId = order.documentId ?? order.id;

      // Create order items & compute subtotal
      let subtotal = 0;
      for (const item of chosenItems) {
        const qty = randomBetween(1, 3);
        const menuItemData = MENU_ITEMS.find((m) => m.name === item.name);
        const price = menuItemData?.price ?? 100;
        subtotal += price * qty;
        await post('/api/order-items', {
          order: orderDocId,
          menu_item: item.id,
          quantity: qty,
          item_status: 'done',
        });
      }

      // Create receipt
      const tax = subtotal - subtotal / 1.12;
      const total = subtotal;
      const issuedAt = new Date(daysAgo(day));
      issuedAt.setHours(randomBetween(7, 21), randomBetween(0, 59), 0, 0);

      await post('/api/receipts', {
        order: orderDocId,
        subtotal: parseFloat(subtotal.toFixed(2)),
        discount_applied: 0,
        tax: parseFloat(tax.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        payment_method: paymentMethods[randomBetween(0, 2)],
        issued_at: issuedAt.toISOString(),
      });
    }

    console.log(`  ✓ ${dateStr} — ${orderCount} orders`);
  }

  console.log('\n✅ Seed complete!\n');
  console.log('Summary:');
  console.log(`  ${CATEGORIES.length} categories`);
  console.log(`  ${MENU_ITEMS.length} menu items`);
  console.log(`  ${ADD_ONS.length} add-ons`);
  console.log(`  ${TABLES.length} tables (including Takeout)`);
  console.log(`  ${DISCOUNTS.length} discounts`);
  console.log(`  7 days of historical orders + receipts`);
  console.log('\nYou can now browse the app at http://localhost:3000\n');
}

seed().catch((err) => {
  console.error('\n❌ Seed failed:', err.message);
  process.exit(1);
});
