import {
  orderLocations,
  orderLocationText,
} from "../../menu/order-locations.mjs";
import { readPos, isHandled, watchOrders } from "./live.mjs?v=party1";

const $ = (id) => document.getElementById(id);
const total = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});
const when = new Intl.DateTimeFormat("vi-VN", {
  timeStyle: "short",
  dateStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
const status = (text) => {
  $("status").textContent = text;
};
let rendered;
function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function accept(ticket) {
  const pos = readPos();
  if (!pos || isHandled(ticket, pos)) return;
  const tableLabel = ticket.tableLabel || "Bàn " + ticket.tableId.slice(1);
  const locations = new Map(
    orderLocations(ticket).map((place) => [
      place.tableId,
      place.tableLabel || tableLabel,
    ]),
  );
  for (const [id, name] of locations) {
    if (!pos.tables.some((table) => table.id === id))
      pos.tables.push({ id, name, status: "serving" });
  }
  pos.tables = pos.tables.map((table) =>
    locations.has(table.id)
      ? {
          ...table,
          name:
            table.name === "Bàn " + table.id.slice(1)
              ? locations.get(table.id)
              : table.name,
          status: "serving",
        }
      : table,
  );
  pos.orders.push({
    id: "qr-" + ticket.code,
    code: "QR " + ticket.code,
    qrCode: ticket.code,
    qrAwaitingSeat: Boolean(ticket.awaitingSeat),
    seats: ticket.seats,
    positions: ticket.positions,
    guests: ticket.guests,
    tableId: ticket.tableId,
    tableLabel,
    items: ticket.items,
    discount: 0,
    method: null,
    status: "open",
    createdAt: ticket.created,
  });
  try {
    localStorage.setItem("bay-pos-v1", JSON.stringify(pos));
    location.assign(
      "/pos/?qr=" + encodeURIComponent(ticket.code) + "#ban-hang",
    );
  } catch {
    status("Chưa lưu được đơn. Hãy thử lại trên thiết bị này.");
  }
}
function ignore(ticket, orders) {
  if (!window.confirm("Ẩn đơn #" + ticket.code + " trên trình duyệt này?"))
    return;
  const pos = readPos();
  if (!pos || isHandled(ticket, pos)) return;
  pos.ignoredQrOrders = [...(pos.ignoredQrOrders || []), ticket.code];
  try {
    localStorage.setItem("bay-pos-v1", JSON.stringify(pos));
    render(orders.filter((order) => order.code !== ticket.code));
  } catch {
    status("Chưa lưu được thay đổi.");
  }
}
function render(orders) {
  const snapshot = orders
    .map((order) => order.code + "@" + orderLocationText(order))
    .join(";");
  if (rendered === snapshot) return;
  rendered = snapshot;
  status(
    orders.length
      ? orders.length + " đơn cần xử lý trên thiết bị này"
      : "Chưa có đơn QR mới.",
  );
  $("tickets").replaceChildren();
  const pos = readPos();
  for (const ticket of orders) {
    const card = element("article", "", $("tickets"));
    const location = orderLocationText(
      ticket,
      (id) =>
        pos?.tables.find((table) => table.id === id)?.name ||
        "Bàn " + id.slice(1),
    );
    element("h2", "#" + ticket.code + " · " + location, card);
    element(
      "small",
      (ticket.guests ? ticket.guests + " khách · " : "") +
        when.format(ticket.created),
      card,
    );
    const list = element("ul", "", card);
    for (const item of ticket.items)
      element("li", item.qty + " × " + item.name, list);
    element(
      "p",
      total.format(
        ticket.items.reduce((sum, item) => sum + item.qty * item.price, 0),
      ),
      card,
    );
    const receive = element("button", "Nhận vào POS", card);
    receive.className = "primary";
    receive.onclick = () => accept(ticket);
    element("button", "Ẩn trên máy này", card).onclick = () =>
      ignore(ticket, orders);
  }
}
watchOrders(render);
