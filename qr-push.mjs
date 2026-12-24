const providers = new Set([
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
  "api.push.apple.com",
]);
const b64 = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
const pack = (object) => b64(new TextEncoder().encode(JSON.stringify(object)));

export function pushEndpoint(value) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      providers.has(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.hash &&
      !url.port
      ? url
      : null;
  } catch {
    return null;
  }
}

export class QrPush {
  constructor(storage, sql) {
    this.storage = storage;
    this.sql = sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS push_devices (endpoint TEXT PRIMARY KEY, added INTEGER NOT NULL)",
    );
  }

  async getIdentity() {
    let identity = await this.storage.get("qr-vapid-v1");
    if (!identity) {
      const keys = await crypto.subtle.generateKey(
        { name: "ECDSA", namedCurve: "P-256" },
        true,
        ["sign", "verify"],
      );
      identity = {
        key: b64(
          new Uint8Array(await crypto.subtle.exportKey("raw", keys.publicKey)),
        ),
        privateKey: await crypto.subtle.exportKey("jwk", keys.privateKey),
      };
      await this.storage.put("qr-vapid-v1", identity);
    }
    return identity;
  }

  identity() {
    if (!this.identityPromise) {
      this.identityPromise = this.getIdentity().catch((error) => {
        this.identityPromise = null;
        throw error;
      });
    }
    return this.identityPromise;
  }

  register(endpoint) {
    const url = pushEndpoint(endpoint);
    if (!url) return false;
    this.sql.exec(
      "INSERT OR REPLACE INTO push_devices VALUES (?,?)",
      url.href,
      Date.now(),
    );
    this.sql.exec(
      "DELETE FROM push_devices WHERE endpoint IN (SELECT endpoint FROM push_devices ORDER BY added DESC LIMIT -1 OFFSET 60)",
    );
    return true;
  }

  async notify(origin) {
    const targets = this.sql
      .exec("SELECT endpoint FROM push_devices")
      .toArray();
    if (!targets.length) return;
    const identity = await this.identity();
    const key = await crypto.subtle.importKey(
      "jwk",
      identity.privateKey,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"],
    );
    await Promise.allSettled(
      targets.map(async ({ endpoint }) => {
        const url = pushEndpoint(endpoint);
        if (!url) return;
        const unsigned =
          pack({ typ: "JWT", alg: "ES256" }) +
          "." +
          pack({
            aud: url.origin,
            exp: Math.floor(Date.now() / 1000) + 3600,
            sub: origin,
          });
        const signature = await crypto.subtle.sign(
          { name: "ECDSA", hash: "SHA-256" },
          key,
          new TextEncoder().encode(unsigned),
        );
        const token = unsigned + "." + b64(new Uint8Array(signature));
        const result = await fetch(url, {
          method: "POST",
          headers: {
            TTL: "90",
            Urgency: "high",
            Topic: "bay-qr",
            Authorization: "vapid t=" + token + ", k=" + identity.key,
          },
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        });
        if (result.status === 404 || result.status === 410)
          this.sql.exec("DELETE FROM push_devices WHERE endpoint=?", endpoint);
      }),
    );
  }
}
