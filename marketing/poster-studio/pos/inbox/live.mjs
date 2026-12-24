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

export async function pendingOrders() {
  const device = localStorage.getItem("bay-qr-device");
  const response = await fetch("/api/qr/inbox", {
    cache: "no-store",
    headers: device ? { "X-Bay-Device": device } : {},
  });
  if (!response.ok) throw Error("Inbox unavailable");
  const pos = readPos();
  return (await response.json()).filter((order) => !isHandled(order, pos));
}

export function watchOrders(onOrders) {
  let active = true,
    loading = false,
    socket,
    retry;
  async function refresh() {
    if (!active || loading) return;
    loading = true;
    try {
      onOrders(await pendingOrders());
    } catch {
    } finally {
      loading = false;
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
