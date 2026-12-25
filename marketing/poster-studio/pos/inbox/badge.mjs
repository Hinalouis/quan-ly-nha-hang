import { orderLocationText } from "../../menu/order-locations.mjs";
import { watchOrders } from "./live.mjs?v=party1";

const badge = document.getElementById("qr-pending");
const alert = document.getElementById("qr-alert");
const message = document.getElementById("qr-alert-text");
const alertLink = document.getElementById("qr-alert-link");
const permission = document.getElementById("qr-enable");
let seen = new Set(),
  movedNotice = "";
watchOrders(
  (orders) => {
    badge.hidden = !orders.length;
    badge.textContent = String(orders.length);
    badge.setAttribute("aria-label", orders.length + " đơn QR đang chờ");
    const newlySeen = orders.filter((order) => !seen.has(order.code));
    seen = new Set(orders.map((order) => order.code));
    if (!orders.length && !movedNotice) alert.hidden = true;
    if (newlySeen.length) {
      const latest = newlySeen[0];
      alertLink.href = "/pos/inbox/";
      alertLink.textContent = "Xem đơn QR";
      message.textContent =
        newlySeen.length > 1
          ? newlySeen.length + " đơn QR đang chờ"
          : "Đơn QR #" +
            latest.code +
            " · " +
            orderLocationText(latest, (id) => "Bàn " + id.slice(1));
      alert.hidden = false;
    }
  },
  (moved) => {
    const last = moved.at(-1);
    movedNotice =
      "Đơn QR #" + last.code + " đã chọn " + orderLocationText(last);
    message.textContent = movedNotice;
    alertLink.href = "/pos/?qr=" + encodeURIComponent(last.code) + "#ban-hang";
    alertLink.textContent = "Xem bàn trong POS";
    alert.hidden = false;
  },
);
document.getElementById("qr-hide").addEventListener("click", () => {
  movedNotice = "";
  alert.hidden = true;
});

function decodeKey(text) {
  return Uint8Array.from(
    atob(
      text
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .padEnd(Math.ceil(text.length / 4) * 4, "="),
    ),
    (ch) => ch.charCodeAt(0),
  );
}
if (
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window
) {
  permission.hidden = false;
  const saved = localStorage.getItem("bay-qr-push") === "on";
  if (saved && Notification.permission === "granted")
    permission.textContent = "Thông báo QR đã bật";
  permission.addEventListener("click", async () => {
    permission.disabled = true;
    try {
      if ((await Notification.requestPermission()) !== "granted") throw Error();
      const registration = await navigator.serviceWorker.register(
        "/pos/qr-sw.js",
        { scope: "/pos/" },
      );
      await navigator.serviceWorker.ready;
      const response = await fetch("/api/qr/push-key");
      if (!response.ok) throw Error();
      const { key } = await response.json();
      const subscription =
        (await registration.pushManager.getSubscription()) ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeKey(key),
        }));
      const saved = await fetch("/api/qr/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      if (!saved.ok) throw Error();
      localStorage.setItem("bay-qr-push", "on");
      permission.textContent = "Thông báo QR đã bật";
    } catch {
      permission.textContent = "Bật thông báo QR";
      message.textContent =
        "Chưa bật được thông báo hệ thống. Cảnh báo trong POS vẫn hoạt động.";
      alert.hidden = false;
    } finally {
      permission.disabled = false;
    }
  });
}
