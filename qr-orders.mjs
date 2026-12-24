import catalog from "./marketing/poster-studio/menu/catalog.json" with { type: "json" };

const products = new Map(
  catalog.products.map((product) => [product.id, product]),
);
const tables = new Map(catalog.tables.map((table) => [table.id, table]));
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const uuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const integer = (value, min, max) =>
  Number.isInteger(value) && value >= min && value <= max;
export const receiptNumber = (number) => String(number).padStart(5, "0");

export function normalizeQrOrder(input) {
  const table = tables.get(input?.table);
  if (
    !table ||
    !uuid(input.key) ||
    !integer(input.guests, 1, table.seats) ||
    !Array.isArray(input.seats) ||
    input.seats.length !== input.guests ||
    new Set(input.seats).size !== input.guests ||
    !input.seats.every((seat) => integer(seat, 1, table.seats)) ||
    !Array.isArray(input.items) ||
    !integer(input.items.length, 1, 30)
  )
    return null;
  const items = [],
    seen = new Set();
  for (const item of input.items) {
    const product = products.get(item?.id);
    if (!product || seen.has(item.id) || !integer(item.qty, 1, 20)) return null;
    seen.add(item.id);
    items.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      qty: item.qty,
    });
  }
  return {
    tableId: table.id,
    seats: [...input.seats].sort((a, b) => a - b),
    guests: input.guests,
    items,
  };
}

export async function qrApi(request, env) {
  const url = new URL(request.url);
  if (
    request.headers.has("Origin") &&
    request.headers.get("Origin") !== url.origin
  )
    return json({}, 403);
  const method = request.method,
    path = url.pathname;
  const customer = method === "POST" && path === "/api/qr/order";
  const staff =
    (method === "GET" && path === "/api/qr/inbox") ||
    (method === "POST" && ["/api/qr/accept", "/api/qr/dismiss"].includes(path));
  if (!customer && !staff) return json({}, 404);
  if (staff) {
    const key = request.headers
      .get("Authorization")
      ?.match(/^Bearer ([0-9a-f]{48})$/)?.[1];
    if (!key || !env.QR_STAFF_HASH) return json({}, 401);
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(key),
    );
    const hash = Uint8Array.from(env.QR_STAFF_HASH.match(/../g), (pair) =>
      Number.parseInt(pair, 16),
    );
    if (hash.length !== 32 || !crypto.subtle.timingSafeEqual(digest, hash))
      return json({}, 401);
  }
  if (method === "POST") {
    const length = Number(request.headers.get("Content-Length"));
    if (!integer(length, 1, 8192)) return json({}, 413);
  }
  return env.QR_ORDERS.get(env.QR_ORDERS.idFromName("the-bay")).fetch(request);
}

export class QrOrders {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS tickets (
      number INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT UNIQUE NOT NULL,
      created INTEGER NOT NULL, source TEXT NOT NULL, data TEXT NOT NULL,
      phase TEXT NOT NULL DEFAULT 'pending', device TEXT
    )`);
  }

  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/api/qr/inbox") {
      const device = request.headers.get("X-Bay-Device");
      if (!uuid(device)) return json({}, 400);
      return json(
        this.sql
          .exec(
            "SELECT number, created, data, phase FROM tickets WHERE phase='pending' OR (phase='accepted' AND device=? AND created>?) ORDER BY number DESC LIMIT 200",
            device,
            Date.now() - 86400000,
          )
          .toArray()
          .map((row) => ({
            ...JSON.parse(row.data),
            code: receiptNumber(row.number),
            created: row.created,
            phase: row.phase,
          })),
      );
    }
    const input = await request.json().catch(() => null);
    if (path === "/api/qr/order") {
      const order = normalizeQrOrder(input);
      if (!order) return json({}, 400);
      const payload = JSON.stringify(order);
      const previous = this.sql
        .exec("SELECT number,data FROM tickets WHERE key=?", input.key)
        .toArray()[0];
      if (previous)
        return previous.data === payload
          ? json({ code: receiptNumber(previous.number) })
          : json({}, 409);
      const now = Date.now();
      const source = request.headers.get("CF-Connecting-IP") || "local";
      if (
        this.sql
          .exec(
            "SELECT COUNT(*) AS n FROM tickets WHERE source=? AND created>?",
            source,
            now - 60000,
          )
          .one().n >= 8
      )
        return json({}, 429);
      const result = this.sql
        .exec(
          "INSERT INTO tickets (key,created,source,data) VALUES (?,?,?,?) RETURNING number",
          input.key,
          now,
          source,
          payload,
        )
        .one();
      return json({ code: receiptNumber(result.number) }, 201);
    }
    if (!input || !/^\d{5,12}$/.test(input.code) || !uuid(input.device))
      return json({}, 400);
    const number = Number(input.code);
    const next = path === "/api/qr/accept" ? "accepted" : "dismissed";
    const result = this.sql
      .exec(
        "UPDATE tickets SET phase=?,device=? WHERE number=? AND (phase='pending' OR (phase=? AND device=?)) RETURNING data,created",
        next,
        input.device,
        number,
        next,
        input.device,
      )
      .toArray()[0];
    return result
      ? json({
          ...JSON.parse(result.data),
          created: result.created,
          code: input.code,
        })
      : json({}, 409);
  }
}
