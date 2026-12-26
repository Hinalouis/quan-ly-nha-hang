(function () {
  "use strict";
  const R = window.BayRender,
    K = window.BayKit,
    teamCatalog = window.BAY_TEAM_CATALOG,
    baseAssets = { ...window.BAY_ASSETS },
    $ = (id) => document.getElementById(id),
    esc = R.esc,
    clone = R.clone;
  for (const team of teamCatalog.teams) {
    if (team.src) baseAssets[team.key] = team.src;
  }
  const catalogNames = new Map(
    teamCatalog.teams.map((team) => [team.key, team.name]),
  );
  // Keep the original poster intact and display two independently selectable photographic viewports.
  const originalArt = window.BAY_WEEKLY_ART;
  if (originalArt?.background)
    baseAssets.movie_cinema_newyear = originalArt.background;
  async function prepareArtwork() {
    if (!originalArt) return;
    try {
      const src = new Image();
      src.src = originalArt.original;
      await src.decode();
      for (const [name, crop] of Object.entries(originalArt.crops)) {
        const [x, y, w, h] = crop,
          c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(src, x, y, w, h, 0, 0, w, h);
        // The original stays untouched. Each isolated viewport can be replaced independently in the editor.
        baseAssets["movie_" + name] = c.toDataURL("image/webp", 0.94);
      }
    } catch (e) {
      console.warn("Movie artwork could not be loaded.", e);
    }
  }
  const modes = {
    sports: {
      label: "Sports",
      icon: "⚽",
      small: "Lịch thể thao",
      title: "Poster thể thao",
      intro:
        "Chọn những trận muốn chiếu. Cảnh báo thời lượng không tự bỏ trận.",
      tabs: [
        ["schedule", "Lịch thi đấu"],
        ["content", "Thông tin"],
        ["design", "Thiết kế"],
      ],
    },
    movie: {
      label: "Movie Night",
      icon: "🎬",
      small: "Lịch chiếu phim",
      title: "Poster Movie Night",
      intro: "Đổi lịch chiếu, tiêu đề phim và tải ảnh phim riêng.",
      tabs: [
        ["schedule", "Phim"],
        ["content", "Thông tin"],
        ["design", "Thiết kế"],
      ],
    },
    event: {
      label: "Event / Promo",
      icon: "✦",
      small: "Sự kiện, ưu đãi",
      title: "Poster sự kiện / ưu đãi",
      intro: "Tạo thông báo, chương trình hoặc ưu đãi cho quán.",
      tabs: [
        ["content", "Nội dung"],
        ["design", "Thiết kế"],
      ],
    },
  };
  const defaults = { sports: R.DEFAULT, movie: R.MOVIE, event: R.EVENT },
    tabs = { sports: "schedule", movie: "schedule", event: "content" };
  let mode = "sports",
    drafts = Object.fromEntries(
      Object.entries(defaults).map(([k, v]) => [
        k,
        { ...clone(v), format: "portrait" },
      ]),
    ),
    customAssets = {},
    projects = [],
    filter = "all",
    edit = null,
    toastTimer,
    saveTimer,
    db = null,
    lastEdit = null;
  let partMode = null, partSelected = "", partKeepRatio = true;
  const histories = { sports: [], movie: [], event: [] },
    redoes = { sports: [], movie: [], event: [] };
  const palettes = {
    newyear: {
      navy: "#081B3A",
      panel: "#FFF9ED",
      gold: "#F0C85A",
      ink: "#0B2143",
      label: "Năm mới",
    },
    christmas: {
      navy: "#17362B",
      panel: "#FFF6EA",
      gold: "#DCAA60",
      ink: "#16372B",
      label: "Giáng sinh",
    },
    tropical: {
      navy: "#084766",
      panel: "#F5FCF9",
      gold: "#F4C45D",
      ink: "#073A51",
      label: "Biển Mũi Né",
    },
    cinema: {
      navy: "#0C1935",
      panel: "#FFF9ED",
      gold: "#EBC353",
      ink: "#13213B",
      label: "Rạp chiếu",
    },
    night: {
      navy: "#211842",
      panel: "#F5EDFE",
      gold: "#EFA2DA",
      ink: "#261643",
      label: "Neon Night",
    },
    classic: {
      navy: "#12273B",
      panel: "#F4F7FA",
      gold: "#C4D9ED",
      ink: "#182F46",
      label: "Classic",
    },
  };
  palettes.classic = { ...palettes.newyear, label: "Classic Navy & Gold" };
  palettes.stadium = { ...palettes.newyear, label: "Stadium" };
  const names = {
    bay: "The BAY",
    south_africa: "South Africa",
    england: "England",
    man_city: "Man City",
    man_united: "Man United",
    adelaide_strikers: "Adelaide Strikers",
    brisbane_heat: "Brisbane Heat",
    bristol_city: "Bristol City",
    hobart_hurricanes: "Hobart Hurricanes",
    melbourne_stars: "Melbourne Stars",
    perth_scorchers: "Perth Scorchers",
    sydney_thunder: "Sydney Thunder",
    west_ham: "West Ham",
  };
  const S = () => drafts[mode],
    assets = () => ({
      ...baseAssets,
      ...Object.fromEntries(
        Object.entries(customAssets).map(([k, v]) => [k, v.src]),
      ),
    });
  const uid = () =>
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  function assetName(k) {
    return (
      customAssets[k]?.name ||
      catalogNames.get(k) ||
      names[k] ||
      String(k)
        .replace(/_/g, " ")
        .replace(/\b[a-z]/g, (l) => l.toUpperCase())
    );
  }
  function getLogo(k) {
    return k?.startsWith("data:image/") ? k : assets()[k] || "";
  }
  const seedWeek = "2026-12-28";
  const prepared = [
    {
      id: "weekly-sports-2026-12-28",
      mode: "sports",
      name: "Sports · Tuần Năm mới",
      weekStart: seedWeek,
      state: {
        ...R.referenceSports(),
        archiveWeek: seedWeek,
        format: "portrait",
      },
      summary: "Premier League · EFL · Big Bash League · Test Cricket",
      detail: "Man City – Tottenham · 23:30 · Chủ nhật 3/1, theo ảnh mẫu.",
      prepared: true,
    },
    {
      id: "weekly-movie-2026-12-28",
      mode: "movie",
      name: "Movie Night · New Year 2027",
      weekStart: seedWeek,
      state: { ...clone(R.MOVIE), archiveWeek: seedWeek, format: "portrait" },
      summary: "Ray Gunn · When Harry Met Sally…",
      detail: "Thứ Tư 30/12 · 7 PM & 9:30 PM · nền điện ảnh Năm mới.",
      original: "images/movie-week-2026-12-28.webp",
      originalDownload: "images/movie-week-2026-12-28.png",
      prepared: true,
    },
  ];
  prepared.push(...januaryPosters(R, teamCatalog));
  function vnDate() {
    const d = new Date(),
      parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Ho_Chi_Minh",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        })
          .formatToParts(d)
          .map((p) => [p.type, p.value]),
      );
    return parts.year + "-" + parts.month + "-" + parts.day;
  }
  function monday(v) {
    let d = new Date(v + "T12:00:00Z");
    if (isNaN(+d)) d = new Date(vnDate() + "T12:00:00Z");
    let offset = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - offset);
    return d.toISOString().slice(0, 10);
  }
  function addDays(v, n) {
    let d = new Date(v + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function upcomingWeek() {
    return addDays(monday(vnDate()), 7);
  }
  function dateLabel(v) {
    const d = new Date(v + "T12:00:00Z");
    return d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  function weekOf(p) {
    return (
      p.weekStart ||
      p.state?.archiveWeek ||
      monday(new Date(p.updated || Date.now()).toISOString().slice(0, 10))
    );
  }
  let archiveWeek = upcomingWeek(),
    view = "archive";
  function archiveEntries() {
    return [...prepared, ...projects];
  }
  function entryById(id) {
    return archiveEntries().find((x) => x.id === id);
  }
  function isOldSample(draft) {
    const comparable = clone(draft);
    if (!["classic", "newyear"].includes(comparable.theme)) return false;
    if (comparable.archiveWeek && comparable.archiveWeek !== seedWeek)
      return false;
    if (comparable.format && comparable.format !== "portrait") return false;
    delete comparable.archiveWeek;
    delete comparable.format;
    comparable.theme = R.DEFAULT.theme;
    const keys = Object.keys(R.DEFAULT);
    return (
      Object.keys(comparable).length === keys.length &&
      keys.every(
        (key) =>
          JSON.stringify(comparable[key]) === JSON.stringify(R.DEFAULT[key]),
      )
    );
  }
  function setView(v) {
    view = v;
    document.body.classList.toggle("archive-view", v === "archive");
    $("archive").classList.toggle("hidden", v !== "archive");
    $("editor-view").classList.toggle("hidden", v !== "editor");
    $("archive-nav").classList.toggle("active", v === "archive");
    $("editor-nav").classList.toggle("active", v === "editor");
    $("archive-nav").setAttribute("aria-pressed", String(v === "archive"));
    $("editor-nav").setAttribute("aria-pressed", String(v === "editor"));
    if (v === "archive") {
      document
        .querySelectorAll(".chosen")
        .forEach((b) => b.classList.remove("chosen"));
      renderArchive();
    } else render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function archiveCard(p) {
    const k =
        p.mode === "design" ? "Thiết kế tự do" : modes[p.mode]?.label || p.mode,
      a = {
        ...assets(),
        ...Object.fromEntries(
          Object.entries(p.assets || {}).map(([key, v]) => [key, v.src]),
        ),
      };
    const art =
      p.mode === "design"
        ? K.safeSrc(p.thumbnail)
          ? '<img src="' + esc(p.thumbnail) + '" alt="' + esc(p.name) + '">'
          : K.svg(p.state, K.archiveAssets(p))
        : p.original
          ? '<img src="' +
            esc(p.original) +
            '" alt="Poster đã thiết kế ' +
            esc(p.name) +
            '">'
          : R.svg(p.state, a, p.mode, p.state.format || "portrait");
    const summary =
      p.summary ||
      (p.mode === "sports" ? p.state.week : p.state.date || p.state.title);
    return (
      '<article class="archive-card"><button class="archive-preview" data-action="archive-zoom" data-id="' +
      esc(p.id) +
      '" aria-label="Xem lớn ' +
      esc(p.name) +
      '">' +
      art +
      '</button><div class="archive-card-info"><div class="archive-card-top"><span class="archive-kind">' +
      esc(k) +
      '</span><span class="archive-tag ' +
      (p.prepared ? "" : "local") +
      '">' +
      (p.proposal ? "Chờ duyệt" : p.prepared
        ? p.imported
          ? "Đã chuẩn bị · nhập"
          : "Đã chuẩn bị"
        : "Mẫu cá nhân") +
      "</span></div><h3>" +
      esc(p.name) +
      "</h3><p>" +
      esc(summary || "Poster của bạn") +
      (p.detail ? "<br><span>" + esc(p.detail) + "</span>" : "") +
      '</p><div class="archive-actions"><button class="btn dark" data-action="archive-open" data-id="' +
      esc(p.id) +
      '">Mở chỉnh sửa</button><button class="btn" data-action="archive-download" data-id="' +
      esc(p.id) +
      '">' +
      (p.originalDownload ? "Tải ảnh gốc" : "Tải PNG") +
      "</button></div></div></article>"
    );
  }
  function renderArchive() {
    $("archive-kit-link").href =
      "kit.html?week=" + encodeURIComponent(archiveWeek);
    $("archive-week").value = archiveWeek;
    const end = addDays(archiveWeek, 6),
      next = upcomingWeek();
    $("archive-week-label").innerHTML =
      '<div class="archive-week-title">' +
      esc(dateLabel(archiveWeek)) +
      " – " +
      esc(dateLabel(end)) +
      '<span class="archive-week-sub">' +
      (archiveWeek === next
        ? "Tuần sắp tới"
        : archiveWeek < next
          ? "Tuần trước / hiện tại"
          : "Tuần dự kiến") +
      "</span></div>";
    const records = archiveEntries().filter((p) => weekOf(p) === archiveWeek),
      ready = records.filter((p) => p.prepared),
      local = records.filter((p) => !p.prepared);
    const readyMarkup = ready.length
      ? '<div class="archive-grid">' +
        ready.map(archiveCard).join("") +
        "</div>"
      : '<div class="archive-empty"><strong>Chưa có poster chuẩn bị cho tuần này</strong><span>Chọn một tuần có sẵn hoặc tạo poster, sau đó lưu vào tuần này.</span><button class="btn dark" data-action="editor">Mở trình thiết kế</button></div>';
    const localMarkup = local.length
      ? '<div class="archive-grid">' +
        local.map(archiveCard).join("") +
        "</div>"
      : '<div class="archive-empty"><strong>Chưa có mẫu cá nhân của tuần này</strong><span>Chỉnh sửa poster có sẵn rồi nhấn Lưu mẫu để tạo phiên bản của riêng bạn.</span></div>';
    const available = [...new Set(archiveEntries().map(weekOf))]
      .filter(Boolean)
      .sort()
      .reverse();
    $("archive-contents").innerHTML =
      '<div class="archive-section-head"><h2>Poster đã chuẩn bị</h2><span>' +
      ready.length +
      " mẫu</span></div>" +
      readyMarkup +
      '<div class="archive-section-head"><h2>Bản chỉnh sửa đã lưu</h2><span>' +
      local.length +
      " mẫu · trên thiết bị</span></div>" +
      localMarkup +
      '<div class="archive-note"><strong>Các tuần trong kho:</strong> ' +
      available
        .map(
          (w) =>
            '<button class="btn small" data-action="week-jump" data-value="' +
            esc(w) +
            '">' +
            esc(dateLabel(w)) +
            "</button>",
        )
        .join(" ") +
      "</div>";
  }
  function openArchiveEntry(p) {
    if (p?.mode === "design" && K.valid(p.state)) {
      location.href = "kit.html?project=" + encodeURIComponent(p.id);
      return;
    }
    if (!p || !valid(p.mode, p.state)) return;
    mode = p.mode;
    record();
    drafts[mode] = fillState(mode, p.state);
    drafts[mode].archiveWeek = weekOf(p);
    Object.assign(customAssets, p.assets || {});
    filter = "all";
    tabs[mode] = modes[mode].tabs[0][0];
    setView("editor");
    persist();
    notify("Đã mở bản chỉnh sửa. Mẫu trong kho vẫn nguyên.");
  }
  $("archive-week").onchange = (e) => {
    if (e.target.value) {
      archiveWeek = monday(e.target.value);
      renderArchive();
    }
  };
  $("archive-import").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 24 * 1024 * 1024)
        throw Error("File quá lớn (tối đa 24 MB).");
      const payload = JSON.parse(await file.text()),
        list =
          payload.version === 3 && Array.isArray(payload.posters)
            ? payload.posters
            : [
                {
                  mode: payload.mode || "sports",
                  state:
                    payload.version === 2 || payload.version === 4
                      ? payload.project
                      : payload,
                  assets: payload.assets,
                },
              ];
      if (
        !list.length ||
        list.length > 36 ||
        list.some((p) =>
          p.mode === "design"
            ? !K.valid(p.state)
            : !modes[p.mode] || !valid(p.mode, p.state),
        )
      )
        throw Error("File mẫu không phù hợp.");
      const add = list.map((p) => {
        const w = monday(
          p.weekStart ||
            payload.weekStart ||
            p.state.archiveWeek ||
            archiveWeek,
        );
        return {
          id: "import-" + uid(),
          mode: p.mode,
          name: String(
            p.name ||
              (p.mode === "design"
                ? p.state.title
                : modes[p.mode].label + " · " + dateLabel(w)),
          ).slice(0, 100),
          weekStart: w,
          state:
            p.mode === "design"
              ? { ...p.state, weekStart: w }
              : { ...fillState(p.mode, p.state), archiveWeek: w },
          assets: p.assets && typeof p.assets === "object" ? p.assets : {},
          summary: String(p.summary || "").slice(0, 160),
          detail: String(p.detail || "").slice(0, 200),
          updated: Date.now(),
          prepared: true,
          imported: true,
        };
      });
      const old = projects;
      projects = [...projects, ...add];
      if (!(await dbPut("projects", projects))) {
        projects = old;
        throw Error("Thiết bị không đủ chỗ lưu mẫu.");
      }
      archiveWeek = weekOf(add[0]);
      renderArchive();
      notify("Đã nhập " + add.length + " poster vào kho tuần.");
    } catch (err) {
      notify(err.message || "Không đọc được file mẫu.");
    } finally {
      e.target.value = "";
    }
  };
  function exportWeek() {
    const items = archiveEntries().filter((p) => weekOf(p) === archiveWeek);
    if (!items.length) {
      notify("Tuần này chưa có poster để xuất.");
      return;
    }
    const posters = items.map((p) => ({
      mode: p.mode,
      name: p.name,
      weekStart: weekOf(p),
      state: p.state,
      summary: p.summary || "",
      detail: p.detail || "",
      assets: p.assets || {},
      thumbnail: p.thumbnail || "",
    }));
    save(
      new Blob(
        [
          JSON.stringify(
            { version: 3, weekStart: archiveWeek, posters },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      "The_BAY_week_" + archiveWeek + ".json",
    );
    notify("Đã xuất bộ mẫu chỉnh sửa của tuần.");
  }
  function notify(msg) {
    $("toast").textContent = msg;
    $("toast").classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 2900);
  }
  function fillState(k, d) {
    return { ...clone(defaults[k]), format: "portrait", ...clone(d || {}) };
  }
  function valid(k, v) {
    if (!v || typeof v.title !== "string" || typeof v.venue !== "string")
      return false;
    if (k === "sports")
      return (
        Array.isArray(v.sections) &&
        v.sections.every(
          (x) =>
            typeof x.name === "string" &&
            Array.isArray(x.rows) &&
            x.rows.every(
              (y) =>
                typeof y.id === "string" &&
                typeof y.home === "string" &&
                typeof y.away === "string" &&
                typeof y.time === "string",
            ),
        )
      );
    if (k === "movie")
      return (
        Array.isArray(v.films) &&
        v.films.length <= 4 &&
        v.films.every(
          (x) => typeof x.name === "string" && typeof x.time === "string",
        )
      );
    return k === "event";
  }
  function dbOpen() {
    return new Promise((res) => {
      try {
        const req = indexedDB.open("TheBayPosterStudio", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("records");
        req.onsuccess = () => res(req.result);
        req.onerror = () => res(null);
      } catch (e) {
        res(null);
      }
    });
  }
  function dbGet(key) {
    if (!db) {
      try {
        return Promise.resolve(
          JSON.parse(localStorage.getItem("bay-v2-" + key) || "null"),
        );
      } catch (e) {
        return Promise.resolve(null);
      }
    }
    return new Promise((res) => {
      try {
        let q = db
          .transaction("records", "readonly")
          .objectStore("records")
          .get(key);
        q.onsuccess = () => res(q.result);
        q.onerror = () => res(null);
      } catch (e) {
        res(null);
      }
    });
  }
  function dbPut(key, value) {
    if (!db) {
      try {
        localStorage.setItem("bay-v2-" + key, JSON.stringify(value));
        return Promise.resolve(true);
      } catch (e) {
        return Promise.resolve(false);
      }
    }
    return new Promise((res) => {
      try {
        let tx = db.transaction("records", "readwrite");
        tx.objectStore("records").put(value, key);
        tx.oncomplete = () => res(true);
        tx.onerror = () => res(false);
        tx.onabort = () => res(false);
      } catch (e) {
        res(false);
      }
    });
  }
  document
    .querySelectorAll('a[href="/ai/"],a[href="/pos/"]')
    .forEach((link) => {
      link.addEventListener("click", async (e) => {
        if (!db || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        const ok = await dbPut("draft", { mode, drafts, customAssets, tabs });
        if (ok || confirm("Chưa lưu được bản nháp. Vẫn rời trang?"))
          location.assign(link.href);
      });
    });
  function persist() {
    clearTimeout(saveTimer);
    $("save-status").textContent = "Đang lưu…";
    saveTimer = setTimeout(async () => {
      const ok = await dbPut("draft", { mode, drafts, customAssets, tabs });
      $("save-status").textContent = ok
        ? "Đã lưu trên thiết bị"
        : "Chưa lưu – tải JSON để giữ";
    }, 300);
  }
  function record() {
    histories[mode].push(clone(S()));
    if (histories[mode].length > 22) histories[mode].shift();
    redoes[mode] = [];
    lastEdit = null;
  }
  function historyButtons() {
    $("undo").disabled = !histories[mode].length;
    $("redo").disabled = !redoes[mode].length;
  }
  function mutate(fn, ui = true) {
    record();
    fn();
    if (ui) render();
    else renderPreview();
    persist();
    historyButtons();
  }
  function get(path) {
    return path.split(".").reduce((a, k) => a?.[k], S());
  }
  function set(path, v) {
    const p = path.split(".");
    const last = p.pop();
    const parent = p.reduce((a, k) => a[k], S());
    parent[last] = v;
  }
  function field(path, label, type = "text", hint = "", max = 140, list = "") {
    let value = get(path) ?? "";
    return (
      '<div class="field"><label for="f-' +
      esc(path) +
      '">' +
      esc(label) +
      "</label>" +
      (type === "textarea"
        ? '<textarea id="f-' +
          esc(path) +
          '" data-path="' +
          esc(path) +
          '" maxlength="' +
          max +
          '">' +
          esc(value) +
          "</textarea>"
        : '<input id="f-' +
          esc(path) +
          '" data-path="' +
          esc(path) +
          '" type="' +
          type +
          '"' +
          (list ? ' list="' + esc(list) + '"' : "") +
          ' value="' +
          esc(value) +
          '" ' +
          (type === "number"
            ? 'min="1" max="600" placeholder="Mặc định"'
            : type === "text"
              ? 'maxlength="' + max + '"'
              : "") +
          ">") +
      (hint ? "<small>" + esc(hint) + "</small>" : "") +
      "</div>"
    );
  }
  function uploadBox(path, label, art = false) {
    let src = getLogo(get(path));
    return (
      '<div class="upload-box ' +
      (art ? "art" : "") +
      '">' +
      (src
        ? '<img alt="" src="' + esc(src) + '">'
        : '<span class="thumb" style="width:65px;height:69px">' +
          (art ? "▧" : "◉") +
          "</span>") +
      '<div class="upload-info"><strong>' +
      esc(label) +
      "</strong><p>" +
      (src ? "Đã chọn ảnh" : "Chọn ảnh PNG, JPG hoặc WebP") +
      '</p><div class="input-actions"><label class="btn small">Tải ảnh<input class="file-ctrl" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-upload="' +
      esc(path) +
      '"></label>' +
      (src
        ? '<button class="btn small" data-action="clear-image" data-path-action="' +
          esc(path) +
          '">Xóa</button>'
        : "") +
      "</div></div></div>"
    );
  }
  function teamFields(path, section, side, logoLabel) {
    const id = "team-list-" + side;
    const choices = teamCatalog
      .options(section)
      .map(
        (team) =>
          '<option value="' +
          esc(team.name) +
          '">' +
          esc(team.league.toUpperCase()) +
          "</option>",
      )
      .join("");
    return (
      field(
        path + "." + side,
        "Tên đội",
        "text",
        "Gõ tên hoặc chọn đội để tự điền logo.",
        140,
        id,
      ) +
      '<datalist id="' +
      id +
      '">' +
      choices +
      "</datalist>" +
      '<div data-team-logo="' +
      side +
      '">' +
      logoPicker(path + "." + side + "Logo", logoLabel) +
      "</div>"
    );
  }
  function logoPicker(path, label) {
    const k = get(path) || "",
      src = getLogo(k),
      all = assets(),
      keys = Object.keys(all)
        .filter(
          (k) =>
            !k.startsWith("movie_") &&
            !k.startsWith("bg_") &&
            !k.startsWith("logo_") &&
            !K.stickers.some((x) => x.id === k),
        )
        .sort((a, b) => assetName(a).localeCompare(assetName(b)));
    return (
      '<span class="fieldlabel">' +
      esc(label) +
      '</span><div class="logo-picker">' +
      (src
        ? '<img src="' + esc(src) + '" alt="">'
        : '<span class="thumb" style="width:44px;height:44px;font-size:16px">◉</span>') +
      '<select data-path="' +
      esc(path) +
      '" aria-label="' +
      esc(label) +
      '"><option value="">Không logo</option>' +
      (k.startsWith("data:image/")
        ? '<option selected value="' + esc(k) + '">Ảnh đã tải</option>'
        : "") +
      keys
        .map(
          (x) =>
            "<option " +
            (x === k ? "selected" : "") +
            ' value="' +
            esc(x) +
            '">' +
            esc(assetName(x)) +
            "</option>",
        )
        .join("") +
      '</select><label class="btn small">Tải<input class="file-ctrl" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-upload="' +
      esc(path) +
      '" data-reuse="1"></label></div>'
    );
  }
  function matchAt(id) {
    for (let i = 0; i < S().sections.length; i++) {
      let j = S().sections[i].rows.findIndex((r) => r.id === id);
      if (j !== -1)
        return {
          i,
          j,
          sec: S().sections[i],
          row: S().sections[i].rows[j],
          p: "sections." + i + ".rows." + j,
        };
    }
    return null;
  }
  function stats() {
    if (mode !== "sports")
      return {
        visible: mode === "movie" ? S().films.length : 1,
        late: 0,
        lateIncluded: 0,
        total: mode === "movie" ? S().films.length : 1,
      };
    const s = S(),
      vis = s.sections.flatMap((x) => x.rows.map((r) => ({ sec: x, row: r })));
    return {
      visible: vis.filter((x) => R.eligible(s, x.sec, x.row)).length,
      late: vis.filter((x) => R.late(s, x.sec, x.row)).length,
      lateIncluded: vis.filter(
        (x) => R.late(s, x.sec, x.row) && R.eligible(s, x.sec, x.row),
      ).length,
      total: vis.length,
    };
  }
  function timing(sec, row) {
    const bad = R.late(S(), sec, row),
      end = R.endLabel(R.endTime(S(), row));
    return { bad, end };
  }
  function statusHTML(sec, row) {
    const { bad, end } = timing(sec, row);
    let endLabel = " · KT ~ " + end;
    return (
      "<span>" +
      esc(row.date || "Chưa có ngày") +
      " · " +
      esc(row.time || "--:--") +
      esc(endLabel) +
      "</span>" +
      (bad ? '<span class="badge late">QUÁ GIỜ</span>' : "") +
      (!R.complete(row)
        ? '<span class="badge">THIẾU THÔNG TIN</span>'
        : S().featureId === row.id && S().showFeature && row.enabled
          ? '<span class="badge feature">NỔI BẬT</span>'
          : "")
    );
  }
  function ruleMsg() {
    const c = R.timeMin(S().close);
    if (c === null) return "Nhập giờ đóng cửa hợp lệ.";
    return (
      "Bắt đầu trước hoặc bằng " +
      R.endLabel(R.asDay(c) - (+S().minutes || 135)) +
      " thì dự kiến kịp giờ. Trận quá giờ vẫn chọn được."
    );
  }
  function leagueMarkup(sec, i) {
    let rows = sec.rows.filter(
      (row) =>
        filter === "all" ||
        (filter === "shown" && row.enabled) ||
        (filter === "late" && R.late(S(), sec, row)) ||
        (filter === "hidden" && !row.enabled),
    );
    if (!rows.length && filter !== "all") return "";
    let count = sec.rows.filter((row) => R.eligible(S(), sec, row)).length;
    return (
      '<div class="league"><div class="league-head"><strong>' +
      esc(sec.name) +
      ' <span class="league-count" data-league-count="' +
      i +
      '">' +
      count +
      "/" +
      sec.rows.length +
      '</span></strong><div class="league-actions"><button class="btn small" data-action="league-edit" data-index="' +
      i +
      '">Sửa</button><button class="btn small" data-action="match-add" data-index="' +
      i +
      '">+ Trận</button></div></div>' +
      (rows.length
        ? rows
            .map((row) => {
              const { bad } = timing(sec, row),
                h = getLogo(row.homeLogo),
                a = getLogo(row.awayLogo);
              return (
                '<div class="match-row ' +
                (bad ? "late " : "") +
                (!row.enabled ? "off" : "") +
                '" data-row="' +
                esc(row.id) +
                '"><label class="mini-check" title="Hiện trận này trên poster"><input type="checkbox" data-row-toggle="' +
                esc(row.id) +
                '" aria-label="Hiện ' +
                esc(row.home) +
                " gặp " +
                esc(row.away) +
                '" ' +
                (row.enabled ? "checked" : "") +
                '></label><button class="match-summary" data-action="match-edit" data-id="' +
                esc(row.id) +
                '"><span class="teams">' +
                (h ? '<img alt="" src="' + esc(h) + '">' : "") +
                "<span>" +
                esc(row.home || "Đội nhà") +
                '</span><span class="vs">VS</span>' +
                (a ? '<img alt="" src="' + esc(a) + '">' : "") +
                "<span>" +
                esc(row.away || "Đội khách") +
                '</span></span><span class="match-meta" data-meta="' +
                esc(row.id) +
                '">' +
                statusHTML(sec, row) +
                '</span></button><button class="star ' +
                (S().featureId === row.id && S().showFeature && row.enabled
                  ? "active"
                  : "") +
                '" title="Đặt trận nổi bật" aria-label="Đặt trận nổi bật ' +
                esc(row.home) +
                '" data-action="feature" data-id="' +
                esc(row.id) +
                '" ' +
                (!R.complete(row) ? "disabled" : "") +
                ">" +
                (S().featureId === row.id && S().showFeature && row.enabled
                  ? "★"
                  : "☆") +
                "</button></div>"
              );
            })
            .join("")
        : '<div class="empty">Chưa có trận nào</div>') +
      "</div>"
    );
  }
  function scheduleHTML() {
    const m = stats(),
      filters = [
        ["all", "Tất cả " + m.total],
        ["shown", "Đang hiện " + m.visible],
        ["late", "Quá giờ " + m.late],
        [
          "hidden",
          "Đã ẩn " +
            (m.total -
              S()
                .sections.flatMap((s) => s.rows)
                .filter((r) => r.enabled).length),
        ],
      ];
    return (
      '<section class="rulebox"><h3>Giờ đóng cửa &amp; cảnh báo</h3><div class="pair">' +
      field("close", "Đóng cửa", "time") +
      field("minutes", "Mặc định (phút)", "number") +
      '</div><div class="notice" id="cutoff">' +
      esc(ruleMsg()) +
      '</div></section><div class="stats"><span class="stat" id="stat-visible">' +
      m.visible +
      ' đang hiện</span><span class="stat warn" id="stat-late">' +
      m.late +
      ' quá giờ</span><span class="stat neutral" id="stat-selected-late">' +
      m.lateIncluded +
      ' quá giờ đã chọn</span></div><div class="bulk"><button class="btn small" data-action="safe-select">Chọn đúng giờ</button><button class="btn small" data-action="hide-late">Bỏ chọn quá giờ</button><button class="btn small" data-action="hide-all">Bỏ chọn tất cả</button></div><div class="filters">' +
      filters
        .map(
          ([k, label]) =>
            '<button class="filter ' +
            (k === filter ? "active" : "") +
            '" data-filter="' +
            k +
            '">' +
            label +
            "</button>",
        )
        .join("") +
      '</div><div class="groups">' +
      (S().sections.map(leagueMarkup).join("") ||
        '<div class="empty">Không có trận trong bộ lọc này</div>') +
      '</div><button class="btn add-full" data-action="league-add">+ Thêm giải đấu / môn thể thao</button>'
    );
  }
  function movieHTML() {
    return (
      '<div class="pane-heading"><h2>Phim trong tuần</h2><button class="btn small" data-action="film-add" ' +
      (S().films.length >= 4 ? "disabled" : "") +
      '>+ Thêm phim</button></div><div class="movie-tip"><strong>Ảnh phim và nền được giữ thành các lớp riêng.</strong> Thay tên hoặc giờ chiếu không làm mất hình. Muốn đổi ảnh, nhấn Sửa từng phim; muốn đổi nền, mở Thiết kế.</div><p class="hint">Tối đa 4 suất/lịch.</p><div class="film-list">' +
      S()
        .films.map(
          (f, i) =>
            '<div class="film-row">' +
            (getLogo(f.art)
              ? '<img class="thumb" src="' + esc(getLogo(f.art)) + '" alt="">'
              : '<span class="thumb">🎬</span>') +
            '<div class="film-info"><span class="time">' +
            esc(f.time) +
            "</span><strong>" +
            esc(f.name || "Chưa đặt tên") +
            "</strong><small>" +
            esc(f.subtitle || "") +
            '</small></div><button class="btn small" data-action="film-edit" data-index="' +
            i +
            '">Sửa</button></div>',
        )
        .join("") +
      "</div>" +
      ((S().films || []).some(
        (f) => !f.name || /^MOVIE TITLE/i.test(f.name) || !getLogo(f.art),
      )
        ? '<div class="notice">Thêm tên và ảnh phim trước khi xuất.</div>'
        : "")
    );
  }
  function contentHTML() {
    if (mode === "sports")
      return (
        '<div class="pane-heading"><h2>Thông tin tuần</h2></div>' +
        field("title", "Tiêu đề chính") +
        field("venue", "Tên quán") +
        field("week", "Khoảng ngày") +
        field("timezone", "Múi giờ") +
        field("address", "Địa chỉ") +
        '<label class="checkline"><input type="checkbox" data-path="showFeature" ' +
        (S().showFeature ? "checked" : "") +
        '>Hiện trận nổi bật</label><p class="hint">Trong tab lịch thi đấu, nhấn ngôi sao để chọn trận nổi bật.</p>'
      );
    if (mode === "movie")
      return (
        '<div class="pane-heading"><h2>Thông tin buổi chiếu</h2></div>' +
        field("title", "Tiêu đề") +
        field("venue", "Tên quán") +
        field("date", "Ngày chiếu") +
        field("tagline", "Dòng phụ") +
        '<div class="pair">' +
        field("entry", "Thông tin vé") +
        field("popcorn", "Thông tin bắp rang") +
        "</div>" +
        field("footer", "Dịch vụ") +
        field("address", "Địa chỉ")
      );
    return (
      '<div class="pane-heading"><h2>Nội dung sự kiện</h2></div><div class="bulk"><button class="btn small" data-action="event-preset" data-value="SPECIAL EVENT">Sự kiện</button><button class="btn small" data-action="event-preset" data-value="HAPPY HOUR">Happy hour</button><button class="btn small" data-action="event-preset" data-value="LIVE MUSIC">Live music</button></div>' +
      field("title", "Tiêu đề") +
      field("venue", "Tên quán") +
      field("date", "Ngày, giờ") +
      field("tagline", "Dòng phụ") +
      uploadBox("art", "Ảnh chính của sự kiện", true) +
      field("headline", "Tên chương trình") +
      field("description", "Mô tả / điều kiện", "textarea", "", 220) +
      field("highlight", "Điểm nhấn / giá (nếu có)") +
      field("cta", "Lời mời") +
      field("footer", "Thông tin bổ sung") +
      field("address", "Địa chỉ")
    );
  }
  function fontPicker(path, label) {
    return '<div class="field"><label for="f-' + path + '">' + esc(label) +
      '</label><select id="f-' + path + '" data-path="' + path + '">' +
      '<option value="">Theo mẫu</option>' +
      Object.keys(R.TEXT_FONTS).map(font =>
        '<option value="' + esc(font) + '"' + (S()[path] === font ? ' selected' : '') +
        '>' + esc(font) + '</option>').join("") + '</select></div>';
  }
  function textColorPicker(path, label, fallback) {
    const value = /^#[0-9a-f]{6}$/i.test(S()[path]) ? S()[path] : fallback;
    return '<div class="field"><label for="f-' + path + '">' + label +
      '</label><div class="input-actions"><input type="color" id="f-' + path +
      '" data-path="' + path + '" value="' + esc(value) +
      '"><button class="btn small" data-action="reset-text-style" data-value="' +
      path + '">Theo mẫu</button></div></div>';
  }
  function backgroundControls() {
    const zoom = Math.max(100, Math.min(200, Number(S().backgroundZoom) || 100));
    const arrows = [["left","← Trái"],["right","Phải →"],["up","↑ Lên"],["down","↓ Xuống"]];
    return '<h2 style="font-size:17px">Căn chỉnh hình nền</h2>' +
      '<p class="hint">Dịch ảnh trong khung, không làm lệch chữ. Khi dịch ảnh, nền tự phóng to nếu cần.</p>' +
      '<div class="field"><label for="bg-zoom">Phóng nền: ' + zoom +
      '%</label><input id="bg-zoom" type="range" min="100" max="200" step="5" value="' +
      zoom + '" data-path="backgroundZoom"></div><div class="bulk">' +
      arrows.map(([key,label]) => '<button class="btn small" data-action="pan-background" data-value="' +
        key + '">' + label + '</button>').join("") +
      '<button class="btn small" data-action="reset-background-position">Về giữa</button></div>';
  }
  function partActive() {
    return view === "editor" && partMode === mode && tabs[mode] === "design";
  }
  function partElements() {
    return Array.from($("poster").querySelectorAll("g[data-part]"));
  }
  function partElement() {
    return partSelected ? $("poster").querySelector('g[data-part="' +
      CSS.escape(partSelected) + '"]') : null;
  }
  function partBase(g) {
    try {
      const b = g.getBBox();
      return {x:b.x, y:b.y, w:Math.max(1,b.width), h:Math.max(1,b.height)};
    } catch { return null; }
  }
  function partLabel(g) {
    const id = g.dataset.part, name = id.replace(/-\d+$/, "");
    if (g.dataset.layer === "brand") return "Logo / ảnh quán";
    if (g.querySelector('[data-edit="title"]')) return "Tiêu đề chính";
    if (g.dataset.layer === "bg")
      return /photo|custom/i.test(id) ? "Ảnh nền" : /veil/i.test(id) ? "Lớp phủ nền" : "Nền màu";
    const decal = (S().decals || []).find(d => id.startsWith("Sticker" + d.id + "-"));
    if (decal) return "Ảnh: " + assetName(decal.key);
    const content = g.querySelector("text")?.textContent?.trim();
    return content ? "Chữ: " + content.slice(0, 62) : name + (/-\d+$/.test(id) ? " " + id.match(/\d+$/)[0] : "");
  }
  function partEditorHTML() {
    return '<section class="part-editor"><div class="part-heading"><h2>Chỉnh từng phần</h2>' +
      '<button type="button" class="btn small part-toggle" data-action="part-toggle" aria-pressed="false">Bật chỉnh sửa</button></div>' +
      '<p class="hint">Chọn tiêu đề, logo, ảnh hoặc từng khối trên poster để di chuyển và kéo giãn độc lập, kể cả các lớp được khóa theo nhóm.</p>' +
      '<div id="part-inspector"></div></section>';
  }
  function drawPartSelection(g = partElement(), move) {
    $("poster").querySelectorAll(".part-selection").forEach(el => el.remove());
    if (!partActive() || !g) return;
    const base = partBase(g);
    if (!base) return;
    const b = R.partBox(base, move || S().moves?.[g.dataset.part]);
    const ns = "http://www.w3.org/2000/svg", overlay = document.createElementNS(ns, "g");
    overlay.setAttribute("class", "part-selection");
    overlay.setAttribute("aria-hidden", "true");
    const scale = Math.abs(g.parentNode.getScreenCTM()?.a || 1);
    const r = Math.min(45, Math.max(6, 6 / scale));
    const rect = (attrs) => {
      const node = document.createElementNS(ns, "rect");
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
      overlay.appendChild(node);
    };
    rect({x:b.x,y:b.y,width:b.w,height:b.h,class:"part-outline"});
    for (const [handle, x, y] of [
      ["nw",b.x,b.y],["n",b.x+b.w/2,b.y],["ne",b.x+b.w,b.y],
      ["w",b.x,b.y+b.h/2],["e",b.x+b.w,b.y+b.h/2],
      ["sw",b.x,b.y+b.h],["s",b.x+b.w/2,b.y+b.h],["se",b.x+b.w,b.y+b.h]
    ]) {
      // For small parts keep the corner targets usable; exact dimensions remain available.
      if ((handle === "n" || handle === "s") && b.w * scale < 34) continue;
      if ((handle === "w" || handle === "e") && b.h * scale < 34) continue;
      rect({x:x-r,y:y-r,width:r*2,height:r*2,rx:2,"data-resize-handle":handle,class:"part-handle"});
    }
    g.parentNode.appendChild(overlay);
  }
  function partFields(box) {
    const coords = [["x","Vị trí X"],["y","Vị trí Y"],["w","Chiều rộng"],["h","Chiều cao"]];
    return '<div class="part-grid">' + coords.map(([key,label]) =>
      '<label for="part-' + key + '">' + label + ' (px)<input type="number" id="part-' +
      key + '" data-part-field="' + key + '" step="1"' +
      (key === "w" || key === "h" ? ' min="1"' : "") + ' value="' +
      Math.round(box[key]) + '"></label>').join("") + '</div>';
  }
  function syncPartFields(g, move) {
    const base = partBase(g);
    if (!base) return;
    const b = R.partBox(base, move || S().moves?.[g.dataset.part]);
    for (const key of ["x","y","w","h"]) {
      const field = $("part-" + key);
      if (field) field.value = Math.round(b[key]);
    }
  }
  function renderPartUI() {
    const active = partActive();
    $("poster").classList.toggle("part-mode", active);
    document.querySelectorAll(".part-toggle").forEach(btn => {
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("active", active);
      if (btn.id !== "part-toggle") btn.textContent = active ? "Thoát chỉnh sửa" : "Bật chỉnh sửa";
    });
    const panel = $("part-inspector");
    if (!active) {
      drawPartSelection(null);
      if (panel) panel.innerHTML = "";
      return;
    }
    const elements = partElements();
    let g = partElement();
    if (!g) {
      g = elements.find(el => el.querySelector('[data-edit="title"]')) || elements.find(el => el.dataset.layer === "brand") || elements[0];
      partSelected = g?.dataset.part || "";
    }
    if (!panel || !g) return;
    const base = partBase(g);
    if (!base) return;
    const groups = [
      ["Logo / ảnh quán",el => el.dataset.layer === "brand"],
      ["Chữ và tiêu đề",el => el.dataset.layer === "layout" && el.dataset.kind === "text"],
      ["Ảnh trong bố cục",el => el.dataset.layer === "layout" && el.dataset.kind === "image"],
      ["Khung và đường viền",el => el.dataset.layer === "layout" && !["text","image"].includes(el.dataset.kind)],
      ["Nền",el => el.dataset.layer === "bg"],
      ["Trang trí / ảnh bổ sung",el => el.dataset.layer === "decor"],
    ];
    const options = groups.map(([label, match]) => {
      const items = elements.filter(match);
      return items.length ? '<optgroup label="' + esc(label) + '">' + items.map(el =>
        '<option value="' + esc(el.dataset.part) + '"' +
        (el === g ? " selected" : "") + ">" + esc(partLabel(el)) + "</option>").join("") + "</optgroup>" : "";
    }).join("");
    const style = S().partStyles?.[partSelected] || {};
    const text = g.querySelector("text"), color = text?.getAttribute("fill");
    const typography = text ? '<div class="part-grid"><label for="part-font">Font riêng<select id="part-font" data-part-style="font">' +
      '<option value="">Theo mẫu</option>' + Object.keys(R.TEXT_FONTS).map(font =>
      '<option value="' + esc(font) + '"' + (style.font === font ? " selected" : "") + ">" + esc(font) + "</option>").join("") +
      '</select></label><label for="part-color">Màu chữ riêng<input id="part-color" type="color" data-part-style="color" value="' +
      (/^#[0-9a-f]{6}$/i.test(color) ? esc(color) : "#ffffff") + '"></label></div>' +
      '<button type="button" class="btn small" data-action="part-style-reset">Khôi phục font / màu theo mẫu</button>' : "";
    panel.innerHTML = '<label for="part-select">Phần đang chọn</label><select id="part-select">' + options +
      '</select><p class="part-selected-name">' + esc(partLabel(g)) + '</p>' +
      partFields(R.partBox(base,S().moves?.[partSelected])) +
      '<label class="part-ratio"><input type="checkbox" id="part-keep"' + (partKeepRatio ? " checked" : "") +
      '> Giữ tỷ lệ rộng/cao khi thay đổi kích thước</label>' +
      '<div class="part-actions"><button type="button" class="btn small" data-action="part-center-x">Căn giữa ngang</button>' +
      '<button type="button" class="btn small" data-action="part-center-y">Căn giữa dọc</button>' +
      '<button type="button" class="btn small" data-action="part-reset">Đặt lại vị trí / cỡ</button></div>' +
      typography + '<p class="hint">Kéo các điểm ở khung xanh để thay đổi kích thước. Bỏ giữ tỷ lệ nếu muốn kéo dài hoặc thu hẹp riêng.</p>';
    drawPartSelection(g);
  }
  function selectPart(g) {
    if (!g || !partActive()) return;
    partSelected = g.dataset.part;
    renderPartUI();
  }
  function setPartBox(g, box) {
    const base = partBase(g);
    if (!base) return;
    const id = g.dataset.part;
    mutate(() => ((S().moves ??= {})[id] = R.moveForBox(base, box)), false);
  }
  function designHTML() {
    return (
      partEditorHTML() +
      '<div class="pane-heading"><h2>Chủ đề &amp; màu</h2></div><div class="theme-grid">' +
      Object.entries(palettes)
        .map(
          ([k, p]) =>
            '<button class="theme ' +
            (S().theme === k ? "active" : "") +
            '" data-action="theme" data-value="' +
            k +
            '"><span class="swatches"><i style="background:' +
            p.navy +
            '"></i><i style="background:' +
            p.gold +
            '"></i><i style="background:' +
            p.panel +
            '"></i></span>' +
            p.label +
            "</button>",
        )
        .join("") +
      '</div><div class="palette">' +
      field("navy", "Nền chính", "color") +
      field("gold", "Màu nhấn", "color") +
      field("panel", "Khung nội dung", "color") +
      field("ink", "Chữ nội dung", "color") +
      '</div><div class="divider"></div><h2 style="font-size:17px">Font chữ & màu chữ</h2><div class="pair">' +
      fontPicker("titleFont", "Font tiêu đề") +
      fontPicker("bodyFont", "Font nội dung") +
      textColorPicker("titleTextColor", "Màu tiêu đề", "#FFFFFF") +
      textColorPicker("bodyTextColor", "Màu nội dung", S().ink || "#0B2143") +
      '</div><p class="hint">Chọn Theo mẫu để giữ màu hoặc font gốc của từng dòng.</p><div class="divider"></div><h2 style="font-size:17px">Hình ảnh thương hiệu</h2>' +
      uploadBox("brand", "Logo quán") +
      uploadBox("background", "Ảnh nền poster", true) +
      (mode === "movie"
        ? '<div class="bg-choices"><button class="btn small" data-action="restore-film-bg">Nền điện ảnh Năm mới</button><button class="btn small" data-action="plain-film-bg">Nền màu</button></div>'
        : "") +
      backgroundControls() +
      '<button class="btn small" data-action="restore-brand">Khôi phục logo The BAY</button><div class="divider"></div>' +
      '<h2 style="font-size:17px">Ảnh bổ sung</h2><p class="hint">Tải ảnh poster, logo hoặc ảnh bất kỳ thành lớp riêng. Kéo ảnh trên poster; chọn Các lớp ảnh để đổi kích thước hoặc xóa.</p>' +
      '<div class="bulk"><label class="btn">+ Tải ảnh riêng<input class="file-ctrl" type="file" accept="image/png,image/jpeg,image/webp" data-extra-image="1"></label><button class="btn small" data-go="layers">Các lớp ảnh</button><a class="btn small" href="kit.html">Thiết kế tự do</a></div><div class="divider"></div><h2 style="font-size:17px">Bắt đầu lại</h2><p class="hint">Đặt lại chỉ loại bỏ bản nháp của loại poster đang mở. Các mẫu đã lưu vẫn giữ nguyên.</p><button class="btn danger" data-action="reset">Đặt lại mẫu này</button>'
    );
  }
  function renderContent() {
    const tab = tabs[mode];
    $("editor-content").innerHTML =
      tab === "schedule"
        ? mode === "sports"
          ? scheduleHTML()
          : movieHTML()
        : tab === "content"
          ? contentHTML()
          : designHTML();
  }
  function renderMode() {
    document
      .querySelectorAll(".view-nav [data-go]")
      .forEach((b) =>
        b.classList.toggle(
          "chosen",
          mode === b.dataset.go && view === "editor",
        ),
      );
    $("modes").innerHTML = Object.entries(modes)
      .map(
        ([k, m]) =>
          '<button type="button" class="mode ' +
          (mode === k ? "active" : "") +
          '" data-mode="' +
          k +
          '" aria-pressed="' +
          (mode === k) +
          '"><span class="symbol">' +
          m.icon +
          '</span><span class="mode-label"><span>' +
          m.label +
          "</span><small>" +
          m.small +
          "</small></span></button>",
      )
      .join("");
    $("editor-title").textContent = modes[mode].title;
    $("editor-intro").textContent = modes[mode].intro;
    $("tabs").innerHTML = modes[mode].tabs
      .map(
        ([k, label]) =>
          '<button type="button" class="tab ' +
          (tabs[mode] === k ? "active" : "") +
          '" role="tab" aria-selected="' +
          (tabs[mode] === k) +
          '" data-tab="' +
          k +
          '">' +
          label +
          "</button>",
      )
      .join("");
  }
  function renderPreview() {
    const s = S(),
      a = assets(),
      f = s.format || "portrait",
      dim = R.FORMATS[f] || R.FORMATS.portrait,
      svg = R.svg(s, a, mode, f);
    $("poster").innerHTML = svg;
    $("poster").style.setProperty("--ratio", dim[0] / dim[1]);
    renderPartUI();
    $("ratio").value = f;
    $("dimension-label").textContent = dim[0] + " × " + dim[1];
    $("export-size").textContent = "Xuất ảnh " + dim[0] + " × " + dim[1];
    $("brand-icon").src = getLogo(s.brand) || baseAssets.bay;
    const m = stats();
    $("preview-count").innerHTML =
      mode === "sports"
        ? "<strong>" + m.visible + "</strong> trận / sự kiện trên poster"
        : mode === "movie"
          ? "<strong>" + m.visible + "</strong> suất chiếu"
          : "<strong>Poster sự kiện</strong>";
    const warns = [];
    if (mode === "sports" && m.lateIncluded)
      warns.push(m.lateIncluded + " trận quá giờ vẫn được chọn");
    if (mode === "sports" && m.visible > 14)
      warns.push("Lịch dày – nên bớt trận");
    if (
      mode === "movie" &&
      s.films.some((x) => !x.art || /^MOVIE TITLE/i.test(x.name))
    )
      warns.push("Chưa đủ ảnh/tên phim");
    if (f !== "portrait") warns.push("Có viền nền để giữ đủ nội dung");
    $("preview-warning").textContent = warns.join(" · ");
    if ($("zoomDialog").open) $("zoom-poster").innerHTML = svg;
    if (mode === "sports") {
      const a = $("cutoff");
      if (a) a.textContent = ruleMsg();
      if ($("stat-visible")) {
        $("stat-visible").textContent = m.visible + " đang hiện";
        $("stat-late").textContent = m.late + " quá giờ";
        $("stat-selected-late").textContent =
          m.lateIncluded + " quá giờ đã chọn";
      }
      for (const sec of S().sections)
        for (const row of sec.rows) {
          const el = document.querySelector(
            '[data-row="' + CSS.escape(row.id) + '"]',
          );
          if (el) {
            el.classList.toggle("late", R.late(s, sec, row));
            el.classList.toggle("off", !row.enabled);
            const meta = el.querySelector("[data-meta]");
            if (meta) meta.innerHTML = statusHTML(sec, row);
          }
        }
      if (edit?.kind === "match" && $("editDialog").open) {
        const x = matchAt(edit.id),
          st = $("edit-status");
        if (x && st) {
          const t = timing(x.sec, x.row);
          st.className = "notice " + (t.bad ? "warn" : "");
          st.textContent = t.bad
            ? "Quá giờ: dự kiến kết thúc " +
              t.end +
              ". Bạn vẫn được chọn đưa vào poster."
            : "Dự kiến kết thúc " + t.end + ".";
        }
      }
    }
    historyButtons();
  }
  function render() {
    renderMode();
    renderContent();
    renderPreview();
  }
  function openDialog(id) {
    let d = $(id);
    if (!d.open) d.showModal();
  }
  function closeDialog(id) {
    let d = $(id);
    if (d.open) d.close();
  }
  function openMatch(id) {
    edit = { kind: "match", id };
    renderEdit();
    openDialog("editDialog");
    renderPreview();
  }
  function openLeague(i) {
    edit = { kind: "league", index: i };
    renderEdit();
    openDialog("editDialog");
  }
  function openFilm(i) {
    edit = { kind: "film", index: i };
    renderEdit();
    openDialog("editDialog");
  }
  function renderEdit() {
    if (!edit) return;
    let markup = "",
      buttons = "";
    const a = S();
    if (edit.kind === "match") {
      const x = matchAt(edit.id);
      if (!x) {
        closeDialog("editDialog");
        return;
      }
      const { row, sec, p, i, j } = x;
      let timingInfo = timing(sec, row);
      $("edit-title").textContent = "Chỉnh sửa trận đấu";
      markup =
        '<div class="notice ' +
        (timingInfo.bad ? "warn" : "") +
        '" id="edit-status">' +
        (timingInfo.bad
          ? "Quá giờ: dự kiến kết thúc " +
            timingInfo.end +
            ". Bạn vẫn được chọn đưa vào poster."
          : "Dự kiến kết thúc " + timingInfo.end + ".") +
        '</div><div style="margin-top:12px" class="pair">' +
        field(p + ".date", "Ngày") +
        field(p + ".time", "Giờ bắt đầu", "time") +
        "</div>" +
        field(
          p + ".duration",
          "Thời lượng riêng (phút)",
          "number",
          "Để trống nếu dùng thời lượng chung.",
        ) +
        '<div class="dlg-group"><h3>Đội nhà</h3>' +
        teamFields(p, sec, "home", "Logo đội nhà") +
        '</div><div class="dlg-group"><h3>Đội khách</h3>' +
        teamFields(p, sec, "away", "Logo đội khách") +
        '</div><label class="checkline"><input type="checkbox" data-row-toggle="' +
        esc(row.id) +
        '" ' +
        (row.enabled ? "checked" : "") +
        '>Hiện trận này trên poster (kể cả quá giờ)</label><div class="bulk"><button class="btn small" data-action="move-up" data-id="' +
        esc(row.id) +
        '" ' +
        (!j ? "disabled" : "") +
        '>Lên</button><button class="btn small" data-action="move-down" data-id="' +
        esc(row.id) +
        '" ' +
        (j === sec.rows.length - 1 ? "disabled" : "") +
        '>Xuống</button><button class="btn small" data-action="match-copy" data-id="' +
        esc(row.id) +
        '">Nhân bản</button><button class="btn small" data-action="feature" data-id="' +
        esc(row.id) +
        '" ' +
        (!R.complete(row) ? "disabled" : "") +
        ">Đặt nổi bật</button></div>";
      buttons =
        '<button class="btn danger" data-action="match-delete" data-id="' +
        esc(row.id) +
        '">Xóa trận</button>';
    } else if (edit.kind === "league") {
      const i = edit.index,
        p = "sections." + i,
        sec = a.sections[i];
      $("edit-title").textContent = "Chỉnh sửa giải đấu";
      markup =
        field(p + ".name", "Tên giải đấu") +
        '<div class="field"><label>Loại môn</label><select data-path="' +
        p +
        '.type"><option value="football" ' +
        (sec.type === "football" ? "selected" : "") +
        '>Bóng đá (có cảnh báo)</option><option value="cricket" ' +
        (sec.type === "cricket" ? "selected" : "") +
        ">Cricket / môn khác</option></select></div>";
      buttons =
        '<button class="btn danger" data-action="league-delete" data-index="' +
        i +
        '">Xóa giải</button>';
    } else if (edit.kind === "film") {
      const i = edit.index,
        p = "films." + i;
      $("edit-title").textContent = "Chỉnh sửa phim & suất chiếu";
      markup =
        field(p + ".name", "Tên phim") +
        field(p + ".time", "Giờ chiếu", "time") +
        field(p + ".subtitle", "Dòng giới thiệu / thể loại") +
        uploadBox(p + ".art", "Ảnh poster phim", true) +
        '<div class="bulk"><button class="btn small" data-action="film-up" data-index="' +
        i +
        '" ' +
        (i === 0 ? "disabled" : "") +
        '>Lên</button><button class="btn small" data-action="film-down" data-index="' +
        i +
        '" ' +
        (i === a.films.length - 1 ? "disabled" : "") +
        '>Xuống</button><button class="btn small" data-action="film-copy" data-index="' +
        i +
        '" ' +
        (a.films.length >= 4 ? "disabled" : "") +
        ">Nhân bản</button></div>";
      buttons =
        '<button class="btn danger" data-action="film-delete" data-index="' +
        i +
        '">Xóa phim</button>';
    }
    $("edit-body").innerHTML = markup;
    $("edit-footer").innerHTML =
      buttons +
      '<button class="btn dark" data-close="editDialog">Xong</button>';
  }
  function finishEdit() {
    edit = null;
    renderContent();
    renderPreview();
  }
  $("editDialog").addEventListener("close", finishEdit);
  function newMatch() {
    return {
      id: "match-" + uid(),
      date: "",
      time: "19:30",
      home: "",
      away: "",
      homeLogo: "",
      awayLogo: "",
      enabled: true,
    };
  }
  async function upload(file, path, reuse = false) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Chọn file hình ảnh.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      notify("Ảnh tối đa 8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = reader.result;
      mutate(() => {
        if (reuse) {
          const key = "custom-" + uid();
          customAssets[key] = {
            name: file.name.replace(/\.[^.]+$/, ""),
            src: value,
          };
          set(path, key);
        } else set(path, value);
      });
      if ($("editDialog").open) renderEdit();
      notify("Đã thêm ảnh.");
    };
    reader.onerror = () => notify("Không đọc được ảnh.");
    reader.readAsDataURL(file);
  }
  async function uploadExtraImage(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 12 * 1024 * 1024) {
      notify("Chọn PNG, JPG hoặc WebP tối đa 12 MB.");
      return;
    }
    const target = S();
    if ((target.decals || []).length >= 30) return notify("Tối đa 30 lớp ảnh.");
    try {
      const src = await K.readData(file), im = new Image();
      im.src = src;
      await im.decode();
      const scale = Math.min(1, 1800 / Math.max(im.width, im.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.width * scale));
      c.height = Math.max(1, Math.round(im.height * scale));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      const value = c.toDataURL("image/webp", .94);
      if (S() !== target) return notify("Đã đổi poster, hãy chọn lại ảnh.");
      if ((target.decals || []).length >= 30) return notify("Tối đa 30 lớp ảnh.");
      mutate(() => {
        const key = "custom-" + uid();
        customAssets[key] = { name: file.name.replace(/\.[^.]+$/, ""), src: value };
        (target.decals ??= []).push({ id: uid(), key, size: 480 });
        target.locks = { ...locks(target), decor: false };
      });
      notify("Đã tải ảnh thành lớp riêng.");
    } catch { notify("Không đọc được ảnh."); }
  }
  document.addEventListener("input", (e) => {
    const p = e.target.dataset.path;
    if (!p || e.target.type === "checkbox" || e.target.tagName === "SELECT")
      return;
    let value =
      e.target.type === "number" || e.target.type === "range"
        ? e.target.value === ""
          ? ""
          : +e.target.value
        : e.target.value;
    if (get(p) === value) return;
    const now = Date.now();
    if (!lastEdit || lastEdit.path !== p || now - lastEdit.time > 1200)
      record();
    set(p, value);
    if (p === "backgroundZoom") {
      const label = document.querySelector('label[for="bg-zoom"]');
      if (label) label.textContent = "Phóng nền: " + value + "%";
    }
    const side =
      mode === "sports" && p.match(/^sections\.(\d+)\.rows\.\d+\.(home|away)$/);
    if (side) {
      const logoPath = p + "Logo";
      const key = teamCatalog.find(value, S().sections[+side[1]])?.key || "";
      if (get(logoPath) !== key) {
        set(logoPath, key);
        const wrapper = e.target
          .closest(".dlg-group")
          ?.querySelector("[data-team-logo]");
        if (wrapper)
          wrapper.innerHTML = logoPicker(
            logoPath,
            side[2] === "home" ? "Logo đội nhà" : "Logo đội khách",
          );
      }
    }
    lastEdit = { path: p, time: now };
    renderPreview();
    persist();
  });
  document.addEventListener("change", (e) => {
    const t = e.target,
      p = t.dataset.path;
    if (partActive()) {
      if (t.id === "part-select") {
        partSelected = t.value;
        renderPartUI();
        return;
      }
      if (t.id === "part-keep") {
        partKeepRatio = t.checked;
        return;
      }
      const g = partElement();
      if (g && t.dataset.partField) {
        const base = partBase(g);
        if (!base) return;
        const box = R.partBox(base, S().moves?.[partSelected]), value = Number(t.value);
        const key = t.dataset.partField;
        if (t.value === "" || !Number.isFinite(value) || (["w","h"].includes(key) && value <= 0)) {
          syncPartFields(g);
          return;
        }
        if (key === "w" || key === "h") {
          const next = R.resizePartBox(base, box, key === "w" ? "e" : "s",
            key === "w" ? value - box.w : 0, key === "h" ? value - box.h : 0, partKeepRatio);
          // Numeric dimensions keep the current upper-left corner fixed.
          next.x = box.x; next.y = box.y;
          setPartBox(g, next);
        } else if (key === "x" || key === "y") setPartBox(g, {...box,[key]:value});
        return;
      }
      if (g && t.dataset.partStyle) {
        const key = t.dataset.partStyle, value = t.value, id = partSelected;
        if ((key === "font" && (!value || Object.hasOwn(R.TEXT_FONTS,value))) ||
            (key === "color" && /^#[0-9a-f]{6}$/i.test(value))) {
          mutate(() => {
            const style = ((S().partStyles ??= {})[id] ??= {});
            if (value) style[key] = value;
            else delete style[key];
          }, false);
        }
        return;
      }
    }
    if (t.dataset.rowToggle && mode === "sports") {
      const x = matchAt(t.dataset.rowToggle);
      if (x) {
        mutate(() => {
          x.row.enabled = t.checked;
        });
        if ($("editDialog").open) renderEdit();
        if (t.checked && R.late(S(), x.sec, x.row))
          notify("Đã chọn trận quá giờ – kiểm tra giờ phục vụ.");
      }
      return;
    }
    if (t.dataset.extraImage) {
      uploadExtraImage(t.files[0]);
      t.value = "";
      return;
    }
    if (t.dataset.upload) {
      upload(t.files[0], t.dataset.upload, t.dataset.reuse === "1");
      return;
    }
    if (!p) return;
    if (t.type === "checkbox" || t.tagName === "SELECT") {
      const value = t.type === "checkbox" ? t.checked : t.value;
      mutate(() => set(p, value));
      if ($("editDialog").open) renderEdit();
    } else if (mode === "sports" && tabs[mode] === "schedule") {
      renderContent();
      renderPreview();
    }
  });
  $("ratio").onchange = (e) =>
    mutate(() => (S().format = e.target.value), false);
  function save(blob, name) {
    let url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function fileBase() {
    const s = S(),
      name = (mode === "sports" ? s.week : s.date) || s.title;
    return (
      "The_BAY_" +
      mode +
      "_" +
      name
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 65)
    );
  }
  function exportRaster(
    type,
    s = S(),
    k = mode,
    a = assets(),
    base = fileBase(),
  ) {
    const f = s.format || "portrait",
      [w, h] = R.FORMATS[f] || R.FORMATS.portrait;
    const svg = R.svg(s, a, k, f),
      url = URL.createObjectURL(
        new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
      );
    const image = new Image();
    notify("Đang xuất ảnh…");
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = w * 2;
        canvas.height = h * 2;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = s.navy;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        if (type === "pdf") {
          const doc = new jspdf.jsPDF({ unit: "pt", format: [w / 2, h / 2] });
          doc.addImage(
            canvas.toDataURL("image/jpeg", 0.98),
            "JPEG",
            0,
            0,
            w / 2,
            h / 2,
          );
          doc.save(base + ".pdf");
          URL.revokeObjectURL(url);
          notify("Đã xuất PDF.");
          return;
        }
        canvas.toBlob(
          (b) => {
            URL.revokeObjectURL(url);
            if (b) {
              save(b, base + "." + type);
              notify(
                "Đã xuất " +
                  type.toUpperCase() +
                  " " +
                  canvas.width +
                  " × " +
                  canvas.height +
                  ".",
              );
            } else notify("Không xuất được ảnh.");
          },
          type === "jpg" ? "image/jpeg" : "image/png",
          0.92,
        );
      } catch (e) {
        URL.revokeObjectURL(url);
        notify("Xuất ảnh không thành công. Thử SVG.");
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      notify("Không đọc được ảnh trong poster.");
    };
    image.src = url;
  }
  function makeCaption() {
    const a = S();
    let t =
      a.title +
      " — " +
      a.venue +
      "\n" +
      (mode === "sports" ? a.week : a.date) +
      "\n\n";
    if (mode === "sports") {
      for (const sec of a.sections) {
        const rows = sec.rows.filter((r) => R.eligible(a, sec, r));
        if (rows.length)
          t +=
            "🏆 " +
            sec.name +
            "\n" +
            rows
              .map(
                (r) =>
                  r.date + " | " + r.time + " | " + r.home + " vs " + r.away,
              )
              .join("\n") +
            "\n\n";
      }
      t += a.timezone;
    } else if (mode === "movie") {
      t +=
        a.films.map((f) => "🎬 " + f.time + " — " + f.name).join("\n") +
        "\n\n" +
        [a.entry, a.popcorn, a.footer].filter(Boolean).join(" · ");
    } else
      t += [a.headline, a.description, a.highlight, a.cta, a.footer]
        .filter(Boolean)
        .join("\n");
    return t + "\n\n📍 " + a.address;
  }
  async function copyCaption() {
    const t = makeCaption();
    try {
      await navigator.clipboard.writeText(t);
      notify("Đã sao chép caption.");
    } catch (e) {
      const input = document.createElement("textarea");
      input.value = t;
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand("copy");
      input.remove();
      notify(ok ? "Đã sao chép caption." : "Trình duyệt không cho sao chép.");
    }
  }
  function projectLabel() {
    return (
      modes[mode].label +
      " — " +
      (mode === "sports" ? S().week : S().date || S().title)
    );
  }
  function fmtDate(n) {
    try {
      return new Date(n).toLocaleString("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      });
    } catch (e) {
      return "";
    }
  }
  function showProjects() {
    const sorted = [...projects].sort((a, b) => b.updated - a.updated);
    $("projects-body").innerHTML =
      '<p class="hint">Lưu các phiên bản theo tuần. Các mẫu chỉ lưu trong trình duyệt trên thiết bị này.</p>' +
      (sorted.length
        ? sorted
            .map(
              (p) =>
                '<div class="project-item"><div class="project-name"><strong>' +
                esc(p.name) +
                "</strong><small>" +
                esc(
                  p.mode === "design"
                    ? "Thiết kế tự do"
                    : modes[p.mode]?.label || p.mode,
                ) +
                " · " +
                dateLabel(weekOf(p)) +
                " · " +
                fmtDate(p.updated) +
                '</small></div><div class="project-item-buttons"><button class="btn small dark" data-action="project-open" data-id="' +
                esc(p.id) +
                '">Mở</button><button class="btn small danger" data-action="project-delete" data-id="' +
                esc(p.id) +
                '">Xóa</button></div></div>',
            )
            .join("")
        : '<div class="empty">Chưa có mẫu nào. Lưu bản poster đang chỉnh để dùng lại.</div>');
    openDialog("projectsDialog");
  }
  $("saveForm").onsubmit = async (e) => {
    e.preventDefault();
    const name = $("project-name").value.trim();
    if (!name) return;
    const weekStart = monday($("project-week").value),
      p = {
        id: "project-" + uid(),
        name,
        mode,
        weekStart,
        updated: Date.now(),
        state: { ...clone(S()), archiveWeek: weekStart },
        assets: clone(customAssets),
      };
    projects.push(p);
    const ok = await dbPut("projects", projects);
    if (!ok) {
      projects.pop();
      notify("Không lưu được, hãy tải file JSON.");
      return;
    }
    closeDialog("saveDialog");
    archiveWeek = weekStart;
    if (view === "archive") renderArchive();
    if ($("projectsDialog").open) showProjects();
    notify("Đã lưu mẫu vào tuần " + dateLabel(weekStart) + ".");
  };
  $("import-json").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const v = JSON.parse(await f.text());
      let k = v.mode && modes[v.mode] ? v.mode : "sports",
        x = v.version === 2 ? v.project : v;
      if (!valid(k, x)) throw Error();
      mode = k;
      record();
      drafts[k] = fillState(k, v.version === 2 ? x : R.migrate(x));
      if (v.assets && typeof v.assets === "object")
        Object.assign(customAssets, v.assets);
      closeDialog("projectsDialog");
      setView("editor");
      persist();
      notify("Đã mở file mẫu.");
    } catch (e) {
      notify("File JSON không hợp lệ.");
    } finally {
      $("import-json").value = "";
    }
  };
  $("undo").onclick = () => {
    if (!histories[mode].length) return;
    redoes[mode].push(clone(S()));
    drafts[mode] = histories[mode].pop();
    lastEdit = null;
    render();
    persist();
    notify("Đã hoàn tác.");
  };
  $("redo").onclick = () => {
    if (!redoes[mode].length) return;
    histories[mode].push(clone(S()));
    drafts[mode] = redoes[mode].pop();
    lastEdit = null;
    render();
    persist();
    notify("Đã làm lại.");
  };
  document.addEventListener("click", async (e) => {
    const t = e.target.closest(
      "[data-action],[data-mode],[data-tab],[data-filter],[data-close]",
    );
    if (!t) return;
    if (t.dataset.close) {
      closeDialog(t.dataset.close);
      return;
    }
    if (t.dataset.mode && modes[t.dataset.mode]) {
      mode = t.dataset.mode;
      filter = "all";
      lastEdit = null;
      render();
      persist();
      return;
    }
    if (t.dataset.tab) {
      tabs[mode] = t.dataset.tab;
      renderMode();
      renderContent();
      renderPreview();
      return;
    }
    if (t.dataset.filter) {
      filter = t.dataset.filter;
      renderContent();
      renderPreview();
      return;
    }
    const act = t.dataset.action,
      id = t.dataset.id,
      i = +t.dataset.index,
      va = t.dataset.value;
    if (act === "part-toggle") {
      if (partActive()) {
        partMode = null;
        renderPartUI();
      } else {
        partMode = mode;
        partSelected = "";
        partKeepRatio = true;
        tabs[mode] = "design";
        render();
        persist();
      }
      return;
    }
    if (partActive() && ["part-reset","part-style-reset","part-center-x","part-center-y"].includes(act)) {
      const g = partElement(), id = partSelected;
      if (!g) return;
      if (act === "part-reset") mutate(() => { delete S().moves?.[id]; }, false);
      else if (act === "part-style-reset") mutate(() => { delete S().partStyles?.[id]; }, false);
      else {
        const base = partBase(g);
        if (!base) return;
        const box = R.partBox(base, S().moves?.[id]);
        if (act === "part-center-x") box.x = (R.W - box.w) / 2;
        else box.y = (R.H - box.h) / 2;
        setPartBox(g, box);
      }
      return;
    }
    if (act === "archive") {
      setView("archive");
      return;
    }
    if (act === "editor") {
      setView("editor");
      return;
    }
    if (act === "week-prev" || act === "week-next") {
      archiveWeek = addDays(archiveWeek, act === "week-prev" ? -7 : 7);
      renderArchive();
      return;
    }
    if (act === "week-export") {
      exportWeek();
      return;
    }
    if (act === "week-jump" || act === "week-upcoming") {
      archiveWeek = act === "week-jump" ? va : upcomingWeek();
      renderArchive();
      return;
    }
    if (act === "archive-open") {
      openArchiveEntry(entryById(id));
      return;
    }
    if (act === "archive-zoom") {
      const p = entryById(id);
      if (!p) return;
      $("zoom-poster").innerHTML =
        p.mode === "design"
          ? K.svg(p.state, K.archiveAssets(p))
          : p.original
            ? '<img class="archive-original-img" src="' +
              esc(p.original) +
              '" alt="' +
              esc(p.name) +
              '">'
            : R.svg(
                p.state,
                {
                  ...assets(),
                  ...Object.fromEntries(
                    Object.entries(p.assets || {}).map(([k, v]) => [k, v.src]),
                  ),
                },
                p.mode,
                p.state.format,
              );
      openDialog("zoomDialog");
      return;
    }
    if (act === "archive-download") {
      const p = entryById(id);
      if (!p) return;
      const name = "The_BAY_" + p.mode + "_" + weekOf(p);
      if (p.mode === "design") {
        try {
          notify("Đang xuất thiết kế…");
          K.download(
            await K.raster(p.state, K.archiveAssets(p), "png"),
            name + ".png",
          );
          notify("Đã xuất thiết kế PNG HD.");
        } catch (e) {
          notify("Không xuất được. Mở bản chỉnh sửa.");
        }
        return;
      }
      if (p.originalDownload) {
        const a = document.createElement("a");
        a.href = p.originalDownload;
        a.download = name + ".png";
        a.click();
        notify("Đang tải ảnh gốc.");
      } else
        exportRaster(
          "png",
          p.state,
          p.mode,
          {
            ...assets(),
            ...Object.fromEntries(
              Object.entries(p.assets || {}).map(([k, v]) => [k, v.src]),
            ),
          },
          name,
        );
      return;
    }
    if (act === "restore-film-bg") {
      mutate(() => (S().background = "movie_cinema_newyear"));
      return;
    }
    if (act === "plain-film-bg") {
      mutate(() => (S().background = ""));
      return;
    }
    if (act === "match-edit") {
      openMatch(id);
      return;
    }
    if (act === "league-edit") {
      openLeague(i);
      return;
    }
    if (act === "film-edit") {
      openFilm(i);
      return;
    }
    if (act === "match-add") {
      let r = newMatch();
      mutate(() => S().sections[i].rows.push(r));
      openMatch(r.id);
      return;
    }
    if (act === "league-add") {
      const sec = {
        id: "league-" + uid(),
        name: "NEW LEAGUE",
        type: "football",
        rows: [],
      };
      mutate(() => S().sections.push(sec));
      openLeague(S().sections.length - 1);
      return;
    }
    if (act === "league-delete") {
      if (confirm("Xóa giải đấu và các trận?")) {
        mutate(() => S().sections.splice(i, 1));
        closeDialog("editDialog");
      }
      return;
    }
    if (
      [
        "feature",
        "move-up",
        "move-down",
        "match-copy",
        "match-delete",
      ].includes(act)
    ) {
      const x = matchAt(id);
      if (!x) return;
      if (act === "feature") {
        mutate(() => {
          S().featureId = id;
          S().showFeature = true;
          x.row.enabled = true;
        });
        if ($("editDialog").open) renderEdit();
        return;
      }
      if (act === "match-delete") {
        if (confirm("Xóa trận này khỏi mẫu?")) {
          mutate(() => x.sec.rows.splice(x.j, 1));
          closeDialog("editDialog");
        }
        return;
      }
      if (act === "match-copy") {
        let cp = { ...clone(x.row), id: "match-" + uid() };
        mutate(() => x.sec.rows.splice(x.j + 1, 0, cp));
        openMatch(cp.id);
        return;
      }
      let n = x.j + (act === "move-up" ? -1 : 1);
      if (n >= 0 && n < x.sec.rows.length) {
        mutate(() => {
          [x.sec.rows[x.j], x.sec.rows[n]] = [x.sec.rows[n], x.sec.rows[x.j]];
        });
        renderEdit();
      }
      return;
    }
    if (["safe-select", "hide-late", "hide-all"].includes(act)) {
      mutate(() =>
        S().sections.forEach((sec) =>
          sec.rows.forEach((row) => {
            if (
              act === "hide-all" ||
              (act === "hide-late" && R.late(S(), sec, row))
            )
              row.enabled = false;
            else if (
              act === "safe-select" &&
              R.complete(row) &&
              !R.late(S(), sec, row)
            )
              row.enabled = true;
          }),
        ),
      );
      return;
    }
    if (act === "film-add") {
      if (S().films.length >= 4) return;
      mutate(() =>
        S().films.push({
          id: "film-" + uid(),
          name: "MOVIE TITLE",
          time: "19:00",
          subtitle: "",
          art: "",
        }),
      );
      openFilm(S().films.length - 1);
      return;
    }
    if (act === "film-delete") {
      if (confirm("Xóa suất chiếu này?")) {
        mutate(() => S().films.splice(i, 1));
        closeDialog("editDialog");
      }
      return;
    }
    if (act === "film-copy") {
      if (S().films.length >= 4) return;
      mutate(() =>
        S().films.splice(i + 1, 0, {
          ...clone(S().films[i]),
          id: "film-" + uid(),
        }),
      );
      openFilm(i + 1);
      return;
    }
    if (act === "film-up" || act === "film-down") {
      const n = i + (act === "film-up" ? -1 : 1);
      if (n >= 0 && n < S().films.length) {
        mutate(() => {
          [S().films[n], S().films[i]] = [S().films[i], S().films[n]];
        });
        openFilm(n);
      }
      return;
    }
    if (act === "event-preset") {
      mutate(() => (S().title = va));
      return;
    }
    if (act === "theme") {
      const p = palettes[va];
      if (p)
        mutate(() => {
          const { label, ...colors } = p;
          Object.assign(S(), colors, { theme: va });
          if (mode === "sports" && themes[va]) Object.assign(S(), styleFor(va));
        });
      return;
    }
    if (act === "reset-text-style" && ["titleTextColor", "bodyTextColor"].includes(va)) {
      mutate(() => delete S()[va]);
      return;
    }
    if (act === "pan-background") {
      mutate(() => {
        const s = S();
        const clamp = v => Math.max(0, Math.min(100, v));
        s.backgroundZoom = Math.max(125, Number(s.backgroundZoom) || 100);
        s.backgroundX = clamp((Number(s.backgroundX ?? 50) || 0) +
          (va === "left" ? 10 : va === "right" ? -10 : 0));
        s.backgroundY = clamp((Number(s.backgroundY ?? 50) || 0) +
          (va === "up" ? 10 : va === "down" ? -10 : 0));
      });
      return;
    }
    if (act === "reset-background-position") {
      mutate(() => {
        Object.assign(S(), { backgroundZoom: 100, backgroundX: 50, backgroundY: 50 });
        for (const key of Object.keys(S().moves || {}))
          if (/^(Custom background|Background photo)-/.test(key)) delete S().moves[key];
      });
      return;
    }
    if (act === "clear-image") {
      mutate(() => set(t.dataset.pathAction, ""));
      if ($("editDialog").open) renderEdit();
      return;
    }
    if (act === "restore-brand") {
      mutate(() => (S().brand = "bay"));
      return;
    }
    if (act === "reset") {
      if (
        confirm(
          "Đặt lại " + modes[mode].label + "? Bản mẫu đã lưu không bị xóa.",
        )
      ) {
        mutate(() => (drafts[mode] = fillState(mode, defaults[mode])));
        notify("Đã đặt lại mẫu.");
      }
      return;
    }
    if (act === "projects") {
      showProjects();
      return;
    }
    if (act === "save-project") {
      $("project-name").value = projectLabel();
      $("project-week").value = S().archiveWeek || archiveWeek;
      openDialog("saveDialog");
      requestAnimationFrame(() => $("project-name").select());
      return;
    }
    if (act === "project-open") {
      const p = projects.find((x) => x.id === id);
      if (p?.mode === "design") {
        openArchiveEntry(p);
        return;
      }
      if (p && valid(p.mode, p.state)) {
        mode = p.mode;
        record();
        drafts[mode] = fillState(mode, p.state);
        Object.assign(customAssets, p.assets || {});
        filter = "all";
        closeDialog("projectsDialog");
        setView("editor");
        persist();
        notify("Đã mở mẫu " + p.name + ".");
      }
      return;
    }
    if (act === "project-delete") {
      if (!confirm("Xóa bản mẫu đã lưu?")) return;
      const old = projects;
      projects = projects.filter((p) => p.id !== id);
      if (!(await dbPut("projects", projects))) {
        projects = old;
        notify("Không xóa được.");
      }
      showProjects();
      if (view === "archive") renderArchive();
      return;
    }
    if (act === "export-dialog") {
      openDialog("exportDialog");
      return;
    }
    if (act === "zoom") {
      $("zoom-poster").innerHTML = R.svg(S(), assets(), mode, S().format);
      openDialog("zoomDialog");
      return;
    }
    if (act === "png" || act === "jpg") {
      exportRaster(act);
      return;
    }
    if (act === "svg") {
      save(
        new Blob([R.svg(S(), assets(), mode, S().format)], {
          type: "image/svg+xml;charset=utf-8",
        }),
        fileBase() + ".svg",
      );
      notify("Đã xuất SVG.");
      return;
    }
    if (act === "json") {
      save(
        new Blob(
          [
            JSON.stringify(
              { version: 2, mode, project: S(), assets: customAssets },
              null,
              2,
            ),
          ],
          { type: "application/json" },
        ),
        fileBase() + ".json",
      );
      notify("Đã tải file mẫu.");
      return;
    }
    if (act === "caption") {
      copyCaption();
      return;
    }
  });
  $("poster").addEventListener("click", (e) => {
    if (partActive()) return;
    const el = e.target.closest("[data-edit]"),
      key = el?.dataset.edit;
    if (!key) return;
    if (key.startsWith("films.") && mode === "movie") {
      openFilm(+key.split(".")[1]);
      return;
    }
    tabs[mode] = "content";
    renderMode();
    renderContent();
    const f = document.querySelector(
      '#editor-content [data-path="' + CSS.escape(key) + '"]',
    );
    if (f) {
      f.scrollIntoView({ behavior: "smooth", block: "nearest" });
      f.focus();
      if (f.type === "text") f.select();
    }
  });
  const hub = $("hub"),
    choices = $("choices"),
    themes = {
      classic: "Classic Navy & Gold",
      newyear: "New Year Edition · Theo ảnh mẫu",
      stadium: "Stadium Edition",
      tropical: "Tropical Edition",
    };
  function locks(s) {
    return { bg: true, brand: true, layout: false, decor: false, ...s.locks };
  }
  function panel(title, html) {
    $("hubTitle").textContent = title;
    choices.innerHTML = html;
    if (!hub.open) hub.showModal();
    choices.scrollTop = 0;
  }
  function editCurrent(fn) {
    hub.close();
    mutate(fn);
    setView("editor");
  }
  function styleFor(id) {
    return {
      ...palettes.newyear,
      theme: id,
      layout: id === "newyear" ? R.referenceSports().layout : "",
      background: id !== "newyear" && baseAssets["bg_" + id] ? "bg_" + id : "",
    };
  }
  function dateText(day, opt) {
    return new Date(day + "T12:00Z")
      .toLocaleDateString("en-GB", { timeZone: "UTC", ...opt })
      .toUpperCase();
  }
  function copyWeek(k, start) {
    const s = clone(drafts[k]);
    s.archiveWeek = start;
    const day = (i) => addDays(start, i),
      full = (i) =>
        dateText(day(i), { day: "numeric", month: "short", year: "numeric" });
    const weekday = (value, def) => {
      const i = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].indexOf(
        String(value).trim().slice(0, 3).toUpperCase(),
      );
      return i < 0 ? def : i;
    };
    if (k === "sports") {
      s.week = full(0) + " – " + full(6);
      for (const sec of s.sections)
        for (const r of sec.rows) {
          const i = weekday(r.date, -1);
          if (i < 0) {
            r.date = "TBD";
            r.enabled = false;
          } else
            r.date =
              dateText(day(i), { weekday: "short" }) +
              ", " +
              dateText(day(i), { month: "short" }) +
              " " +
              Number(day(i).slice(-2));
        }
    } else if (k === "movie") {
      const i = weekday(s.date, 2);
      s.date = dateText(day(i), { weekday: "long" }) + ", " + full(i);
      if (/202[0-9]/.test(s.tagline)) s.tagline = "AT THE BAY SPORTS BAR";
    } else s.date = full(0);
    return {
      id: "project-" + uid(),
      mode: k,
      weekStart: start,
      name: "Nháp · " + modes[k].label + " · " + dateLabel(start),
      updated: Date.now(),
      state: s,
      assets: clone(customAssets),
    };
  }
  function weeks(single) {
    const start = single
      ? addDays(S().archiveWeek || seedWeek, 7)
      : upcomingWeek();
    panel(
      single ? "Nhân bản poster" : "Upcoming Weeks",
      '<label>Chọn ngày trong tuần <input id="newweek" type="date" value="' +
        start +
        '"></label><p>Giữ thiết kế và nội dung mẫu. Kiểm tra lại lịch trước khi xuất. Trận không nhận diện được thứ sẽ ẩn và đánh dấu TBD. Ngày phim mặc định là thứ Tư nếu thiếu thứ.</p><button data-go="' +
        (single ? "one" : "both") +
        '">' +
        (single ? "Tạo bản sao" : "Tạo cặp Sports + Movie") +
        "</button>" +
        Array.from({ length: 6 }, (_, i) => {
          const d = addDays(upcomingWeek(), 7 * i),
            list = archiveEntries().filter((p) => weekOf(p) === d);
          return (
            '<div><button data-go="visit" data-day="' +
            d +
            '">' +
            dateLabel(d) +
            " – " +
            dateLabel(addDays(d, 6)) +
            "</button>" +
            ["sports", "movie"]
              .map((k) =>
                list.some((p) => p.mode === k)
                  ? " ✓ " + modes[k].label
                  : " · Thiếu " + modes[k].label,
              )
              .join("") +
            "</div>"
          );
        }).join(""),
    );
  }
  const btn = (go, label, key = "") =>
    '<button data-go="' +
    go +
    '" data-key="' +
    esc(key) +
    '">' +
    label +
    "</button>";
  function layers() {
    panel(
      "Lớp thiết kế",
      "<p>Đánh dấu để cố định vị trí. Kéo trực tiếp trên poster để di chuyển lớp đã mở khóa.</p>" +
        Object.entries({
          bg: "Nền",
          brand: "Logo quán",
          layout: "Bố cục & nội dung",
          decor: "Trang trí",
        })
          .map(
            ([k, v]) =>
              '<label><input type="checkbox" data-lock="' +
              k +
              '" ' +
              (locks(S())[k] ? "checked" : "") +
              "> " +
              v +
              "</label>",
          )
          .join("") +
        btn("auto", "Tự căn bố cục") +
        btn("resetMoves", "Đặt lại vị trí / cỡ lớp mở khóa") +
        (S().decals || [])
          .map(
            (d, i) =>
              "<div>" +
              esc(
                K.stickers.find((x) => x.id === d.key)?.name ||
                  assetName(d.key),
              ) +
              btn("grow", "+ ", i) +
              btn("shrink", "−", i) +
              btn("remove", "Xóa", i) +
              "</div>",
          )
          .join(""),
    );
  }
  choices.onchange = (e) => {
    const k = e.target.dataset.lock;
    if (k) mutate(() => (S().locks = { ...locks(S()), [k]: e.target.checked }));
  };
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-go]");
    if (!b) return;
    const { go, key, day } = b.dataset;
    if (go === "sports" || go === "movie") {
      mode = go;
      filter = "all";
      tabs[mode] = "schedule";
      setView("editor");
      persist();
    }
    if (go === "pdf") {
      closeDialog("exportDialog");
      exportRaster("pdf");
    }
    if (go === "weeks" || go === "duplicate") weeks(go === "duplicate");
    if (go === "visit") {
      hub.close();
      archiveWeek = day;
      setView("archive");
    }
    if (go === "one" || go === "both") {
      if (!$("newweek").value) return $("newweek").focus();
      const d = monday($("newweek").value),
        entries = (go === "one" ? [mode] : ["sports", "movie"]).map((k) =>
          copyWeek(k, d),
        );
      b.disabled = true;
      const next = projects.concat(entries);
      if (!(await dbPut("projects", next))) {
        b.disabled = false;
        return panel("Chưa lưu được", "Kiểm tra dung lượng thiết bị.");
      }
      projects = next;
      archiveWeek = d;
      hub.close();
      if (go === "one") openArchiveEntry(entries[0]);
      else setView("archive");
    }
    if (go === "reference-sports") {
      openArchiveEntry(prepared[0]);
      return;
    }
    if (go === "templates")
      panel(
        "Template Library · Sports Events",
        '<p>Áp dụng cho lịch thể thao, giữ nguyên các trận và sticker.</p><div class="tiles themes">' +
          Object.entries(themes)
            .map(([id, name]) =>
              btn(
                "apply",
                R.svg(
                  { ...drafts.sports, ...styleFor(id) },
                  assets(),
                  "sports",
                ) + name,
                id,
              ),
            )
            .join("") +
          '</div><a class="btn" href="kit.html">Mẫu khác & khung trống</a>',
      );
    if (go === "apply") {
      mode = "sports";
      editCurrent(() => Object.assign(S(), styleFor(key)));
    }
    if (go === "assets") {
      const grid = (items, g) =>
        '<div class="tiles">' +
        items
          .filter((x) => getLogo(x.id))
          .map((x) =>
            btn(
              g,
              '<img src="' + esc(getLogo(x.id)) + '">' + esc(x.name),
              x.id,
            ),
          )
          .join("") +
        "</div>";
      panel(
        "Asset Library · " + modes[mode].label,
        "<h3>Ảnh nền</h3>" +
          btn("background", "Bỏ ảnh nền") +
          grid(K.backgrounds, "background") +
          "<h3>Sticker & khung</h3>" +
          btn("add", "Viền vàng", "frame") +
          grid(K.stickers, "add") +
          "<h3>Logo & quốc kỳ</h3>" +
          grid(
            Object.keys(window.BAY_ASSETS).map((id) => ({
              id,
              name: assetName(id),
            })),
            "add",
          ),
      );
    }
    if (go === "background") editCurrent(() => (S().background = key));
    if (go === "add")
      editCurrent(() => {
        (S().decals ??= []).push({ id: uid(), key, size: 150 });
        S().locks = { ...locks(S()), decor: false };
      });
    if (go === "layers") layers();
    if (["grow", "shrink", "remove"].includes(go) && !locks(S()).decor) {
      mutate(() => {
        const a = S().decals;
        if (go === "remove") a.splice(+key, 1);
        else
          a[key].size = Math.min(
            1080,
            Math.max(32, a[key].size + (go === "grow" ? 30 : -30)),
          );
      });
      layers();
    }
    if (go === "auto" || go === "resetMoves") {
      if (go === "auto" && locks(S()).layout) return layers();
      editCurrent(() => {
        for (const g of $("poster").querySelectorAll("[data-part]"))
          if (
            !locks(S())[g.dataset.layer] &&
            (go === "resetMoves" || g.dataset.layer === "layout")
          )
            delete S().moves?.[g.dataset.part];
      });
    }
    if (go === "brand")
      panel(
        "Brand Settings",
        '<p>Áp dụng cho các bản nháp hiện tại. Poster trong kho giữ nguyên.</p><label>Địa chỉ <input style="width:100%" id="addressNew" value="' +
          esc(S().address) +
          '"></label><label>Logo <input type="file" id="logoNew" accept="image/png,image/jpeg,image/webp"></label>' +
          btn("saveBrand", "Áp dụng cho mọi loại poster"),
      );
    if (go === "saveBrand") {
      const f = $("logoNew").files[0],
        address = $("addressNew").value.trim();
      if (!address) return;
      let brand = S().brand;
      if (f) {
        if (!/^image\/(png|jpeg|webp)$/.test(f.type))
          return panel("Logo", "Chọn PNG, JPG hoặc WebP.");
        brand = await K.readData(f);
      }
      for (const k of Object.keys(drafts)) {
        histories[k].push(clone(drafts[k]));
        redoes[k] = [];
        Object.assign(drafts[k], { address, brand });
      }
      hub.close();
      render();
      persist();
      setView("editor");
    }
  });
  let drag = null,
    blockClick = false;
  const poster = $("poster");
  poster.onpointerdown = (e) => {
    blockClick = false;
    if (e.button !== 0) return;
    const active = partActive(), handle = active ? e.target.closest("[data-resize-handle]")?.dataset.resizeHandle : null,
      g = handle ? partElement() : e.target.closest("[data-part]");
    if (!g || (!active && locks(S())[g.dataset.layer])) return;
    if (active && !handle) selectPart(g);
    const matrix = g.parentNode.getScreenCTM(),
      base = partBase(g);
    if (!matrix || !base) return;
    const inv = matrix.inverse(),
      point = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(inv);
    const pos = R.partMove(S().moves?.[g.dataset.part]);
    drag = {
      g,
      point,
      start: point(e),
      pos, base, handle,
      box:R.partBox(base,pos), keep:partKeepRatio, state:S(),
    };
    if (active) e.preventDefault();
  };
  poster.onpointermove = (e) => {
    if (!drag || !e.buttons) return;
    const { g, point, start, pos, base, box, handle, keep } = drag,
      p = point(e),
      dx = p.x - start.x,
      dy = p.y - start.y;
    if (!drag.next && Math.hypot(dx, dy) < 3) return;
    poster.setPointerCapture(e.pointerId);
    blockClick = true;
    drag.next = handle
      ? R.moveForBox(base, R.resizePartBox(base, box, handle, dx, dy, keep))
      : R.partMove({...pos, x: Math.round(pos.x + dx), y: Math.round(pos.y + dy)});
    g.setAttribute("transform", R.partTransform(drag.next));
    if (partActive()) {
      drawPartSelection(g, drag.next);
      syncPartFields(g, drag.next);
    }
  };
  document.addEventListener("pointerup", () => {
    if (drag?.next && drag.state === S())
      mutate(() => {
        (S().moves ??= {})[drag.g.dataset.part] = drag.next;
      }, false);
    drag = null;
  });
  document.addEventListener("pointercancel", () => {
    if (drag) renderPreview();
    drag = null;
  });
  poster.addEventListener(
    "click",
    (e) => {
      if (blockClick) e.stopImmediatePropagation();
    },
    true,
  );
  (async () => {
    await prepareArtwork();
    Object.assign(baseAssets, await K.loadAssets());
    drafts.sports = clone(prepared[0].state);
    drafts.movie.archiveWeek = seedWeek;
    db = await dbOpen();
    let saved = await dbGet("draft");
    if (saved?.drafts) {
      for (const k of Object.keys(defaults))
        if (valid(k, saved.drafts[k]))
          drafts[k] =
            k === "sports" && isOldSample(saved.drafts[k])
              ? clone(prepared[0].state)
              : fillState(k, saved.drafts[k]);
      if (modes[saved.mode]) mode = saved.mode;
      if (saved.customAssets) customAssets = saved.customAssets;
      if (saved.tabs)
        for (const k of Object.keys(tabs))
          if (modes[k].tabs.some((x) => x[0] === saved.tabs[k]))
            tabs[k] = saved.tabs[k];
    } else {
      try {
        let old = JSON.parse(
          localStorage.getItem("the-bay-poster-studio-v1") || "null",
        );
        if (valid("sports", old))
          drafts.sports = fillState("sports", R.migrate(old));
      } catch (e) {}
    }
    const list = await dbGet("projects");
    if (Array.isArray(list)) projects = list;
    if (
      drafts.movie.films?.length === 2 &&
      drafts.movie.films.every((f) => /^MOVIE TITLE/i.test(f.name) && !f.art)
    ) {
      drafts.movie = fillState("movie", R.MOVIE);
    }
    if (location.search === "?ai=apply") {
      try {
        const image = JSON.parse(sessionStorage.getItem("bay-apply"));
        if (
          image &&
          Object.hasOwn(drafts, image.mode) &&
          /^data:image\/(jpeg|png);base64,/.test(image.url)
        ) {
          mode = image.mode;
          record();
          S().background = image.url;
          const ok = await dbPut("draft", { mode, drafts, customAssets, tabs });
          if (ok) sessionStorage.removeItem("bay-apply");
          notify(
            ok
              ? "Đã áp dụng nền AI. Bấm Hoàn tác để trở lại nền trước."
              : "Chưa lưu được nền AI.",
          );
        }
      } catch {
        notify("Không mở được ảnh đã chọn.");
      }
    }
    const route = new URLSearchParams(location.search);
    if (route.get("sports") === "reference") {
      archiveWeek = seedWeek;
      openArchiveEntry(prepared[0]);
      return;
    }
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(route.get("archive") || "") &&
      !Number.isNaN(Date.parse(route.get("archive")))
    ) {
      archiveWeek = monday(route.get("archive"));
    }
    setView(route.has("archive") ? "archive" : "editor");
    persist();
  })();
})();
