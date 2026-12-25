import { billAtTable } from "../../menu/order-locations.mjs";
const DAY = 86400000;
const VIETNAM_OFFSET = 7 * 3600000;
const quantity = (bill) => bill.items.reduce((sum, item) => sum + item.qty, 0);
export const billTotal = (bill) =>
  bill.items.reduce((sum, item) => sum + item.price * item.qty, 0) -
  (bill.discount || 0);
export const vnDay = (time) =>
  new Date(time + VIETNAM_OFFSET).toISOString().slice(0, 10);
export const dayOffset = (day, offset) =>
  new Date(Date.parse(day) + offset * DAY).toISOString().slice(0, 10);

export function rangeFor(prefs, today = vnDay(Date.now())) {
  if (prefs.period === "all") return ["", ""];
  if (prefs.period === "custom") return [prefs.from, prefs.to];
  return [dayOffset(today, 1 - Number(prefs.period)), today];
}

export function reportFor(state, prefs) {
  const [from, to] = rangeFor(prefs);
  const inRange = (time = 0) => {
    if (!Number.isFinite(time)) return false;
    const day = vnDay(time);
    return (!from || day >= from) && (!to || day <= to);
  };
  const bills = state.orders.filter(
    (bill) =>
      bill.status === "paid" &&
      inRange(bill.paidAt ?? bill.createdAt) &&
      (!prefs.method || bill.method === prefs.method) &&
      (!prefs.table || billAtTable(bill, prefs.table)),
  );
  const purchases = state.stockEntries.filter((entry) =>
    inRange(entry.createdAt),
  );
  const trend = new Map(),
    products = new Map(),
    payments = new Map(),
    categories = new Map();
  const categoryNames = new Map(
    (state.categories ?? []).map((category) => [category.id, category.name]),
  );
  const productGroups = new Map(
    (state.products ?? []).map((product) => [
      product.id,
      categoryNames.get(product.categoryId),
    ]),
  );
  function bucket(time) {
    let key = vnDay(time ?? 0);
    if (prefs.group === "week")
      key = dayOffset(key, -((new Date(key).getUTCDay() + 6) % 7));
    if (!trend.has(key)) trend.set(key, { key, sales: 0, cost: 0 });
    return trend.get(key);
  }
  let sales = 0,
    cost = 0,
    items = 0;
  for (const bill of bills) {
    const net = billTotal(bill);
    sales += net;
    items += quantity(bill);
    bucket(bill.paidAt ?? bill.createdAt).sales += net;
    const method = bill.method || "other";
    payments.set(method, (payments.get(method) || 0) + net);
    for (const item of bill.items) {
      const product = products.get(item.productId) ?? {
        id: item.productId,
        name: item.name,
        qty: 0,
        sales: 0,
      };
      product.qty += item.qty;
      product.sales += item.price * item.qty;
      products.set(item.productId, product);
      const group = productGroups.get(item.productId) || "Khác";
      categories.set(
        group,
        (categories.get(group) || 0) + item.price * item.qty,
      );
    }
  }
  for (const entry of purchases) {
    cost += entry.qty * entry.cost;
    bucket(entry.createdAt).cost += entry.qty * entry.cost;
  }
  return {
    sales,
    cost,
    items,
    count: bills.length,
    trend: [...trend.values()].sort((a, b) => a.key.localeCompare(b.key)),
    top: [...products.values()]
      .sort((a, b) => b[prefs.rank] - a[prefs.rank])
      .slice(0, Number(prefs.limit)),
    categories: [...categories.entries()].sort((a, b) => b[1] - a[1]),
    payments: [...payments.entries()].sort((a, b) => b[1] - a[1]),
  };
}

export function revisePaidBill(state, original, revised) {
  if (
    !state.orders.some((bill) => bill === original && bill.status === "paid")
  ) {
    throw new Error("Hóa đơn đã thay đổi. Mở lại để sửa.");
  }
  if (
    !revised.items.length ||
    revised.items.some(
      (item) => !Number.isSafeInteger(item.qty) || item.qty < 1,
    )
  ) {
    throw new Error("Cần ít nhất một món và số lượng nguyên từ 1 trở lên.");
  }
  const subtotal = billTotal({ ...revised, discount: 0 });
  if (
    !Number.isSafeInteger(revised.discount) ||
    revised.discount < 0 ||
    revised.discount > subtotal
  ) {
    throw new Error("Giảm giá phải từ 0 đến tổng tiền món.");
  }
  const deltas = new Map();
  for (const [items, direction] of [
    [original.items, -1],
    [revised.items, 1],
  ]) {
    for (const item of items) {
      deltas.set(
        item.productId,
        (deltas.get(item.productId) || 0) + direction * item.qty,
      );
    }
  }
  const stockDeducted = Object.assign(
    Object.create(null),
    original.stockDeducted,
  );
  if (!original.stockDeducted) {
    const tracked = new Set(
      state.products.filter((p) => p.trackStock).map((p) => p.id),
    );
    for (const item of original.items) {
      if (tracked.has(item.productId))
        stockDeducted[item.productId] =
          (stockDeducted[item.productId] || 0) + item.qty;
    }
  }
  const products = state.products.map((product) => {
    const delta = deltas.get(product.id);
    if (!delta) return product;
    const priorDeduction = stockDeducted[product.id] || 0;
    const adjustment =
      delta < 0
        ? Math.max(delta, -priorDeduction)
        : product.trackStock
          ? delta
          : 0;
    const stock = product.stock - adjustment;
    stockDeducted[product.id] = priorDeduction + adjustment;
    if (stock < 0 && product.trackStock)
      throw new Error(`Không đủ tồn kho cho ${product.name}.`);
    return {
      ...product,
      stock,
      sold: Math.max(0, (product.sold || 0) + delta),
    };
  });
  return {
    ...state,
    products,
    orders: state.orders.map((bill) =>
      bill === original
        ? {
            ...bill,
            items: revised.items,
            discount: revised.discount,
            method: revised.method,
            stockDeducted,
          }
        : bill,
    ),
  };
}
