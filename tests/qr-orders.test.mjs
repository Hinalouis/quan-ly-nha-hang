import assert from "node:assert/strict";
import test from "node:test";
import { normalizeQrOrder, qrOrderMatches, receiptNumber } from "../qr-orders.mjs";
import { deletePaidBill, payBill } from "../marketing/poster-studio/pos/assets/bills.mjs";

test("QR orders validate table and seats and price items from the catalog", () => {
  const order = {
    key: "0e44e3ea-e5cf-4423-8d91-135904e9b972", table: "main1-2",
    guests: 2, seats: [3, 1], items: [{ id: "bay-p1", qty: 2, price: 1 }],
  };
  const normalized = normalizeQrOrder(order);
  assert.equal(normalized.tableId, "main1-2");
  assert.deepEqual(normalized.seats, [1, 3]);
  assert.equal(normalized.tableLabel,"Nhà chính · Screen 1 · Bàn 2");
  assert.equal(normalizeQrOrder({ ...order, table:"t2" }), null);
  assert.equal(normalizeQrOrder({ ...order, table:"t2",seats:[1,2] }).tableId, "t2");
  assert.equal(qrOrderMatches({ ...order, table:"t2" }, { ...normalized, tableId:"t2" }), true);
  assert.equal(normalized.items[0].price, 20000);
  assert.equal(normalizeQrOrder({ ...order, seats: [1, 1] }), null);
  assert.equal(normalizeQrOrder({ ...order, seats: [1, 5] }), null);
  assert.equal(normalizeQrOrder({ ...order, table: "t7" }), null);
  assert.equal(receiptNumber(1), "00001");
  assert.equal(receiptNumber(100000), "100000");
});

test("deleting a paid QR bill restores actual stock and preserves other bills", () => {
  const open = { id: "qr-1", qrCode: "00001", tableId: "t1", status: "open", items: [{ productId: "p", qty: 3 }] };
  const other = { id: "other", tableId: "t1", status: "open", items: [] };
  const state = {
    orders: [open, other], tables: [{ id: "t1", status: "serving" }],
    products: [{ id: "p", trackStock: true, stock: 1, sold: 5 }],
  };
  const paid = payBill(state, open.id, "cash", 1);
  const removed = deletePaidBill(paid, open.id);
  assert.deepEqual(removed.products, state.products);
  assert.deepEqual(removed.orders, [other]);
  assert.deepEqual(removed.removedQrOrders, ["00001"]);
  assert.equal(removed.tables[0].status, "serving");
});

test("balcony QR stations each have exactly three seats", () => {
  for(const [id,label] of [["balcony-left","Ban công trái"],["balcony-right","Ban công phải"]]){
    const payload = {key:"0e44e3ea-e5cf-4423-8d91-135904e9b972",table:id,guests:3,seats:[1,2,3],items:[{id:"bay-p1",qty:1}]};
    assert.equal(normalizeQrOrder(payload).tableLabel,label);
    assert.equal(normalizeQrOrder({...payload,guests:4,seats:[1,2,3,4]}),null);
  }
});

test("counter order can be submitted without a table and retried after seating", () => {
  const input={key:"0e44e3ea-e5cf-4423-8d91-135904e9b972",table:"counter-pickup",guests:0,seats:[],items:[{id:"bay-p1",qty:2}]};
  const queued=normalizeQrOrder(input);
  assert.equal(queued.awaitingSeat,true);
  assert.deepEqual(queued.seats,[]);
  assert.equal(qrOrderMatches(input,{...queued,tableId:"balcony-left",tableLabel:"Ban công trái",guests:1,seats:[2],awaitingSeat:false}),true);
});
