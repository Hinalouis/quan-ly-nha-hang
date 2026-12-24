const $ = (id) => document.getElementById(id);
let key = sessionStorage.getItem("bay-staff-qr") || "";
let device = localStorage.getItem("bay-qr-device");
if (!device) {
  device = crypto.randomUUID();
  localStorage.setItem("bay-qr-device", device);
}
const total = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});
const when = new Intl.DateTimeFormat("vi-VN", {
  timeStyle: "short",
  dateStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
let refreshing = false,
  busy = false;
const status = (message) => ($("status").textContent = message);
const state = () => JSON.parse(localStorage.getItem("bay-pos-v1") || "null");
const placed = (data, code) =>
  data?.orders.some((order) => order.qrCode === code) ||
  data?.removedQrOrders?.includes(code);
function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
async function api(action, code) {
  const headers = { Authorization: "Bearer " + key, "X-Bay-Device": device };
  const request = code
    ? {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ code, device }),
      }
    : { headers };
  const result = await fetch("/api/qr/" + action, request);
  if (!result.ok) throw Error(String(result.status));
  return result.json();
}
async function refresh() {
  if (!key || refreshing || busy || document.hidden) return;
  const currentKey = key;
  refreshing = true;
  try {
    const tickets = await api("inbox");
    if (key !== currentKey) return;
    $("access").hidden = true;
    $("logout").hidden = false;
    const data = state();
    const visible = tickets.filter(
      (ticket) => ticket.phase === "pending" || !placed(data, ticket.code),
    );
    status(visible.length + " đơn cần xử lý · Tự cập nhật mỗi 5 giây");
    $("tickets").replaceChildren();
    for (const ticket of visible) {
      const card = element("article", "", $("tickets"));
      const table =
        data?.tables.find((table) => table.id === ticket.tableId)?.name ||
        "Bàn " + ticket.tableId.slice(1);
      element(
        "h2",
        "#" + ticket.code + " · " + table + " · Ghế " + ticket.seats.join(", "),
        card,
      );
      element(
        "small",
        ticket.guests + " khách · " + when.format(ticket.created),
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
      const accept = element(
        "button",
        ticket.phase === "pending" ? "Nhận vào POS" : "Lưu lại vào POS",
        card,
      );
      accept.className = "primary";
      accept.onclick = () => act("accept", ticket.code);
      if (ticket.phase === "pending")
        element("button", "Bỏ qua", card).onclick = () => {
          if (confirm("Bỏ qua đơn #" + ticket.code + "?"))
            act("dismiss", ticket.code);
        };
    }
  } catch (error) {
    if (key !== currentKey) return;
    if (error.message === "401") {
      lock();
      status("Mã truy cập không hợp lệ.");
    } else status("Không tải được đơn. Trang sẽ tự thử lại.");
  } finally {
    refreshing = false;
  }
}
async function act(action, code) {
  if (busy || !key) return;
  if (action === "accept" && !state()) {
    status("Mở POS một lần để khởi tạo dữ liệu, rồi quay lại nhận đơn.");
    return;
  }
  busy = true;
  $("tickets").inert = true;
  let accepted = false;
  try {
    const ticket = await api(action, code);
    if (action === "accept") {
      const data = state();
      if (!placed(data, code)) {
        if (!data.tables.some((table) => table.id === ticket.tableId)) {
          data.tables.push({
            id: ticket.tableId,
            name: "Bàn " + ticket.tableId.slice(1),
            status: "serving",
          });
        }
        data.tables = data.tables.map((table) =>
          table.id === ticket.tableId ? { ...table, status: "serving" } : table,
        );
        data.orders.push({
          id: "qr-" + code,
          code: "QR " + code,
          qrCode: code,
          seats: ticket.seats,
          guests: ticket.guests,
          tableId: ticket.tableId,
          items: ticket.items,
          discount: 0,
          method: null,
          status: "open",
          createdAt: ticket.created,
        });
        localStorage.setItem("bay-pos-v1", JSON.stringify(data));
      }
      accepted = true;
      location.assign("/pos/#ban-hang");
    }
  } catch (error) {
    if (error.message === "409") status("Đơn đã được xử lý ở thiết bị khác.");
    else status("Chưa lưu được. Hãy thử lại trên thiết bị này.");
  } finally {
    busy = false;
    $("tickets").inert = false;
    if (!accepted) setTimeout(refresh, 1500);
  }
}
function lock() {
  key = "";
  sessionStorage.removeItem("bay-staff-qr");
  $("pin").value = "";
  $("access").hidden = false;
  $("logout").hidden = true;
  $("tickets").replaceChildren();
  status("");
}
$("access").onsubmit = (event) => {
  event.preventDefault();
  key = $("pin").value.trim();
  sessionStorage.setItem("bay-staff-qr", key);
  refresh();
};
$("logout").onclick = lock;
document.addEventListener("visibilitychange", refresh);
refresh();
setInterval(refresh, 5000);
