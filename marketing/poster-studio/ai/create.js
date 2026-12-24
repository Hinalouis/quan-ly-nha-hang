"use strict";
const $ = (id) => document.getElementById(id),
  draftKey = "bay-ai-v1",
  fields = ["prompt", "style", "background"];
const describe = () => ({
  text: $("prompt").value,
  style: $("style").value,
  bg: $("background").checked,
});
function saveDraft() {
  try {
    localStorage.setItem(draftKey, JSON.stringify(describe()));
    $("saved").textContent = "Đã tự lưu bản nháp trên thiết bị";
  } catch {
    $("saved").textContent = "Không lưu được bản nháp";
  }
}
function restore(item) {
  $("prompt").value = item.text;
  $("style").value = item.style;
  $("background").checked = item.bg;
}
try {
  const draft = JSON.parse(localStorage.getItem(draftKey));
  if (draft) restore(draft);
} catch {}
for (const id of fields) $(id).oninput = saveDraft;
let db,
  active = false;
const status = (text) => ($("status").textContent = text);
const id = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const open = indexedDB.open("BayAI", 1);
open.onupgradeneeded = () =>
  open.result.createObjectStore("jobs", { keyPath: "id" });
open.onerror = () =>
  status("Không mở được bộ nhớ. Hãy bật lưu dữ liệu trang web.");
function store(method, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      "jobs",
      method === "getAll" ? "readonly" : "readwrite",
    );
    const req = tx.objectStore("jobs")[method](value);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
function button(parent, title, fn) {
  const b = document.createElement("button");
  b.textContent = title;
  b.onclick = fn;
  parent.append(b);
}
function show(item) {
  $("actions").replaceChildren();
  $("mark").hidden = !!item.url;
  $("image").hidden = !item.url;
  if (!item.url) return;
  $("image").src = item.url;
  status("Ảnh đã tạo");
  button($("actions"), "Tải ảnh", () => {
    const a = document.createElement("a");
    a.href = item.url;
    a.download =
      "The-Bay-" +
      item.time +
      (item.url.includes("image/png") ? ".png" : ".jpg");
    a.click();
  });
  for (const [mode, name] of [
    ["sports", "Sports"],
    ["movie", "Movie Nights"],
    ["event", "Sự kiện"],
  ])
    button($("actions"), "Nền " + name, () => {
      try {
        sessionStorage.setItem(
          "bay-apply",
          JSON.stringify({ mode, url: item.url }),
        );
        location.assign("/?ai=apply");
      } catch {
        status("Không đủ bộ nhớ. Hãy tải ảnh về.");
      }
    });
}
async function draw() {
  const rows = (await store("getAll")).sort((a, b) => b.time - a.time);
  $("history").replaceChildren();
  for (const item of rows) {
    const card = document.createElement("article"),
      date = document.createElement("small"),
      p = document.createElement("p"),
      row = document.createElement("div");
    date.textContent =
      new Date(item.time).toLocaleString("vi-VN") +
      " · " +
      {
        idea: "Ý tưởng",
        pending: "Đang chờ",
        done: "Đã tạo",
        failed: "Chưa tạo được",
      }[item.state];
    p.textContent = item.text;
    row.className = "row";
    card.append(date, p);
    if (item.url) {
      const img = new Image();
      img.loading = "lazy";
      img.src = item.url;
      img.alt = "Ảnh đã lưu";
      card.append(img);
      button(row, "Xem ảnh", () => {
        show(item);
        $("preview").scrollIntoView();
      });
    }
    if (item.state === "pending") button(row, "Nhận ảnh", () => run(item));
    button(row, "Dùng lại", () => {
      restore(item);
      saveDraft();
      $("prompt").focus();
    });
    if (item.state !== "pending")
      button(row, "Xóa", async () => {
        if (confirm("Xóa mục này khỏi thiết bị?")) {
          await store("delete", item.id);
          draw();
        }
      });
    card.append(row);
    $("history").append(card);
  }
  if (!rows.length) $("history").textContent = "Chưa có mục nào.";
  return rows;
}
function create(state) {
  const item = { ...describe(), state, id: id(), time: Date.now() };
  if (!item.text.trim()) {
    $("prompt").focus();
    status("Nhập mô tả trước khi tiếp tục.");
    return;
  }
  saveDraft();
  return item;
}
$("save").onclick = async () => {
  const item = create("idea");
  if (!item || !db) return;
  try {
    await store("put", item);
    await draw();
    $("saved").textContent = "Đã lưu ý tưởng vào lịch sử";
  } catch {
    status("Không đủ bộ nhớ");
  }
};
$("request").onclick = () => {
  const item = create("pending");
  if (item) run(item, true);
};
async function run(item, send = false) {
  if (active) return;
  active = true;
  $("request").disabled = true;
  show({});
  status("Đang gửi yêu cầu…");
  try {
    if (send) {
      await store("put", item);
      await draw();
    }
    const prompt = [
      item.text,
      item.style,
      item.bg
        ? "Poster background, open central negative space, no words, no letters or logos."
        : "",
    ].join(" ");
    for (let n = 0; n < 60; n++) {
      const options = {
        headers: {
          "X-Bay-Request": item.id,
          "Content-Type": "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      };
      if (send && n === 0)
        Object.assign(options, {
          method: "POST",
          body: JSON.stringify({ prompt }),
        });
      const res = await fetch("/api/image", options);
      if (res.status >= 500) throw Error();
      const data = await res.json();
      if (!res.ok || data.state === "failed") {
        item.state = "failed";
        status(
          data.error ||
            (res.status === 404
              ? "Yêu cầu không còn trên máy chủ. Dùng lại mô tả để gửi mới."
              : "Không tạo được ảnh. Thử lại hoặc đổi mô tả."),
        );
        break;
      }
      if (data.state === "done") {
        item.url =
          "data:image/" +
          (data.image.startsWith("iVBOR") ? "png" : "jpeg") +
          ";base64," +
          data.image;
        item.state = "done";
        show(item);
        break;
      }
      status("Đang tạo ảnh… Bạn có thể quay lại trang này sau.");
      await new Promise((r) => setTimeout(r, 3000));
    }
    if (item.state === "pending")
      status("Ảnh đang chờ. Bấm Nhận ảnh trong lịch sử để kiểm tra lại.");
    await store("put", item);
    await draw();
  } catch (e) {
    status(
      e.name === "QuotaExceededError"
        ? "Bộ nhớ đầy. Tải ảnh về nếu đã có kết quả."
        : "Kết nối gián đoạn. Kiểm tra lịch sử và bấm Nhận ảnh.",
    );
  } finally {
    active = false;
    $("request").disabled = false;
  }
}
open.onsuccess = async () => {
  db = open.result;
  $("save").disabled = false;
  const rows = await draw();
  $("request").disabled = false;
  const pending = rows.find((x) => x.state === "pending");
  if (pending) run(pending);
  else if (rows.some((x) => x.url)) show(rows.find((x) => x.url));
};
