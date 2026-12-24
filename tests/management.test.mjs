import assert from "node:assert/strict";
import test from "node:test";
import { reportFor, revisePaidBill } from "../marketing/poster-studio/pos/assets/report-data.mjs";

test("Dashboard uses payment day in Vietnam and bill-level discounts", () => {
  const createdAt = Date.parse("2026-02-01T16:30:00Z");
  const paidAt = Date.parse("2026-02-01T17:30:00Z");
  const order = {
    id: "o1", code: "HD001", status: "paid", method: "cash", tableId: "t1",
    createdAt, paidAt, discount: 5000,
    items: [{ productId: "p1", price: 20000, qty: 2 }],
  };
  const state = { orders: [order], stockEntries: [{ createdAt, qty: 2, cost: 1000 }] };
  const report = reportFor(state, {
    period: "custom", from: "2026-02-02", to: "2026-02-02", group: "week",
    method: "cash", table: "t1", rank: "qty", limit: 5,
  });
  assert.equal(report.sales, 35000);
  assert.equal(report.cost, 0);
  assert.equal(report.count, 1);
  assert.equal(report.trend[0].key, "2026-02-02");
});

test("editing one paid bill reconciles only its quantity difference", () => {
  const bill = { status: "paid", id: "o1", paidAt: 42, items: [{ productId: "p1", price: 20000, qty: 2 }], discount: 0 };
  const otherBill = { ...bill, id: "o2" };
  const state = {
    orders: [bill, otherBill],
    products: [{ id: "p1", trackStock: true, stock: 4, sold: 10 }],
  };
  const change = qty => ({ items: [{ ...bill.items[0], qty }], method: "cash", discount: 0 });
  const revised = revisePaidBill(state, bill, change(3));
  assert.equal(revised.products[0].stock, 3);
  assert.equal(revised.products[0].sold, 11);
  assert.equal(revised.orders[0].paidAt, 42);
  assert.equal(revised.orders[1], otherBill);
  assert.throws(() => revisePaidBill(state, bill, change(7)), /Không đủ tồn/);
});
