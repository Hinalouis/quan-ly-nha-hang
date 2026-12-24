self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("The Bay · Đơn QR mới", {
      body: "Khách vừa gửi đơn. Bấm để xem bàn và món.",
      tag: "bay-qr",
      renotify: true,
      data: { url: "/pos/inbox/" },
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const inbox = open.find(
        (client) => new URL(client.url).pathname === "/pos/inbox/",
      );
      if (inbox) return inbox.focus();
      return self.clients.openWindow("/pos/inbox/");
    })(),
  );
});
