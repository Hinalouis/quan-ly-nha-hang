import { qrApi } from "./qr-orders.mjs";
export { QrOrders } from "./qr-orders.mjs";

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/qr/")) return qrApi(request, env);
    if (url.pathname !== "/api/image")
      return new Response("Not found", { status: 404 });
    if (
      request.headers.get("Origin") &&
      request.headers.get("Origin") !== url.origin
    )
      return json({ error: "Origin" }, 403);
    if (!/^(GET|POST)$/.test(request.method)) return json({}, 405);
    if (!/^[a-f0-9]{64}$/.test(request.headers.get("X-Bay-Request") || ""))
      return json({}, 400);
    if (
      request.method === "POST" &&
      !(
        Number(request.headers.get("content-length")) > 0 &&
        Number(request.headers.get("content-length")) <= 8192
      )
    )
      return json({}, 413);
    return env.IMAGES.get(env.IMAGES.idFromName("bay")).fetch(request);
  },
};
export class ImageQueue {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.ai = env.AI;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, created INTEGER, prompt TEXT, state TEXT, image TEXT)",
    );
  }
  async fetch(req) {
    const id = req.headers.get("X-Bay-Request");
    const body =
      req.method === "POST" ? await req.json().catch(() => null) : null;
    const job = this.sql
      .exec("SELECT state,image FROM jobs WHERE id=?", id)
      .toArray()[0];
    if (job) return json(job);
    if (req.method === "GET") return json({}, 404);
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 1500) return json({}, 400);
    const now = Date.now(),
      start = Math.floor((now + 25200000) / 86400000) * 86400000 - 25200000;
    if (
      this.sql
        .exec("SELECT COUNT(*) AS n FROM jobs WHERE created>=?", start)
        .one().n >= 10
    )
      return json(
        { error: "Hết lượt hôm nay. Thử lại sau 0h giờ Việt Nam." },
        429,
      );
    this.sql.exec(
      "INSERT INTO jobs VALUES(?,?,?,'queued',NULL)",
      id,
      now,
      prompt,
    );
    await this.storage.setAlarm(Date.now() + 100);
    return json({ state: "queued" }, 202);
  }
  async alarm() {
    const now = Date.now();
    this.sql.exec("DELETE FROM jobs WHERE created<=?", now - 86400000);
    this.sql.exec(
      "UPDATE jobs SET state='failed',prompt=NULL WHERE state='running'",
    );
    const next = this.sql
      .exec(
        "SELECT id,prompt FROM jobs WHERE state='queued' ORDER BY created LIMIT 1",
      )
      .toArray()[0];
    if (next) {
      this.sql.exec("UPDATE jobs SET state='running' WHERE id=?", next.id);
      await this.storage.setAlarm(Date.now() + 180000);
      try {
        const { image } = await this.ai.run(
          "@cf/black-forest-labs/flux-1-schnell",
          { prompt: next.prompt, steps: 4 },
        );
        if (!image || image.length > 1950000) throw Error("Unexpected image");
        this.sql.exec(
          "UPDATE jobs SET state='done',image=?,prompt=NULL WHERE id=?",
          image,
          next.id,
        );
      } catch (error) {
        console.error("Image request failed", error.name, error.status);
        this.sql.exec(
          "UPDATE jobs SET state='failed',prompt=NULL WHERE id=?",
          next.id,
        );
      }
    }
    const { first, waiting } = this.sql
      .exec(
        "SELECT MIN(created) AS first, SUM(state='queued') AS waiting FROM jobs",
      )
      .one();
    if (first)
      await this.storage.setAlarm(
        waiting ? Date.now() + 100 : first + 86400001,
      );
  }
}
