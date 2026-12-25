import { orderLocations, occupiedTables } from "../../menu/order-locations.mjs";
export function readPos() {
  try {
    return JSON.parse(localStorage.getItem("bay-pos-v1"));
  } catch {
    return null;
  }
}

export function isHandled(order, pos = readPos()) {
  return Boolean(
    pos?.orders?.some((bill) => bill.qrCode === order.code) ||
    pos?.removedQrOrders?.includes(order.code) ||
    pos?.ignoredQrOrders?.includes(order.code),
  );
}

export function applySeatUpdates(pos, orders) {
  if (!pos?.orders?.length) return { pos, moved: [] };
  const updates = new Map(
    orders
      .filter((order) => order.startedAtCounter && !order.awaitingSeat)
      .map((order) => [order.code, order]),
  );
  const moved = [];
  const bills = pos.orders.map((bill) => {
    const order = bill.qrAwaitingSeat && updates.get(bill.qrCode);
    if (!order) return bill;
    moved.push(order);
    return {
      ...bill,
      tableId: order.tableId,
      tableLabel: order.tableLabel,
      seats: order.seats,
      positions: order.positions,
      guests: order.guests,
      qrAwaitingSeat: false,
    };
  });
  if (!moved.length) return { pos, moved };
  const tables = new Map(pos.tables.map((table) => [table.id, table]));
  for (const order of moved)
    for (const place of orderLocations(order)) {
      if (!tables.has(place.tableId))
        tables.set(place.tableId, {
          id: place.tableId,
          name: place.tableLabel,
        });
    }
  const occupied = occupiedTables(bills);
  const next = {
    ...pos,
    orders: bills,
    tables: [...tables.values()].map((table) => ({
      ...table,
      status: occupied.has(table.id) ? "serving" : "empty",
    })),
  };
  return { pos: next, moved };
}

export async function pendingOrders(onMoved) {
  const device = localStorage.getItem("bay-qr-device");
  const response = await fetch("/api/qr/inbox", {
    cache: "no-store",
    headers: device ? { "X-Bay-Device": device } : {},
  });
  if (!response.ok) throw Error("Inbox unavailable");
  const orders = await response.json();
  const current = readPos();
  const { pos, moved } = applySeatUpdates(current, orders);
  if (moved.length) {
    localStorage.setItem("bay-pos-v1", JSON.stringify(pos));
    onMoved?.(moved);
  }
  return orders.filter((order) => !isHandled(order, pos));
}

export function watchOrders(onOrders, onMoved) {
  let active = true,
    loading = false,
    queued = false,
    socket,
    retry;
  async function refresh() {
    if (!active) return;
    if (loading) {
      queued = true;
      return;
    }
    loading = true;
    try {
      onOrders(await pendingOrders(onMoved));
    } catch {
    } finally {
      loading = false;
      if (queued) {
        queued = false;
        refresh();
      }
    }
  }
  function connect() {
    if (!active) return;
    socket = new WebSocket(new URL("/api/qr/live", location.href));
    socket.onopen = refresh;
    socket.onmessage = refresh;
    socket.onclose = () => {
      if (active) retry = setTimeout(connect, 5000);
    };
    socket.onerror = () => socket.close();
  }
  refresh();
  connect();
  const timer = setInterval(refresh, 12000);
  window.addEventListener("storage", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    active = false;
    clearInterval(timer);
    clearTimeout(retry);
    socket?.close();
    window.removeEventListener("storage", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}
