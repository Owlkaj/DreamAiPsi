self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let title = "DreamPsi";
  let body = "Malam. Mau rehat 3 menit buat nitipin isi kepala sebelum tidur?";
  let targetUrl = "/";
  let tag = "dreampsi-bedtime-checkin";

  if (event.data) {
    try {
      const data = event.data.json();
      if (data && typeof data === "object") {
        if (typeof data.title === "string" && data.title.trim()) {
          title = data.title;
        }
        if (typeof data.body === "string" && data.body.trim()) {
          body = data.body;
        }
        if (typeof data.url === "string" && data.url.trim()) {
          targetUrl = data.url;
        }
        if (typeof data.tag === "string" && data.tag.trim()) {
          tag = data.tag;
        }
      }
    } catch {
      const text = event.data.text();
      if (text && text.trim()) {
        body = text;
      }
    }
  }

  const options = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag,
    renotify: false,
    silent: false,
    data: { url: targetUrl || "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetPath =
    (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            client.focus();
            if ("navigate" in client && targetPath) {
              return client.navigate(targetPath);
            }
            return client;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetPath);
        }
        return undefined;
      })
  );
});
