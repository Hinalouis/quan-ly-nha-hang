import floorPlan from "./marketing/poster-studio/menu/floor-plan.json" with { type: "json" };
import {
  planTables,
  floorLabel,
} from "./marketing/poster-studio/menu/plan-data.mjs";
import { QrPush } from "./qr-push.mjs";
import catalog from "./marketing/poster-studio/menu/catalog.json" with { type: "json" };

const products = new Map(
  catalog.products.map((product) => [product.id, product]),
);
const tables = new Map(planTables(floorPlan).map((table) => [table.id, table]));
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const uuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const integer = (value, min, max) =>
  Number.isInteger(value) && value >= min && value <= max;
export const receiptNumber = (number) => String(number).padStart(5, "0");

const counterId = "counter-pickup";
const counterLabel = "Quầy · Chưa chọn bàn";

function normalizeSeat(input) {
  if (!integer(input?.guests, 1, 9999)) return null;
  const requested = input.positions ?? [
    { table: input.table, seats: input.seats },
  ];
  if (!Array.isArray(requested) || !integer(requested.length, 1, tables.size))
    return null;
  const positions = [],
    seen = new Set();
  for (const place of requested) {
    const table = tables.get(place?.table);
    if (
      !table ||
      seen.has(table.id) ||
      !Array.isArray(place.seats) ||
      new Set(place.seats).size !== place.seats.length ||
      !place.seats.every((seat) => integer(seat, 1, table.seats.length))
    )
      return null;
    seen.add(table.id);
    positions.push({
      tableId: table.id,
      tableLabel: floorLabel(table),
      seats: [...place.seats].sort((a, b) => a - b),
    });
  }
  return { ...positions[0], guests: input.guests, positions };
}

function placesMatch(next, previous) {
  if (next.guests !== previous.guests) return false;
  const a = next.positions || [next],
    b = previous.positions || [previous];
  return (
    a.length === b.length &&
    a.every(
      (place, i) =>
        place.tableId === b[i].tableId &&
        place.seats.length === b[i].seats.length &&
        place.seats.every((seat, k) => seat === b[i].seats[k]),
    )
  );
}

function replayPosition(input, previous) {
  // Match stored orders even if the restaurant layout was edited after checkout.
  const positions = input.positions ?? [
    { table: input.table, seats: input.seats },
  ];
  if (
    !Array.isArray(positions) ||
    positions.some((place) => !Array.isArray(place?.seats))
  )
    return false;
  return placesMatch(
    {
      guests: input.guests,
      positions: positions.map((place) => ({
        tableId: place.table,
        seats: [...place.seats].sort((a, b) => a - b),
      })),
    },
    previous,
  );
}

export function normalizeQrOrder(input) {
  if (
    !uuid(input?.key) ||
    !Array.isArray(input.items) ||
    !integer(input.items.length, 1, 30)
  )
    return null;
  const counter =
    input.table === counterId &&
    integer(input.guests, 0, 9999) &&
    Array.isArray(input.seats) &&
    !input.seats.length;
  const place = counter
    ? {
        tableId: counterId,
        tableLabel: counterLabel,
        seats: [],
        guests: input.guests,
        counterGuests: input.guests,
        awaitingSeat: true,
        startedAtCounter: true,
      }
    : normalizeSeat(input);
  if (!place) return null;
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
  return { ...place, items };
}

export function qrOrderMatches(input, previous) {
  if (previous.startedAtCounter)
    previous = {
      tableId: counterId,
      seats: [],
      guests: previous.counterGuests ?? 0,
      items: previous.items,
    };
  return (
    Array.isArray(input?.items) &&
    input.items.length === previous.items.length &&
    replayPosition(input, previous) &&
    input.items.every(
      (item, i) =>
        item?.id === previous.items[i].productId &&
        item?.qty === previous.items[i].qty,
    )
  );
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
  const readable = [
    "/api/qr/inbox",
    "/api/qr/live",
    "/api/qr/push-key",
    "/api/qr/manager",
  ];
  const writable = [
    "/api/qr/order",
    "/api/qr/seat",
    "/api/qr/subscribe",
    "/api/qr/manager/unlock",
    "/api/qr/manager/lock",
  ];
  if (
    !(method === "GET" && readable.includes(path)) &&
    !(method === "POST" && writable.includes(path))
  )
    return json({}, 404);
  if (path === "/api/qr/manager/unlock") {
    const key = request.headers
      .get("Authorization")
      ?.match(/^Bearer ([0-9a-f]{48})$/)?.[1];
    if (!key || !/^[0-9a-f]{64}$/.test(env.QR_MANAGER_HASH ?? ""))
      return json({}, 401);
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(key),
    );
    const hash = Uint8Array.from(env.QR_MANAGER_HASH.match(/../g), (pair) =>
      Number.parseInt(pair, 16),
    );
    if (!crypto.subtle.timingSafeEqual(digest, hash)) return json({}, 401);
  }
  if (method === "POST" && !path.startsWith("/api/qr/manager/")) {
    const length = Number(request.headers.get("Content-Length"));
    if (!integer(length, 1, 8192)) return json({}, 413);
  }
  return env.QR_ORDERS.get(env.QR_ORDERS.idFromName("the-bay")).fetch(request);
}

export class QrOrders {
  constructor(ctx) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    this.push = new QrPush(ctx.storage, this.sql);
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS manager_sessions (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)",
    );
    this.sql.exec(`CREATE TABLE IF NOT EXISTS tickets (
      number INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT UNIQUE NOT NULL,
      created INTEGER NOT NULL, source TEXT NOT NULL, data TEXT NOT NULL,
      phase TEXT NOT NULL DEFAULT 'pending', device TEXT
    )`);
  }

  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/qr/manager")) return this.manager(request, path);
    if (path === "/api/qr/live") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
        return json({}, 426);
      const { 0: client, 1: server } = new WebSocketPair();
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (path === "/api/qr/push-key")
      return json({ key: (await this.push.identity()).key });
    if (path === "/api/qr/inbox") {
      const device = request.headers.get("X-Bay-Device");
      return json(
        this.sql
          .exec(
            "SELECT number, created, data FROM tickets WHERE created>? AND (phase='pending' OR (phase='accepted' AND device=?)) ORDER BY number DESC LIMIT 200",
            Date.now() - 86400000,
            uuid(device) ? device : "",
          )
          .toArray()
          .map((row) => ({
            ...JSON.parse(row.data),
            code: receiptNumber(row.number),
            created: row.created,
          })),
      );
    }
    const input = await request.json().catch(() => null);
    if (path === "/api/qr/subscribe")
      return this.push.register(input?.endpoint)
        ? json({ ok: true })
        : json({}, 400);
    if (path === "/api/qr/seat") return this.assignSeat(input);
    if (path === "/api/qr/order") {
      if (!uuid(input?.key)) return json({}, 400);
      const previous = this.sql
        .exec("SELECT number,data FROM tickets WHERE key=?", input.key)
        .toArray()[0];
      if (previous)
        return qrOrderMatches(input, JSON.parse(previous.data))
          ? json({ code: receiptNumber(previous.number) })
          : json({}, 409);
      const order = normalizeQrOrder(input);
      if (!order) return json({}, 400);
      const payload = JSON.stringify(order);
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
      const code = receiptNumber(result.number);
      this.broadcast({ code, tableId: order.tableId });
      if (this.ctx.waitUntil)
        this.ctx.waitUntil(this.push.notify(new URL(request.url).origin));
      return json({ code }, 201);
    }
    return json({}, 404);
  }

  broadcast(update) {
    for (const socket of this.ctx.getWebSockets?.() ?? []) {
      try {
        socket.send(JSON.stringify(update));
      } catch {}
    }
  }

  assignSeat(input) {
    const position = normalizeSeat(input);
    if (!uuid(input?.key) || !position) return json({}, 400);
    const record = this.sql
      .exec(
        "SELECT number,data FROM tickets WHERE key=? AND created>? AND phase!='dismissed'",
        input.key,
        Date.now() - 86400000,
      )
      .toArray()[0];
    if (!record) return json({}, 404);
    const previous = JSON.parse(record.data);
    const code = receiptNumber(record.number);
    if (!previous.startedAtCounter) return json({}, 409);
    if (!previous.awaitingSeat) {
      return placesMatch(position, previous) ? json({ code }) : json({}, 409);
    }
    const updated = { ...previous, ...position, awaitingSeat: false };
    this.sql.exec(
      "UPDATE tickets SET data=? WHERE number=?",
      JSON.stringify(updated),
      record.number,
    );
    this.broadcast({ code, tableId: position.tableId, seatAssigned: true });
    return json({ code });
  }

  manager(request, path) {
    const now = Date.now();
    const cookie = request.headers
      .get("Cookie")
      ?.match(/(?:^|;\s*)bay_manager=([0-9a-f-]{36})(?:;|$)/)?.[1];
    this.sql.exec("DELETE FROM manager_sessions WHERE expires<=?", now);
    if (path.endsWith("/unlock")) {
      const session = crypto.randomUUID();
      this.sql.exec(
        "INSERT INTO manager_sessions VALUES (?,?)",
        session,
        now + 14400000,
      );
      return new Response(null, {
        status: 204,
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie":
            "bay_manager=" +
            session +
            "; Path=/api/qr/manager; Secure; HttpOnly; SameSite=Strict; Max-Age=14400",
        },
      });
    }
    if (path.endsWith("/lock")) {
      if (cookie)
        this.sql.exec("DELETE FROM manager_sessions WHERE id=?", cookie);
      return new Response(null, {
        status: 204,
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie":
            "bay_manager=; Path=/api/qr/manager; Secure; HttpOnly; SameSite=Strict; Max-Age=0",
        },
      });
    }
    return cookie &&
      this.sql
        .exec("SELECT id FROM manager_sessions WHERE id=?", cookie)
        .toArray().length
      ? json({ unlocked: true })
      : json({}, 401);
  }
}
