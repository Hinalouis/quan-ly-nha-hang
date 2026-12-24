const badge = document.getElementById("qr-pending");

async function updatePending() {
  if (document.hidden) return;
  const key = sessionStorage.getItem("bay-staff-qr");
  const device = localStorage.getItem("bay-qr-device");
  if (!key || !device) {
    badge.hidden = true;
    return;
  }
  try {
    const response = await fetch("/api/qr/inbox", {
      headers: { Authorization: "Bearer " + key, "X-Bay-Device": device },
    });
    if (!response.ok) throw Error();
    const orders = await response.json();
    const count = orders.filter(order => order.phase === "pending").length;
    badge.hidden = !count;
    badge.textContent = String(count);
    badge.setAttribute("aria-label", count + " đơn QR đang chờ");
  } catch {
    badge.hidden = true;
  }
}
updatePending();
setInterval(updatePending, 12000);
window.addEventListener("pageshow", updatePending);
document.addEventListener("visibilitychange", updatePending);
