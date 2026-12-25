(function () {
  "use strict";
  const K = window.BayKit,
    $ = (id) => document.getElementById(id),
    esc = K.esc,
    clone = K.clone;
  let state = K.template("gala"),
    built = {},
    custom = {},
    selected = null,
    tab = "templates",
    category = "all",
    history = [],
    future = [],
    db = null,
    saveTimer,
    toaster,
    drag = null,
    propEdit = null,
    uploadTarget = null,
    loaded = false,
    thumbs = new Map(),
    personal = [],
    favs = new Set(),
    favoritesOnly = false,
    search = "",
    insertIntoFrame = true;
  const params = new URLSearchParams(location.search),
    weekParam = params.get("week");
  const tabs = [
    ["templates", "Mẫu khung"],
    ["stickers", "Sticker"],
    ["backgrounds", "Nền"],
    ["personal", "Kho riêng"],
    ["content", "Nội dung"],
    ["layers", "Các lớp"],
  ];
  const logos = () =>
    Object.keys(built)
      .filter((k) => k.startsWith("logo_"))
      .map((k) => ({
        id: k,
        name:
          k === "logo_bay"
            ? "The BAY"
            : k
                .slice(5)
                .replace(/_/g, " ")
                .replace(/\b\w/g, (x) => x.toUpperCase()),
        group: k === "logo_bay" ? "general" : "sports",
      }));
  const assets = () => ({
    ...built,
    ...Object.fromEntries(personal.map((a) => [a.id, a.src])),
    ...custom,
  });
  const match = (a) => {
    const clean = (v) =>
      String(v || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .toLowerCase();
    return (
      !search ||
      clean([a.name, a.sub, a.group, a.id].join(" ")).includes(clean(search))
    );
  };
  const inCategory = (a) => category === "all" || a.group === category;
  const pick = () => state.layers.find((l) => l.id === selected) || null;
  const dims = () => K.FORMATS[state.format] || K.FORMATS.portrait;
  function notify(text) {
    $("toast").textContent = text;
    $("toast").classList.remove("hidden");
    clearTimeout(toaster);
    toaster = setTimeout(() => $("toast").classList.add("hidden"), 2900);
  }
  function openDb() {
    return new Promise((resolve) => {
      try {
        let req = indexedDB.open("TheBayPosterStudio", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("records");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }
  function getDb(key) {
    if (!db) {
      try {
        return Promise.resolve(
          JSON.parse(localStorage.getItem("bay-v2-" + key) || "null"),
        );
      } catch (e) {
        return Promise.resolve(null);
      }
    }
    return new Promise((resolve) => {
      let r = db
        .transaction("records", "readonly")
        .objectStore("records")
        .get(key);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(null);
    });
  }
  function putDb(key, value) {
    if (!db) {
      try {
        localStorage.setItem("bay-v2-" + key, JSON.stringify(value));
        return Promise.resolve(true);
      } catch (e) {
        return Promise.resolve(false);
      }
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("records", "readwrite");
        tx.objectStore("records").put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onabort = tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }
  function persist() {
    if (!loaded) return;
    $("save-status").textContent = "Đang lưu bản nháp…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      $("save-status").textContent = (await putDb("kit-draft", {
        state: clone(state),
        assets: custom,
      }))
        ? "Đã lưu bản nháp trên thiết bị"
        : "Chưa lưu · hãy xuất JSON";
    }, 300);
  }
  function record() {
    history.push(clone(state));
    if (history.length > 35) history.shift();
    future = [];
    propEdit = null;
    updateHistory();
  }
  function updateHistory() {
    $("undo").disabled = !history.length;
    $("redo").disabled = !future.length;
  }
  function mutate(fn, { library = false, props = true } = {}) {
    record();
    fn();
    renderCanvas();
    if (props) renderProps();
    if (library || tab === "layers") renderLibrary();
    persist();
  }
  function undo() {
    if (!history.length) return;
    future.push(clone(state));
    state = history.pop();
    if (!pick()) selected = null;
    renderAll();
    persist();
  }
  function redo() {
    if (!future.length) return;
    history.push(clone(state));
    state = future.pop();
    if (!pick()) selected = null;
    renderAll();
    persist();
  }
  function select(id) {
    selected = id || null;
    renderCanvas();
    renderProps();
    if (["layers", "stickers", "personal"].includes(tab)) renderLibrary();
  }
  function normalizeFormat(newFormat) {
    const old = dims(),
      next = K.FORMATS[newFormat];
    if (!next) return;
    const ratio = next[1] / old[1];
    for (const l of state.layers) {
      l.y *= ratio;
      l.h *= ratio;
    }
    state.format = newFormat;
  }
  function add(l) {
    mutate(
      () => {
        if (state.layers.length >= 80) {
          notify("Tối đa 80 lớp.");
          return;
        }
        state.layers.push(l);
        selected = l.id;
      },
      { library: tab === "layers" },
    );
  }
  function addAsset(key, name) {
    const [w, h] = dims();
    const saved = personal.find((a) => a.id === key);
    if (saved) custom[key] = saved.src;
    const frame = pick();
    if (
      insertIntoFrame &&
      ["stickers", "personal"].includes(tab) &&
      frame?.type === "image" &&
      frame.frame
    ) {
      mutate(
        () => {
          frame.asset = key;
          if (key.startsWith("logo_") || key.startsWith("stk_"))
            frame.fit = "contain";
        },
        { library: true },
      );
      notify("Đã chèn " + name + " vào khung.");
      return;
    }
    const size = saved
      ? Math.min(560, Math.max(220, saved.width || 300))
      : key.startsWith("logo_")
        ? 170
        : 240;
    const height = saved
      ? Math.min(680, (size * (saved.height || size)) / (saved.width || size))
      : size;
    add(
      K.art(
        name || "Sticker",
        key,
        (w - size) / 2,
        (h - height) / 2,
        size,
        height,
      ),
    );
    notify("Đã thêm " + name + ".");
  }
  function blankState() {
    return {
      title: "Thiết kế mới",
      format: state.format,
      weekStart: state.weekStart || K.upcoming(),
      background: { asset: "", color: "#102546", overlay: 0 },
      layers: [],
    };
  }
  function applyTemplate(id, frameOnly = false) {
    const t = K.template(id);
    const week = state.weekStart || K.upcoming(),
      format = state.format;
    mutate(
      () => {
        if (!frameOnly) {
          state = t;
          state.weekStart = week;
          normalizeFormat(format);
          selected = null;
        } else {
          const ratio = dims()[1] / 1350;
          const deco = t.layers
            .filter(
              (l) =>
                l.type === "shape" ||
                (l.type === "image" && !l.frame && l.asset?.startsWith("stk_")),
            )
            .map((l) => ({
              ...l,
              id: K.uid(),
              y: l.y * ratio,
              h: l.h * ratio,
            }));
          state.background = clone(t.background);
          state.layers = [
            ...deco.slice(0, Math.max(0, 80 - state.layers.length)),
            ...state.layers,
          ];
          selected = null;
        }
      },
      { library: true },
    );
    notify(
      frameOnly
        ? "Đã ghép nền và khung, nội dung được giữ lại."
        : "Đã mở mẫu. Thay mọi nội dung theo ý bạn.",
    );
  }
  function renderCanvas() {
    const [w, h] = dims();
    $("poster").style.setProperty("--ratio", w / h);
    $("poster").innerHTML = K.svg(state, assets(), { editor: true, selected });
    $("format").value = state.format;
    $("size-label").textContent = w + " × " + h;
    if (document.activeElement !== $("design-title"))
      $("design-title").value = state.title;
    updateHistory();
  }
  function filters() {
    return (
      '<div class="filters">' +
      K.categories
        .map(
          ([k, v]) =>
            '<button class="filter ' +
            (k === category ? "active" : "") +
            '" data-filter="' +
            k +
            '">' +
            esc(v) +
            "</button>",
        )
        .join("") +
      "</div>"
    );
  }
  function thumb(t) {
    if (!thumbs.has(t.id)) {
      const text = K.svg(t.make(), built, { thumb: true });
      thumbs.set(
        t.id,
        URL.createObjectURL(
          new Blob([text], { type: "image/svg+xml;charset=utf-8" }),
        ),
      );
    }
    return thumbs.get(t.id);
  }
  function frameInsert() {
    return ["stickers", "personal"].includes(tab) &&
      pick()?.type === "image" &&
      pick()?.frame
      ? '<label class="insert-mode"><input type="checkbox" id="insert-frame" ' +
          (insertIntoFrame ? "checked" : "") +
          "> Chèn vào khung đang chọn</label>"
      : "";
  }
  function renderLibrary() {
    $("library-search").classList.toggle(
      "hidden",
      !["templates", "stickers", "backgrounds", "personal"].includes(tab),
    );
    $("fav-toggle").classList.toggle("hidden", tab !== "templates");
    $("fav-toggle").setAttribute("aria-pressed", String(favoritesOnly));
    $("fav-toggle").textContent = favoritesOnly ? "★" : "☆";
    $("library-tabs").innerHTML = tabs
      .map(
        ([id, label]) =>
          '<button class="library-tab ' +
          (tab === id ? "active" : "") +
          '" data-tab="' +
          id +
          '" role="tab" aria-selected="' +
          (tab === id) +
          '">' +
          label +
          "</button>",
      )
      .join("");
    let html = "";
    if (tab === "templates") {
      const items = K.makers.filter(
        (t) => inCategory(t) && match(t) && (!favoritesOnly || favs.has(t.id)),
      );
      html =
        '<div class="library-note">' +
        items.length +
        " / " +
        K.makers.length +
        " mẫu · Dùng cả mẫu hoặc chỉ lấy khung.</div>" +
        filters() +
        (items.length
          ? '<div class="template-grid">' +
            items
              .map(
                (t) =>
                  '<article class="template-card ' +
                  (state.templateId === t.id ? "active" : "") +
                  '"><div class="template-image-wrap"><button class="template-picture" data-template="' +
                  t.id +
                  '" aria-label="Dùng mẫu ' +
                  esc(t.name) +
                  '"><img loading="lazy" src="' +
                  thumb(t) +
                  '" alt="' +
                  esc(t.name) +
                  '"></button><button class="favorite-btn ' +
                  (favs.has(t.id) ? "saved" : "") +
                  '" data-favorite="' +
                  t.id +
                  '" aria-label="' +
                  (favs.has(t.id) ? "Bỏ yêu thích " : "Yêu thích ") +
                  esc(t.name) +
                  '" aria-pressed="' +
                  favs.has(t.id) +
                  '">' +
                  (favs.has(t.id) ? "★" : "☆") +
                  '</button></div><div class="template-body"><strong>' +
                  esc(t.name) +
                  "</strong><small>" +
                  esc(t.sub) +
                  '</small><div class="template-btns"><button class="button dark" data-template="' +
                  t.id +
                  '">Dùng mẫu</button><button class="button" data-frame="' +
                  t.id +
                  '">Chỉ lấy khung</button></div></div></article>',
              )
              .join("") +
            "</div>"
          : '<div class="info-box">Không có mẫu phù hợp. Thử đổi bộ lọc.</div>');
    } else if (tab === "stickers") {
      const st = K.stickers.filter(
          (x) => built[x.id] && inCategory(x) && match(x),
        ),
        lg = logos().filter((x) => inCategory(x) && match(x));
      html =
        '<p class="library-note">' +
        st.length +
        " sticker · " +
        lg.length +
        " logo. " +
        (pick()?.frame && insertIntoFrame
          ? "Nhấn hình để chèn vào khung."
          : "Nhấn hình để thêm một lớp.") +
        "</p>" +
        filters() +
        (st.length
          ? '<div class="asset-grid">' + st.map(assetCard).join("") + "</div>"
          : "") +
        (lg.length
          ? '<h3 class="section-label">Logo quán & câu lạc bộ</h3><div class="asset-grid logo-grid">' +
            lg.map(assetCard).join("") +
            "</div>"
          : "") +
        (!lg.length && !st.length
          ? '<div class="info-box">Không tìm thấy hình phù hợp.</div>'
          : "");
    } else if (tab === "backgrounds") {
      const items = K.backgrounds.filter(
        (b) => built[b.id] && inCategory(b) && match(b),
      );
      html =
        '<p class="library-note">Thay ảnh nền mà không đổi nội dung.</p>' +
        filters() +
        '<div class="background-grid">' +
        items
          .map(
            (b) =>
              '<button class="background-card ' +
              (state.background.asset === b.id ? "active" : "") +
              '" data-bg="' +
              b.id +
              '"><img loading="lazy" src="' +
              built[b.id] +
              '" alt=""><span>' +
              esc(b.name) +
              "</span></button>",
          )
          .join("") +
        '<button class="background-card" data-bg=""><span class="background-preview" style="background:' +
        K.color(state.background.color, "#102546") +
        '"></span><span>Nền trơn</span></button></div><div class="prop-actions"><button class="button" data-action="upload-bg">Tải nền riêng</button></div>';
    } else if (tab === "personal") {
      const items = personal.filter(match);
      html =
        '<button class="button dark wide" data-action="bank-upload">+ Thêm ảnh / sticker riêng</button><p class="library-note bank-note">Lưu logo, poster phim, ảnh đồ ăn hoặc sticker để dùng lại. Kho riêng lưu trên thiết bị này.</p>' +
        (items.length
          ? '<div class="personal-grid">' +
            items
              .map(
                (a) =>
                  '<article class="personal-card"><button class="asset-card" data-asset="' +
                  esc(a.id) +
                  '" data-name="' +
                  esc(a.name) +
                  '"><div class="asset-image"><img loading="lazy" src="' +
                  a.src +
                  '" alt=""></div><span>' +
                  esc(a.name) +
                  '</span></button><div class="personal-actions"><button data-bank-bg="' +
                  esc(a.id) +
                  '" class="button small">Làm nền</button><button data-bank-delete="' +
                  esc(a.id) +
                  '" title="Xóa khỏi kho riêng" aria-label="Xóa ' +
                  esc(a.name) +
                  ' khỏi kho riêng" class="button small danger">×</button></div></article>',
              )
              .join("") +
            "</div>"
          : '<div class="info-box">' +
            (personal.length
              ? "Không có ảnh phù hợp."
              : "Kho riêng đang trống. Hãy tải ảnh đầu tiên.") +
            "</div>");
    } else if (tab === "content") {
      html =
        '<p class="library-note">Thêm chữ, khung ảnh, hình hoặc logo theo nhu cầu.</p><div class="action-stack"><button class="button" data-add="title">+ Tiêu đề lớn</button><button class="button" data-add="text">+ Đoạn chữ</button><button class="button" data-add="photo">+ Tải ảnh</button><button class="button" data-add="frame">+ Khung ảnh trống</button><button class="button" data-add="shape">+ Hình chữ nhật</button><button class="button" data-add="ellipse">+ Hình tròn / badge</button><button class="button" data-asset="logo_bay" data-name="Logo The BAY">+ Logo The BAY</button></div>';
    } else {
      html =
        '<p class="library-note">Lớp trên cùng xuất hiện trước. Nhấn tên để chọn.</p><div class="layer-list">' +
        [...state.layers]
          .reverse()
          .map(
            (l) =>
              '<div class="layer-item ' +
              (selected === l.id ? "active" : "") +
              '"><span class="layer-label">' +
              (l.type === "text" ? "T" : l.type === "shape" ? "▢" : "▧") +
              '</span><button class="layer-name" data-select="' +
              esc(l.id) +
              '" title="' +
              esc(l.name) +
              '">' +
              esc(l.name || l.type) +
              '</button><button class="small-icon" data-hide="' +
              esc(l.id) +
              '" aria-label="' +
              (l.hidden ? "Hiện" : "Ẩn") +
              " " +
              esc(l.name) +
              '">' +
              (l.hidden ? "○" : "●") +
              '</button><button class="small-icon" data-lock="' +
              esc(l.id) +
              '" aria-label="' +
              (l.locked ? "Mở khóa " : "Khóa ") +
              esc(l.name) +
              '">' +
              (l.locked ? "🔒" : "🔓") +
              "</button></div>",
          )
          .join("") +
        "</div>" +
        (state.layers.length
          ? ""
          : '<div class="info-box">Chưa có lớp nào. Thêm nội dung từ kho.</div>');
    }
    $("library-contents").innerHTML = frameInsert() + html;
  }
  function assetCard(a) {
    return (
      '<button class="asset-card" data-asset="' +
      esc(a.id) +
      '" data-name="' +
      esc(a.name) +
      '"><div class="asset-image"><img src="' +
      built[a.id] +
      '" alt=""></div><span>' +
      esc(a.name) +
      "</span></button>"
    );
  }
  const field = (label, key, v, type = "text", extra = "") =>
    '<label class="field">' +
    esc(label) +
    '<input data-prop="' +
    esc(key) +
    '" type="' +
    type +
    '" value="' +
    esc(v ?? "") +
    '" ' +
    extra +
    "></label>";
  const selectField = (label, key, v, items) =>
    '<label class="field">' +
    esc(label) +
    '<select data-prop="' +
    key +
    '">' +
    items
      .map(
        ([val, name]) =>
          '<option value="' +
          esc(val) +
          '" ' +
          (String(v) === String(val) ? "selected" : "") +
          ">" +
          esc(name) +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const range = (label, key, v, min, max, step, show = "") =>
    '<div class="range-row"><label for="range-' +
    esc(key) +
    '">' +
    esc(label) +
    '</label><output id="show-' +
    esc(key) +
    '">' +
    esc(show || v) +
    '</output></div><input id="range-' +
    esc(key) +
    '" aria-label="' +
    esc(label) +
    '" type="range" data-prop="' +
    esc(key) +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    v +
    '">';
  function renderProps() {
    const l = pick(),
      [w, h] = dims();
    $("props-title").textContent = l ? "Chỉnh đối tượng" : "Nền & canvas";
    $("selected-kind").textContent = l
      ? l.type === "text"
        ? "Chữ"
        : l.type === "shape"
          ? "Hình / khung"
          : "Ảnh / sticker"
      : "";
    let html = "";
    if (!l) {
      html =
        '<div class="info-box">Chọn một đối tượng trên poster hoặc chọn từ tab Các lớp để chỉnh.</div>' +
        field(
          "Màu nền",
          "bg.color",
          K.color(state.background.color, "#102546"),
          "color",
        ) +
        range(
          "Độ phủ màu nền",
          "bg.overlay",
          state.background.overlay ?? 0,
          0,
          1,
          0.01,
          Math.round((state.background.overlay ?? 0) * 100) + "%",
        ) +
        '<button class="button wide" data-action="upload-bg">Tải ảnh nền</button>' +
        (state.background.asset
          ? '<button class="button wide" data-action="clear-bg">Bỏ ảnh nền</button>' +
            '<h3 class="prop-title">Căn chỉnh hình nền</h3>' +
            range("Phóng nền (%)", "bg.zoom", state.background.zoom ?? 100, 100, 200, 5, (state.background.zoom ?? 100) + "%") +
            '<div class="prop-actions"><button class="button small" data-action="pan-bg" data-direction="left">← Trái</button>' +
            '<button class="button small" data-action="pan-bg" data-direction="right">Phải →</button>' +
            '<button class="button small" data-action="pan-bg" data-direction="up">↑ Lên</button>' +
            '<button class="button small" data-action="pan-bg" data-direction="down">↓ Xuống</button></div>' +
            '<button class="button wide" data-action="reset-bg-position">Đặt lại vị trí nền</button>'
          : "") +
        '<h3 class="prop-title">Thông tin bản thiết kế</h3>' +
        field(
          "Tuần bắt đầu",
          "weekStart",
          state.weekStart || K.upcoming(),
          "date",
        ) +
        '<button class="button wide" data-action="clear-content">Xóa toàn bộ lớp chữ / ảnh</button>';
    } else {
      html += field("Tên lớp", "name", l.name || "", "text", 'maxlength="80"');
      if (l.type === "text") {
        html +=
          '<label class="field">Nội dung<textarea data-prop="text" maxlength="1600">' +
          esc(l.text || "") +
          "</textarea></label>" +
          selectField(
            "Font chữ",
            "font",
            l.font,
            K.allowedFonts.map((f) => [f, f]),
          ) +
          '<div class="row2">' +
          field(
            "Cỡ chữ",
            "size",
            Math.round(l.size || 45),
            "number",
            'min="10" max="210"',
          ) +
          field("Màu chữ", "fill", K.color(l.fill), "color") +
          "</div>" +
          selectField("Căn lề", "align", l.align, [
            ["left", "Trái"],
            ["center", "Giữa"],
            ["right", "Phải"],
          ]) +
          '<label class="check"><input type="checkbox" data-prop="bold" ' +
          (l.bold ? "checked" : "") +
          ">Chữ đậm</label>";
      }
      if (l.type === "image") {
        const src = K.srcFor(l.asset, assets());
        html +=
          (src
            ? '<img class="asset-thumb" src="' + src + '" alt="Ảnh của lớp">'
            : '<div class="info-box">Khung ảnh trống</div>') +
          '<button class="button wide" data-action="replace-image">' +
          (src ? "Thay ảnh" : "Tải ảnh vào khung") +
          "</button>" +
          (src
            ? '<button class="button wide" data-action="clear-image">Bỏ ảnh trong khung</button>'
            : "") +
          selectField("Cách căn ảnh", "fit", l.fit, [
            ["contain", "Hiện đủ hình"],
            ["cover", "Lấp đầy khung"],
          ]) +
          (l.frame
            ? '<button class="button wide" data-action="select-library">Chọn ảnh / logo trong kho</button>'
            : "") +
          (src
            ? '<div class="prop-actions"><button class="button" data-action="asset-download">Tải ảnh riêng</button><button class="button" data-action="asset-bank">Lưu vào kho riêng</button></div>'
            : "");
      }
      if (l.type === "shape") {
        html +=
          selectField("Hình dạng", "shape", l.shape, [
            ["rect", "Chữ nhật"],
            ["ellipse", "Oval / tròn"],
          ]) +
          field("Màu hình", "fill", K.color(l.fill, "#102546"), "color") +
          range(
            "Độ phủ màu",
            "fillOpacity",
            l.fillOpacity ?? 1,
            0,
            1,
            0.01,
            Math.round((l.fillOpacity ?? 1) * 100) + "%",
          );
      }
      if (l.type !== "text") {
        html +=
          '<div class="row2">' +
          field("Màu viền", "stroke", K.color(l.stroke, "#f6ce70"), "color") +
          field(
            "Viền (px)",
            "strokeWidth",
            Math.round(l.strokeWidth || 0),
            "number",
            'min="0" max="30"',
          ) +
          "</div>" +
          range("Bo góc", "radius", l.radius || 0, 0, 100, 1);
      }
      html +=
        '<div class="prop-title">Vị trí & kích thước</div><div class="row2">' +
        field("X", "x", Math.round(l.x), "number", 'step="1"') +
        field("Y", "y", Math.round(l.y), "number", 'step="1"') +
        field("Rộng", "w", Math.round(l.w), "number", 'min="20" max="2160"') +
        field("Cao", "h", Math.round(l.h), "number", 'min="20" max="2160"') +
        "</div>" +
        range(
          "Xoay",
          "rotation",
          l.rotation || 0,
          -180,
          180,
          1,
          Math.round(l.rotation || 0) + "°",
        ) +
        range(
          "Độ trong suốt",
          "opacity",
          l.opacity ?? 1,
          0,
          1,
          0.01,
          Math.round((l.opacity ?? 1) * 100) + "%",
        ) +
        '<div class="prop-title">Căn nhanh</div><div class="prop-actions"><button class="button" data-action="center-x">Giữa ngang</button><button class="button" data-action="center-y">Giữa dọc</button></div><div class="prop-title">Sắp xếp lớp</div><div class="prop-actions"><button class="button" data-action="lock">' +
        (l.locked ? "Mở khóa" : "Khóa lớp") +
        '</button><button class="button" data-action="front">Lên trên</button><button class="button" data-action="back">Xuống dưới</button><button class="button" data-action="duplicate">Nhân bản</button><button class="button danger" data-action="remove">Xóa lớp</button><button class="button" data-action="deselect">Bỏ chọn</button></div>';
    }
    $("properties").innerHTML = html;
  }
  function renderAll() {
    renderCanvas();
    renderLibrary();
    renderProps();
  }
  function changeProp(el, final = false) {
    const key = el.dataset.prop;
    if (!key) return;
    let value =
      el.type === "checkbox"
        ? el.checked
        : el.type === "number" || el.type === "range"
          ? Number(el.value)
          : el.value;
    let target = pick();
    if (!target && !key.startsWith("bg.") && key !== "weekStart") return;
    if (key === "weekStart") value = K.monday(value);
    if (["w", "h"].includes(key)) value = K.clamp(value, 20, 2500);
    if (key === "size") value = K.clamp(value, 10, 210);
    if (key === "strokeWidth") value = K.clamp(value, 0, 30);
    if (el.type === "number" && el.value === "") return;
    const old = key.startsWith("bg.")
      ? state.background[key.slice(3)]
      : key === "weekStart"
        ? state.weekStart
        : target[key];
    if (old === value) {
      if (final) propEdit = null;
      return;
    }
    const marker = (target?.id || "bg") + key;
    if (propEdit !== marker) {
      record();
      propEdit = marker;
    }
    if (key.startsWith("bg.")) state.background[key.slice(3)] = value;
    else if (key === "weekStart") state.weekStart = value;
    else target[key] = value;
    const show = $("show-" + key);
    if (show)
      show.textContent =
        key === "rotation"
          ? Math.round(value) + "°"
          : ["opacity", "fillOpacity", "bg.overlay"].includes(key)
            ? Math.round(value * 100) + "%"
            : key === "bg.zoom" ? Math.round(value) + "%" : Math.round(value);
    renderCanvas();
    if (final) {
      propEdit = null;
      if (tab === "layers") renderLibrary();
      if (key === "weekStart") renderProps();
    }
    persist();
  }
  function moveLayer(step) {
    const i = state.layers.findIndex((l) => l.id === selected);
    if (i < 0) return;
    const j = Math.max(0, Math.min(state.layers.length - 1, i + step));
    if (i === j) return;
    mutate(() => {
      const [l] = state.layers.splice(i, 1);
      state.layers.splice(j, 0, l);
    });
  }
  function requestUpload(target) {
    uploadTarget = target;
    $("upload-file").value = "";
    $("upload-file").click();
  }
  async function uploaded(file) {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      notify("Ảnh tối đa 12 MB.");
      return;
    }
    try {
      const source = await K.readData(file),
        im = new Image();
      im.src = source;
      await im.decode();
      const scale = Math.min(1, 1600 / Math.max(im.width, im.height)),
        c = document.createElement("canvas");
      c.width = Math.round(im.width * scale);
      c.height = Math.round(im.height * scale);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      const key = "user_" + K.uid();
      custom[key] = c.toDataURL("image/webp", 0.94);
      const [w, h] = dims();
      if (uploadTarget === "background") {
        mutate(() => {
          state.background.asset = key;
          state.background.overlay = 0;
          selected = null;
        });
      } else if (uploadTarget === "new") {
        const width = 520,
          height = Math.min(750, (width * im.height) / im.width);
        add(
          K.art(
            "Ảnh " + file.name.slice(0, 40),
            key,
            (w - width) / 2,
            (h - height) / 2,
            width,
            height,
            { fit: "contain" },
          ),
        );
      } else {
        const l = state.layers.find((x) => x.id === uploadTarget);
        if (l)
          mutate(() => {
            l.asset = key;
            l.frame = true;
            selected = l.id;
          });
      }
      notify("Đã tải ảnh.");
    } catch (e) {
      notify("Không đọc được ảnh.");
    }
  }
  $("upload-file").onchange = (e) => uploaded(e.target.files[0]);
  async function saveToBank(name, src, width, height) {
    if (personal.length >= 80) {
      notify("Kho riêng tối đa 80 ảnh.");
      return false;
    }
    if (personal.some((a) => a.src === src)) {
      notify("Ảnh đã có trong kho riêng.");
      return false;
    }
    const item = {
      id: "bank_" + K.uid(),
      name: String(name || "Ảnh riêng").slice(0, 80),
      src,
      width,
      height,
    };
    personal.push(item);
    if (!(await putDb("kit-personal", personal))) {
      personal.pop();
      notify("Kho thiết bị đã đầy.");
      return false;
    }
    if (tab === "personal") renderLibrary();
    notify("Đã thêm vào kho riêng.");
    return true;
  }
  $("bank-file").onchange = async (e) => {
    const files = [...e.target.files];
    let count = 0;
    for (const file of files) {
      if (file.size > 12 * 1024 * 1024) continue;
      try {
        const src = await K.readData(file),
          im = new Image();
        im.src = src;
        await im.decode();
        const scale = Math.min(1, 1600 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * scale);
        c.height = Math.round(im.height * scale);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        if (
          await saveToBank(
            file.name.replace(/\.[^.]+$/, ""),
            c.toDataURL("image/webp", 0.94),
            c.width,
            c.height,
          )
        )
          count++;
      } catch {}
    }
    notify(
      count
        ? "Đã thêm " + count + " ảnh vào kho riêng."
        : "Không có ảnh mới hợp lệ.",
    );
  };
  function addContent(type) {
    const [w, h] = dims(),
      cx = w / 2,
      cy = h / 2;
    switch (type) {
      case "title":
        add(
          K.txt("Tiêu đề", "YOUR TITLE", cx - 420, cy - 115, 840, 230, 110, {
            font: "Impact",
          }),
        );
        break;
      case "text":
        add(
          K.txt("Nội dung", "Add your text", cx - 330, cy - 80, 660, 160, 54),
        );
        break;
      case "photo":
        requestUpload("new");
        break;
      case "frame":
        add(K.photo("Khung ảnh", cx - 260, cy - 210, 520, 420));
        break;
      case "shape":
        add(K.box("Hình chữ nhật", cx - 270, cy - 130, 540, 260));
        break;
      case "ellipse":
        add(
          K.box("Badge tròn", cx - 125, cy - 125, 250, 250, {
            shape: "ellipse",
            fill: "#e7b84c",
            fillOpacity: 1,
          }),
        );
        break;
    }
  }
  document.addEventListener("click", async (e) => {
    let t = e.target.closest(
      "[data-tab],[data-filter],[data-template],[data-frame],[data-asset],[data-bg],[data-add],[data-select],[data-hide],[data-lock],[data-favorite],[data-bank-bg],[data-bank-delete],[data-action],[data-close],[data-download]",
    );
    if (!t) return;
    if (t.dataset.close) {
      $(t.dataset.close).close();
      return;
    }
    if (t.dataset.tab) {
      tab = t.dataset.tab;
      category = "all";
      search = "";
      $("asset-search").value = "";
      renderLibrary();
      return;
    }
    if (t.dataset.favorite) {
      const id = t.dataset.favorite;
      if (favs.has(id)) favs.delete(id);
      else favs.add(id);
      await putDb("kit-favorites", [...favs]);
      renderLibrary();
      return;
    }
    if (t.dataset.lock) {
      const l = state.layers.find((x) => x.id === t.dataset.lock);
      if (l) mutate(() => (l.locked = !l.locked), { library: true });
      return;
    }
    if (t.dataset.bankBg) {
      const a = personal.find((x) => x.id === t.dataset.bankBg);
      if (a) {
        custom[a.id] = a.src;
        mutate(
          () => {
            state.background.asset = a.id;
            state.background.overlay = 0;
          },
          { library: true },
        );
      }
      return;
    }
    if (t.dataset.bankDelete) {
      const a = personal.find((x) => x.id === t.dataset.bankDelete);
      if (
        a &&
        confirm(
          "Xóa ảnh này khỏi kho riêng? Bản poster đã dùng ảnh không bị ảnh hưởng.",
        )
      ) {
        if (
          state.background.asset === a.id ||
          state.layers.some((l) => l.asset === a.id)
        )
          custom[a.id] = a.src;
        personal = personal.filter((x) => x.id !== a.id);
        await putDb("kit-personal", personal);
        renderLibrary();
        persist();
      }
      return;
    }
    if (t.dataset.filter) {
      category = t.dataset.filter;
      renderLibrary();
      return;
    }
    if (t.dataset.template) {
      applyTemplate(t.dataset.template);
      return;
    }
    if (t.dataset.frame) {
      applyTemplate(t.dataset.frame, true);
      return;
    }
    if (t.dataset.asset) {
      if (assets()[t.dataset.asset]) addAsset(t.dataset.asset, t.dataset.name);
      return;
    }
    if ("bg" in t.dataset) {
      mutate(() => (state.background.asset = t.dataset.bg), { library: true });
      return;
    }
    if (t.dataset.add) {
      addContent(t.dataset.add);
      return;
    }
    if (t.dataset.select) {
      select(t.dataset.select);
      return;
    }
    if (t.dataset.hide) {
      const l = state.layers.find((x) => x.id === t.dataset.hide);
      if (l) mutate(() => (l.hidden = !l.hidden), { library: true });
      return;
    }
    if (t.dataset.download) {
      await exportFile(t.dataset.download);
      return;
    }
    const act = t.dataset.action,
      l = pick();
    if (act === "select-library") {
      tab = "stickers";
      category = "all";
      search = "";
      $("asset-search").value = "";
      insertIntoFrame = true;
      renderLibrary();
      notify("Chọn logo, sticker hoặc chuyển sang Kho riêng.");
    } else if (act === "bank-upload") {
      $("bank-file").value = "";
      $("bank-file").click();
    } else if (act === "center-x" && l)
      mutate(() => (l.x = (dims()[0] - l.w) / 2));
    else if (act === "center-y" && l)
      mutate(() => (l.y = (dims()[1] - l.h) / 2));
    else if (act === "lock" && l)
      mutate(
        () => {
          l.locked = !l.locked;
        },
        { library: true },
      );
    else if (act === "asset-download" && l) {
      const src = K.srcFor(l.asset, assets());
      if (src) {
        const b = await (await fetch(src)).blob();
        K.download(
          b,
          K.cleanName(l.name) +
            "." +
            (/png/.test(b.type) ? "png" : /jpeg/.test(b.type) ? "jpg" : "webp"),
        );
      }
    } else if (act === "asset-bank" && l) {
      const src = K.srcFor(l.asset, assets());
      if (src) await saveToBank(l.name, src, l.w, l.h);
    } else if (act === "upload-bg") requestUpload("background");
    else if (act === "clear-bg") mutate(() => (state.background.asset = ""));
    else if (act === "pan-bg") mutate(() => {
      const bg = state.background, dir = t.dataset.direction;
      bg.zoom = Math.max(125, Number(bg.zoom) || 100);
      bg.x = K.clamp((Number(bg.x ?? 50) || 0) + (dir === "left" ? 10 : dir === "right" ? -10 : 0), 0, 100);
      bg.y = K.clamp((Number(bg.y ?? 50) || 0) + (dir === "up" ? 10 : dir === "down" ? -10 : 0), 0, 100);
    });
    else if (act === "reset-bg-position") mutate(() => Object.assign(state.background, {zoom:100,x:50,y:50}));
    else if (act === "clear-content")
      mutate(
        () => {
          state.layers = state.layers.filter(
            (x) =>
              x.type === "shape" ||
              (x.type === "image" && x.asset?.startsWith("stk_")),
          );
          selected = null;
        },
        { library: true },
      );
    else if (act === "replace-image" && l) requestUpload(l.id);
    else if (act === "clear-image" && l)
      mutate(() => {
        l.asset = "";
        l.frame = true;
      });
    else if (act === "deselect") select(null);
    else if (act === "front") moveLayer(1);
    else if (act === "back") moveLayer(-1);
    else if (act === "duplicate" && l) {
      add({
        ...clone(l),
        id: K.uid(),
        name: l.name + " (bản sao)",
        x: l.x + 24,
        y: l.y + 24,
      });
    } else if (act === "remove" && l) {
      mutate(() => {
        state.layers = state.layers.filter((x) => x.id !== l.id);
        selected = null;
      });
    }
  });
  $("library-contents").addEventListener("change", (e) => {
    if (e.target.id === "insert-frame") insertIntoFrame = e.target.checked;
  });
  $("asset-search").addEventListener("input", (e) => {
    search = e.target.value.trim();
    renderLibrary();
  });
  $("fav-toggle").onclick = () => {
    favoritesOnly = !favoritesOnly;
    renderLibrary();
  };
  $("properties").addEventListener("input", (e) => {
    if (
      e.target.dataset.prop &&
      e.target.type !== "checkbox" &&
      e.target.tagName !== "SELECT"
    )
      changeProp(e.target);
  });
  $("properties").addEventListener("change", (e) => {
    if (e.target.dataset.prop) changeProp(e.target, true);
  });
  $("format").onchange = (e) => mutate(() => normalizeFormat(e.target.value));
  $("design-title").oninput = (e) => {
    if (propEdit !== "design-title") {
      record();
      propEdit = "design-title";
    }
    state.title = e.target.value;
    persist();
  };
  $("design-title").onchange = () => {
    propEdit = null;
  };
  $("undo").onclick = undo;
  $("redo").onclick = redo;
  $("blank").onclick = () =>
    mutate(
      () => {
        state = blankState();
        selected = null;
      },
      { library: true },
    );
  $("poster").addEventListener("pointerdown", (e) => {
    if (!loaded || e.button !== 0) return;
    const hit = e.target.closest("[data-layer]");
    if (!hit) {
      select(null);
      return;
    }
    const id = hit.dataset.layer,
      l = state.layers.find((x) => x.id === id);
    if (!l) return;
    e.preventDefault();
    selected = id;
    renderProps();
    if (l.locked) {
      renderCanvas();
      if (["layers", "stickers", "personal"].includes(tab)) renderLibrary();
      return;
    }
    const handle = e.target.closest("[data-resize]");
    const rect = $("poster").getBoundingClientRect(),
      [w, h] = dims();
    drag = {
      id,
      pointer: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: l.x,
      y: l.y,
      sx: w / rect.width,
      sy: h / rect.height,
      moved: false,
      resize: !!handle,
      w: l.w,
      h: l.h,
      rotation: ((l.rotation || 0) * Math.PI) / 180,
    };
    $("poster").setPointerCapture(e.pointerId);
    renderCanvas();
    if (["layers", "stickers", "personal"].includes(tab)) renderLibrary();
  });
  $("poster").addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const l = state.layers.find((x) => x.id === drag.id);
    if (!l) return;
    let dx = (e.clientX - drag.startX) * drag.sx,
      dy = (e.clientY - drag.startY) * drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    if (!drag.moved) {
      record();
      drag.moved = true;
    }
    const [w, h] = dims();
    if (drag.resize) {
      const a = drag.rotation,
        c = Math.cos(a),
        sn = Math.sin(a),
        localX = dx * c + dy * sn,
        localY = -dx * sn + dy * c;
      let nw = K.clamp(drag.w + localX, 24, 2160),
        nh = K.clamp(drag.h + localY, 24, 2500);
      if (e.shiftKey) {
        const scale = Math.max(0.05, Math.min(3, nw / drag.w));
        nw = drag.w * scale;
        nh = drag.h * scale;
      }
      const dw = nw - drag.w,
        dh = nh - drag.h;
      l.x = drag.x + (dw * c - dh * sn - dw) / 2;
      l.y = drag.y + (dw * sn + dh * c - dh) / 2;
      l.w = nw;
      l.h = nh;
    } else {
      l.x = K.clamp(drag.x + dx, -l.w * 0.8, w - l.w * 0.2);
      l.y = K.clamp(drag.y + dy, -l.h * 0.8, h - l.h * 0.2);
      if (Math.abs(l.x + l.w / 2 - w / 2) < 12) l.x = (w - l.w) / 2;
      if (Math.abs(l.y + l.h / 2 - h / 2) < 12) l.y = (h - l.h) / 2;
    }
    renderCanvas();
  });
  function endDrag() {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    renderProps();
    if (moved) persist();
  }
  $("poster").addEventListener("pointerup", endDrag);
  $("poster").addEventListener("pointercancel", endDrag);
  $("poster").addEventListener("lostpointercapture", endDrag);
  $("poster").addEventListener("dblclick", (e) => {
    const hit = e.target.closest("[data-layer]"),
      l = hit && state.layers.find((x) => x.id === hit.dataset.layer);
    if (!l || l.locked) return;
    select(l.id);
    if (l.type === "text") {
      const t = $("properties").querySelector("textarea");
      t?.focus();
      t?.select();
    } else if (l.type === "image") requestUpload(l.id);
  });
  document.addEventListener("keydown", (e) => {
    if (
      ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
      document.querySelector("dialog[open]")
    )
      return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
      return;
    }
    const l = pick();
    if (!l || l.locked) return;
    const n = e.shiftKey ? 10 : 2;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      mutate(() => {
        l.x += e.key === "ArrowLeft" ? -n : e.key === "ArrowRight" ? n : 0;
        l.y += e.key === "ArrowUp" ? -n : e.key === "ArrowDown" ? n : 0;
      });
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      mutate(() => {
        state.layers = state.layers.filter((x) => x.id !== l.id);
        selected = null;
      });
    }
  });
  $("preview").onclick = () => {
    $("preview-content").innerHTML = K.svg(state, assets());
    $("preview-dialog").showModal();
  };
  $("export").onclick = () => $("export-dialog").showModal();
  function packedAssets() {
    return Object.fromEntries(
      Object.entries(K.subset(state, assets())).map(([k, src]) => [k, { src }]),
    );
  }
  async function exportFile(type) {
    try {
      const base =
        "The_BAY_" + K.cleanName(state.title) + "_" + state.weekStart;
      if (type === "json") {
        K.download(
          new Blob(
            [
              JSON.stringify(
                {
                  version: 4,
                  mode: "design",
                  project: state,
                  assets: packedAssets(),
                },
                null,
                2,
              ),
            ],
            { type: "application/json" },
          ),
          base + ".json",
        );
        notify("Đã tải mẫu chỉnh sửa.");
      } else if (type === "svg") {
        K.download(
          new Blob([K.svg(state, assets())], {
            type: "image/svg+xml;charset=utf-8",
          }),
          base + ".svg",
        );
        notify("Đã xuất SVG.");
      } else {
        notify("Đang xuất ảnh…");
        if (type === "pdf") {
          const [w, h] = K.FORMATS[state.format];
          const doc = new jspdf.jsPDF({ unit: "pt", format: [w / 2, h / 2] });
          doc.addImage(
            new Uint8Array(
              await (await K.raster(state, assets(), "jpg")).arrayBuffer(),
            ),
            "JPEG",
            0,
            0,
            w / 2,
            h / 2,
          );
          doc.save(base + ".pdf");
        } else
          K.download(await K.raster(state, assets(), type), base + "." + type);
        notify("Đã xuất " + type.toUpperCase() + " HD.");
      }
    } catch (e) {
      notify("Không xuất được. Thử lưu JSON.");
    }
  }
  $("save").onclick = () => $("save-dialog").showModal();
  $("save-dialog").addEventListener("toggle", () => {});
  $("save").addEventListener("click", () => {
    $("save-name").value = state.title;
    $("save-week").value = state.weekStart || K.upcoming();
  });
  $("save-form").onsubmit = async (e) => {
    e.preventDefault();
    const name = $("save-name").value.trim(),
      week = K.monday($("save-week").value);
    if (!name) return;
    const button = $("save-confirm");
    button.disabled = true;
    button.textContent = "Đang lưu…";
    try {
      state.title = name;
      state.weekStart = week;
      const thumb = await K.readData(
        await K.raster(state, assets(), "webp", 340),
      );
      const p = {
        id: "design-" + K.uid(),
        name,
        mode: "design",
        weekStart: week,
        updated: Date.now(),
        state: clone(state),
        assets: packedAssets(),
        thumbnail: thumb,
        summary: "Thiết kế tự do · " + state.layers.length + " lớp",
      };
      let projects = await getDb("projects");
      if (!Array.isArray(projects)) projects = [];
      if (!(await putDb("projects", [...projects, p]))) throw Error();
      $("save-dialog").close();
      renderAll();
      persist();
      notify("Đã lưu vào kho tuần. Mở Kho poster tuần để xem.");
    } catch (e) {
      notify("Không lưu được, hãy xuất JSON.");
    } finally {
      button.disabled = false;
      button.textContent = "Lưu bản mới";
    }
  };
  $("import-file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      if (f.size > 35 * 1024 * 1024) throw Error();
      const payload = JSON.parse(await f.text()),
        s = payload.project || payload.state || payload;
      if (!K.valid(s)) throw Error();
      record();
      Object.assign(custom, K.archiveAssets(payload));
      state = clone(s);
      selected = null;
      renderAll();
      persist();
      $("export-dialog").close();
      notify("Đã mở thiết kế.");
    } catch (e) {
      notify("File thiết kế không hợp lệ.");
    } finally {
      e.target.value = "";
    }
  };
  (async () => {
    built = await K.loadAssets();
    $("brand").src = built.logo_bay || "";
    db = await openDb();
    const savedBank = await getDb("kit-personal"),
      savedFavs = await getDb("kit-favorites");
    personal = Array.isArray(savedBank)
      ? savedBank.filter((a) => a && K.safeSrc(a.src))
      : [];
    favs = new Set(Array.isArray(savedFavs) ? savedFavs : []);
    const projectId = params.get("project");
    if (projectId) {
      const list = await getDb("projects"),
        p =
          Array.isArray(list) &&
          list.find((x) => x.id === projectId && x.mode === "design");
      if (p && K.valid(p.state)) {
        state = clone(p.state);
        custom = K.archiveAssets(p);
        state.weekStart = p.weekStart || state.weekStart;
      } else notify("Không tìm thấy mẫu trên thiết bị này.");
    } else if (params.get("template")) {
      state = K.template(params.get("template"));
      state.weekStart = K.upcoming();
    } else {
      const prior = await getDb("kit-draft");
      if (K.valid(prior?.state)) {
        state = prior.state;
        custom = prior.assets || {};
      } else state.weekStart = K.upcoming();
    }
    if (weekParam && !projectId) state.weekStart = K.monday(weekParam);
    else if (!state.weekStart) state.weekStart = K.upcoming();
    loaded = true;
    renderAll();
    persist();
  })();
})();
