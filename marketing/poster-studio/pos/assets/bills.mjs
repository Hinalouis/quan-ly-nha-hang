function withOrders(state, orders) {
  const occupied = new Set(
    orders
      .filter((order) => order.status === "open")
      .map((order) => order.tableId),
  );
  return {
    ...state,
    orders,
    tables: state.tables.map((table) => ({
      ...table,
      status: occupied.has(table.id) ? "serving" : "empty",
    })),
  };
}

export function openBill(state, id, tableId, createdAt) {
  const nextNumber = state.orders.reduce((number, order) => {
    const match = /^HD(\d+)$/.exec(order.code);
    return match ? Math.max(number, Number(match[1]) + 1) : number;
  }, state.nextBillNumber || 1);

  const bill = {
    id,
    code: "HD" + String(nextNumber).padStart(3, "0"),
    tableId,
    items: [],
    discount: 0,
    method: null,
    status: "open",
    createdAt,
  };
  const updated = withOrders(state, [...state.orders, bill]);
  return { ...updated, nextBillNumber: nextNumber + 1 };
}

function trackRemovedQr(state, bill) {
  return bill.qrCode
    ? {
        ...state,
        removedQrOrders: [...(state.removedQrOrders || []), bill.qrCode],
      }
    : state;
}

export function cancelBill(state, id) {
  const bill = state.orders.find(
    (order) => order.id === id && order.status === "open",
  );
  if (!bill) return state;
  return withOrders(
    trackRemovedQr(state, bill),
    state.orders.filter((order) => order.id !== id),
  );
}

export function deletePaidBill(state, id) {
  const bill = state.orders.find(
    (order) => order.id === id && order.status === "paid",
  );
  if (!bill) return state;
  const quantities = new Map();
  for (const item of bill.items)
    quantities.set(
      item.productId,
      (quantities.get(item.productId) || 0) + item.qty,
    );
  const products = state.products.map((product) => {
    const qty = quantities.get(product.id);
    if (!qty) return product;
    const deduction =
      bill.stockDeducted?.[product.id] ??
      (bill.stockDeducted ? 0 : product.trackStock ? qty : 0);
    return {
      ...product,
      sold: Math.max(0, (product.sold || 0) - qty),
      stock: (product.stock || 0) + deduction,
    };
  });
  return withOrders(
    { ...trackRemovedQr(state, bill), products },
    state.orders.filter((order) => order.id !== id),
  );
}

export function payBill(state, id, method, paidAt) {
  const bill = state.orders.find(
    (order) => order.id === id && order.status === "open",
  );
  if (!bill) return state;

  const quantities = new Map();
  for (const { productId, qty } of bill.items) {
    quantities.set(productId, (quantities.get(productId) || 0) + qty);
  }
  const stockDeducted = Object.create(null);
  const products = state.products.map((product) => {
    const quantity = quantities.get(product.id);
    if (!quantity) return product;
    stockDeducted[product.id] = product.trackStock
      ? Math.min(product.stock, quantity)
      : 0;
    return {
      ...product,
      sold: product.sold + quantity,
      stock: product.trackStock
        ? Math.max(0, product.stock - quantity)
        : product.stock,
    };
  });
  const orders = state.orders.map((order) =>
    order.id === id
      ? { ...order, status: "paid", method, paidAt, stockDeducted }
      : order,
  );
  return withOrders({ ...state, products }, orders);
}

export function tableBillCard(
  { jsx, jsxs },
  { table, bills, activeBill, onSelect, onCreate, summarize },
) {
  const selected = activeBill?.tableId === table.id;
  return jsxs(
    "div",
    {
      className: "table-bill-card" + (selected ? " selected" : ""),
      children: [
        jsxs("button", {
          type: "button",
          className: "table-bill-heading",
          onClick: () => {
            if (selected) return;
            if (bills.length) onSelect(bills[0].id);
            else onCreate(table.id);
          },
          children: [
            jsx("strong", { children: table.name }),
            jsx("span", {
              className: "badge " + (bills.length ? "has-bills" : "no-bills"),
              children: bills.length ? bills.length + " bill" : "Trống",
            }),
          ],
        }),
        selected &&
          jsxs("div", {
            className: "table-bills",
            children: [
              ...bills.map((bill) =>
                jsxs(
                  "button",
                  {
                    type: "button",
                    className: "table-bill-option",
                    "aria-pressed": bill.id === activeBill.id,
                    onClick: () => onSelect(bill.id),
                    children: [
                      jsx("strong", { children: bill.code }),
                      jsx("span", { children: summarize(bill) }),
                    ],
                  },
                  bill.id,
                ),
              ),
              jsx("button", {
                type: "button",
                className: "btn btn-ghost bill-new",
                onClick: () => onCreate(table.id),
                children: "+ Bill mới",
              }),
            ],
          }),
      ],
    },
    table.id,
  );
}
