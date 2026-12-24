import assert from "node:assert/strict";
import test from "node:test";
import { openBill, payBill, cancelBill } from "../marketing/poster-studio/pos/assets/bills.mjs";

test("legacy bills can share a table and close independently", () => {
  const oldBill = {
    id: "old", code: "HD007", tableId: "t1", status: "open",
    items: [{ productId: "coke", qty: 1 }],
  };
  const initial = {
    orders: [oldBill],
    tables: [{ id: "t1", status: "serving" }],
    products: [{ id: "coke", sold: 0, stock: 10, trackStock: true }],
  };
  const second = openBill(initial, "second", "t1", 1);
  assert.equal(second.orders[1].code, "HD008");

  const paid = payBill(second, "old", "cash", 2);
  assert.equal(paid.tables[0].status, "serving");
  assert.equal(paid.orders[1].status, "open");
  assert.equal(paid.products[0].stock, 9);
  assert.equal(payBill(paid, "old", "cash", 3), paid);

  const closed = cancelBill(paid, "second");
  assert.equal(closed.tables[0].status, "empty");
  assert.equal(closed.orders[0].status, "paid");
  assert.equal(openBill(closed, "third", "t1", 4).orders[1].code, "HD009");
});
