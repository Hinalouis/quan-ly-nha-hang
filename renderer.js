(function (g) {
  const W = 1080,
    H = 1350;
  const DEFAULT = {
    title: "UPCOMING EVENTS",
    venue: "AT THE BAY SPORTS BAR",
    week: "28 DEC 2026 – 3 JAN 2027",
    timezone: "ALL TIMES VIETNAM (UTC+7)",
    address: "117A NGUYEN DINH CHIEU, MUI NE, LAM DONG",
    close: "23:00",
    minutes: 135,
    featureId: "bri-mun",
    showFeature: true,
    brand: "bay",
    theme: "newyear",
    navy: "#081B3A",
    panel: "#FFF9ED",
    gold: "#F0C85A",
    ink: "#0B2143",
    background: "",
    sections: [
      {
        id: "pl",
        name: "PREMIER LEAGUE",
        type: "football",
        rows: [
          {
            id: "bri-mun",
            date: "SAT, JAN 2",
            time: "19:30",
            home: "Brighton",
            away: "Man United",
            homeLogo: "brighton",
            awayLogo: "man_united",
            enabled: true,
          },
          {
            id: "ars-ips",
            date: "SAT, JAN 2",
            time: "22:00",
            home: "Arsenal",
            away: "Ipswich",
            homeLogo: "arsenal",
            awayLogo: "ipswich",
            enabled: false,
          },
          {
            id: "liv-cov",
            date: "SAT, JAN 2",
            time: "22:00",
            home: "Liverpool",
            away: "Coventry",
            homeLogo: "liverpool",
            awayLogo: "coventry",
            enabled: false,
          },
          {
            id: "che-new",
            date: "SUN, JAN 3",
            time: "21:00",
            home: "Chelsea",
            away: "Newcastle",
            homeLogo: "chelsea",
            awayLogo: "newcastle",
            enabled: false,
          },
          {
            id: "mci-tot",
            date: "SUN, JAN 3",
            time: "23:30",
            home: "Man City",
            away: "Tottenham",
            homeLogo: "man_city",
            awayLogo: "tottenham",
            enabled: false,
          },
        ],
      },
      {
        id: "efl",
        name: "EFL CHAMPIONSHIP",
        type: "football",
        rows: [
          {
            id: "mil-wol",
            date: "FRI, JAN 1",
            time: "19:30",
            home: "Millwall",
            away: "Wolves",
            homeLogo: "millwall",
            awayLogo: "wolves",
            enabled: true,
          },
          {
            id: "bri-whu",
            date: "FRI, JAN 1",
            time: "22:00",
            home: "Bristol City",
            away: "West Ham",
            homeLogo: "bristol_city",
            awayLogo: "west_ham",
            enabled: false,
          },
        ],
      },
      {
        id: "bbl",
        name: "BIG BASH LEAGUE",
        type: "cricket",
        rows: [
          {
            id: "bhe-ast",
            date: "MON, DEC 28",
            time: "15:15",
            home: "Brisbane Heat",
            away: "Adelaide Strikers",
            homeLogo: "brisbane_heat",
            awayLogo: "adelaide_strikers",
            enabled: true,
          },
          {
            id: "ast-mst",
            date: "THU, DEC 31",
            time: "15:15",
            home: "Adelaide Strikers",
            away: "Melbourne Stars",
            homeLogo: "adelaide_strikers",
            awayLogo: "melbourne_stars",
            enabled: true,
          },
          {
            id: "bhe-hob",
            date: "FRI, JAN 1",
            time: "15:15",
            home: "Brisbane Heat",
            away: "Hobart Hurricanes",
            homeLogo: "brisbane_heat",
            awayLogo: "hobart_hurricanes",
            enabled: true,
          },
          {
            id: "syt-pes",
            date: "SAT, JAN 2",
            time: "15:15",
            home: "Sydney Thunder",
            away: "Perth Scorchers",
            homeLogo: "sydney_thunder",
            awayLogo: "perth_scorchers",
            enabled: true,
          },
        ],
      },
      {
        id: "test",
        name: "TEST CRICKET",
        type: "cricket",
        rows: [
          {
            id: "sa-eng",
            date: "3RD TEST · 3–7 JAN 2027",
            time: "15:30",
            home: "South Africa",
            away: "England",
            homeLogo: "south_africa",
            awayLogo: "england",
            enabled: true,
          },
        ],
      },
    ],
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function timeMin(v) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(v || "");
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }
  function asDay(v) {
    return v < 360 ? v + 1440 : v;
  }
  function endTime(s, r) {
    const t = timeMin(r.time);
    return t === null
      ? null
      : asDay(t) + Math.max(1, Math.min(600, +r.duration || +s.minutes || 135));
  }
  function endLabel(n) {
    if (n === null) return "—";
    return (
      String(Math.floor(n / 60) % 24).padStart(2, "0") +
      ":" +
      String(n % 60).padStart(2, "0")
    );
  }
  function complete(row) {
    return (
      !!row.home?.trim() && !!row.away?.trim() && timeMin(row.time) !== null
    );
  }
  function late(s, sec, row) {
    if (timeMin(row.time) === null) return false;
    const cut = timeMin(s.close);
    return cut !== null && endTime(s, row) > asDay(cut);
  }
  function eligible(s, sec, row) {
    return !!row.enabled && complete(row);
  }
  function migrate(s) {
    const out = clone(s);
    for (const sec of out.sections || [])
      for (const row of sec.rows || [])
        if (late(out, sec, row)) row.enabled = false;
    return out;
  }
  function selected(s) {
    let all = s.sections.flatMap((sec) =>
      sec.rows.filter((r) => eligible(s, sec, r)).map((row) => ({ sec, row })),
    );
    let featured = s.showFeature
      ? all.find((a) => a.row.id === s.featureId) ||
        all.find((a) => a.sec.type === "football") ||
        all[0]
      : null;
    let groups = s.sections
      .map((sec) => ({
        ...sec,
        rows: sec.rows.filter(
          (r) => eligible(s, sec, r) && r.id !== featured?.row.id,
        ),
      }))
      .filter((sec) => sec.rows.length);
    return { all, featured, groups };
  }
  function wrapWords(value, max = 14) {
    let words = String(value).trim().split(/\s+/);
    if (String(value).length <= max || words.length <= 1)
      return [String(value)];
    let best = 1,
      min = 1e9;
    for (let i = 1; i < words.length; i++) {
      let a = words.slice(0, i).join(" "),
        b = words.slice(i).join(" ");
      let k =
        Math.abs(a.length - b.length) +
        Math.max(0, a.length - max, b.length - max) * 3;
      if (k < min) {
        best = i;
        min = k;
      }
    }
    return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  }
  function makeElements(s, assets) {
    const els = [];
    const R = (name, x, y, w, h, fill, r = 0, stroke = "", sw = 0) =>
      els.push({ t: "rect", name, x, y, w, h, fill, r, stroke, sw });
    const L = (name, x1, y1, x2, y2, stroke, sw = 1, opacity = 1) =>
      els.push({ t: "line", name, x1, y1, x2, y2, stroke, sw, opacity });
    const T = (name, value, x, y, w, h, size, color, spec = {}) => {
      let words = Array.isArray(value) ? value : [String(value)];
      let max = words.reduce((a, b) => Math.max(a, b.length), 0);
      let px = Math.min(
        size,
        w / (Math.max(max, 1) * 0.56),
        h / (words.length * 1.06),
      );
      els.push({
        t: "text",
        name,
        value: words,
        x,
        y,
        w,
        h,
        size: Math.round(px * 2) / 2,
        color,
        bold: spec.bold !== false,
        align: spec.align || "center",
        key: spec.key || "",
      });
    };
    const img = (name, key, x, y, w, h) => {
      const url = key?.startsWith("data:image/") ? key : assets[key];
      if (url) els.push({ t: "image", name, src: url, x, y, w, h });
    };
    const { navy, gold, panel, ink } = s;
    R("Background", 0, 0, W, H, navy);
    if (s.background) {
      img("Custom background", s.background, 0, 0, W, H);
      els[els.length - 1].fit = "cover";
    }
    if (s.background) R("Background veil", 0, 0, W, H, "#03153266");
    R("Top accent", 0, 0, W, 8, gold);
    if (s.theme === "newyear" || s.theme === "christmas") {
      for (const [cx, cy, r] of [
        [45, 30, 54],
        [826, 38, 42],
        [860, 154, 32],
        [76, 195, 35],
        [1035, 205, 25],
      ]) {
        for (let k = 0; k < 14; k++) {
          const a = (k * Math.PI) / 7,
            dx = Math.cos(a),
            dy = Math.sin(a);
          L(
            "Festive spark",
            cx + dx * r * 0.35,
            cy + dy * r * 0.35,
            cx + dx * r,
            cy + dy * r,
            gold,
            k % 3 === 0 ? 2.8 : 1.4,
            0.6,
          );
        }
      }
    }
    if (s.theme === "tropical") {
      for (let i = 0; i < 7; i++)
        L("Tropical sunlight", 10, 200, 100 + i * 100, 8, gold, 3, 0.24);
    }
    T("Title", s.title, 30, 22, 835, 78, 61, "#FFFFFF", { key: "title" });
    T("Venue", s.venue, 35, 96, 830, 55, 40, gold, { key: "venue" });
    img("The BAY brand logo", s.brand, 900, 18, 150, 145);
    R("Week band", 34, 164, 1012, 44, gold, 7);
    T("Week", s.week, 50, 165, 980, 42, 28, navy, { key: "week" });
    T("Timezone", s.timezone, 45, 211, 990, 21, 15, "#FFFFFF", {
      key: "timezone",
    });
    const { featured, groups } = selected(s);
    let start = 250;
    if (featured) {
      const { sec, row } = featured;
      R("Featured match panel", 28, start, 1024, 257, panel, 20, gold, 3);
      R("Match of the week ribbon", 350, start - 12, 380, 44, gold, 10);
      T(
        "Feature heading",
        "MATCH OF THE WEEK",
        360,
        start - 10,
        360,
        40,
        24,
        navy,
      );
      T("Feature league", sec.name, 362, start + 38, 356, 35, 22, ink);
      T("Feature date", row.date, 380, start + 78, 320, 31, 20, ink);
      R("Feature kickoff backing", 420, start + 115, 240, 62, navy, 9);
      T("Feature time", row.time, 420, start + 114, 240, 64, 37, gold);
      img("Featured home badge", row.homeLogo, 116, start + 30, 220, 153);
      img("Featured away badge", row.awayLogo, 744, start + 30, 220, 153);
      T(
        "Featured home team",
        wrapWords(row.home, 19),
        60,
        start + 184,
        332,
        56,
        29,
        ink,
      );
      T(
        "Featured away team",
        wrapWords(row.away, 19),
        688,
        start + 184,
        332,
        56,
        29,
        ink,
      );
      start += 273;
    }
    const end = 1265,
      gap = 12,
      bodyH = end - start;
    function renderCol(list, x, w) {
      if (!list.length) return;
      const head = 52;
      let rowCount = list.reduce((n, a) => n + a.rows.length, 0);
      let rh =
        (bodyH - (list.length - 1) * gap - list.length * head) /
        Math.max(1, rowCount);
      const cardH = (sec) => head + rh * sec.rows.length;
      let y = start;
      for (let sec of list) {
        let h = cardH(sec);
        R(sec.name + " card", x, y, w, h, panel, 14, gold, 2.3);
        R(sec.name + " header", x + 9, y + 9, w - 18, 38, navy, 6);
        T("Panel heading", sec.name, x + 15, y + 9, w - 30, 38, 23, "#FFFFFF");
        let ry = y + head;
        for (let j = 0; j < sec.rows.length; j++) {
          const from = els.length,
            row = sec.rows[j];
          let cy = ry + rh / 2;
          const lg = Math.min(94, Math.max(18, rh * 0.43));
          let ty =
            ry +
            (rh > 215 && w < 750
              ? 18
              : Math.max(1, (rh - (lg + Math.min(42, rh * 0.45))) / 2));
          const dayH = Math.min(32, rh * 0.35);
          R("Date backing", x + 14, ty, w - 28, dayH, gold, 7);
          T(
            "Match date",
            row.date,
            x + 21,
            ty,
            w * 0.61 - 20,
            dayH,
            Math.min(19, dayH * 0.65),
            navy,
            { align: "left" },
          );
          T(
            "Match time",
            row.time,
            x + w * 0.64,
            ty,
            w * 0.31 - 13,
            dayH,
            Math.min(22, dayH * 0.73),
            navy,
            { align: "right" },
          );
          const logosY = ty + dayH + Math.min(9, rh * 0.07);
          const side = (w - 32) / 2;
          if (rh > 215 && w < 750) {
            const logoSize = Math.min(130, rh * 0.43);
            const locY = ry + rh * 0.32;
            img(
              row.home + " logo",
              row.homeLogo,
              x + w * 0.25 - logoSize / 2,
              locY + (sec.id === "test" ? logoSize / 6 : 0),
              logoSize,
              sec.id === "test" ? (logoSize * 2) / 3 : logoSize,
            );
            img(
              row.away + " logo",
              row.awayLogo,
              x + w * 0.75 - logoSize / 2,
              locY + (sec.id === "test" ? logoSize / 6 : 0),
              logoSize,
              sec.id === "test" ? (logoSize * 2) / 3 : logoSize,
            );
            T(
              "Versus",
              "VS",
              x + w / 2 - 23,
              locY + logoSize / 2 - 16,
              46,
              32,
              21,
              navy,
            );
            T(
              row.home + " name",
              wrapWords(row.home, 15),
              x + 15,
              locY + logoSize + 4,
              w / 2 - 30,
              48,
              26,
              ink,
            );
            T(
              row.away + " name",
              wrapWords(row.away, 15),
              x + w / 2 + 15,
              locY + logoSize + 4,
              w / 2 - 30,
              48,
              26,
              ink,
            );
          } else {
            img(row.home + " logo", row.homeLogo, x + 13, logosY, lg, lg);
            img(
              row.away + " logo",
              row.awayLogo,
              x + w - lg - 13,
              logosY,
              lg,
              lg,
            );
            T(
              row.home + " name",
              wrapWords(row.home, 13),
              x + lg + 17,
              logosY,
              side - lg - 29,
              lg,
              23,
              ink,
            );
            T(
              "Versus",
              "VS",
              x + w / 2 - 22,
              logosY + lg / 2 - 16,
              44,
              32,
              13,
              navy,
            );
            T(
              row.away + " name",
              wrapWords(row.away, 13),
              x + side + 34,
              logosY,
              side - lg - 29,
              lg,
              23,
              ink,
            );
          }
          if (j < sec.rows.length - 1)
            L(
              "Fixture divider",
              x + 14,
              ry + rh,
              x + w - 14,
              ry + rh,
              "#CED7DF",
              1.6,
            );
          for (let n = from; n < els.length; n++)
            els[n].slot = "row-" + row.id + "-" + (n - from);
          ry += rh;
        }
        y += h + gap;
      }
    }
    if (groups.length) {
      let left = [],
        right = [];
      if (groups.length === 1) {
        renderCol(groups, 28, 1024);
      } else {
        const weight = (a) => a.rows.length + 0.55;
        let l = 0,
          r = 0;
        for (const group of groups) {
          if (group.type === "football") {
            left.push(group);
            l += weight(group);
          } else {
            right.push(group);
            r += weight(group);
          }
        }
        if (!left.length || !right.length) {
          left = [];
          right = [];
          l = 0;
          r = 0;
          for (const group of groups) {
            if (l <= r) {
              left.push(group);
              l += weight(group);
            } else {
              right.push(group);
              r += weight(group);
            }
          }
        }
        while (right.length > 1 && r - l > 2) {
          const i = right.length - 1;
          const t = right[i];
          if (r - l - 2 * weight(t) < -2) break;
          right.splice(i, 1);
          left.push(t);
          r -= weight(t);
          l += weight(t);
        }
        while (left.length > 1 && l - r > 2) {
          const i = left.length - 1;
          const t = left[i];
          if (l - r - 2 * weight(t) < -2) break;
          left.splice(i, 1);
          right.push(t);
          l -= weight(t);
          r += weight(t);
        }
        renderCol(left, 28, 506);
        renderCol(right, 546, 506);
      }
    } else {
      R("Empty poster", 28, start, 1024, bodyH, panel, 14, gold, 2);
      T(
        "Empty poster text",
        "ADD UPCOMING EVENTS",
        55,
        start + bodyH / 2 - 30,
        970,
        60,
        36,
        ink,
      );
    }
    R("Footer band", 28, 1281, 1024, 48, gold, 7);
    T("Venue address", s.address, 40, 1282, 1000, 46, 25, navy, {
      key: "address",
    });
    return {
      els,
      stats: {
        visible: selected(s).all.length,
        late: s.sections.reduce(
          (n, sec) => n + sec.rows.filter((row) => late(s, sec, row)).length,
          0,
        ),
        lateIncluded: s.sections.reduce(
          (n, sec) =>
            n +
            sec.rows.filter((row) => eligible(s, sec, row) && late(s, sec, row))
              .length,
          0,
        ),
      },
    };
  }

  const FORMATS = {
    portrait: [1080, 1350],
    square: [1080, 1080],
    story: [1080, 1920],
  };
  const common = {
    venue: "THE BAY SPORTS BAR",
    address: "117A NGUYEN DINH CHIEU, MUI NE, LAM DONG",
    brand: "bay",
    background: "",
    navy: "#0C1935",
    panel: "#FFF9ED",
    gold: "#EBC353",
    ink: "#13213B",
    theme: "cinema",
  };
  const MOVIE = {
    ...common,
    title: "MOVIE NIGHT",
    date: "WEDNESDAY, 30 DEC 2026",
    tagline: "APPROACHING NEW YEAR 2027",
    entry: "FREE ENTRY!",
    popcorn: "FREE POPCORN!",
    footer: "FOOD, DRINKS AND COCKTAILS AVAILABLE",
    theme: "newyear",
    background: "movie_cinema_newyear",
    films: [
      {
        id: "film1",
        name: "RAY GUNN",
        time: "19:00",
        subtitle: "2026 · SCI-FI / ANIMATION",
        art: "movie_ray_gunn",
      },
      {
        id: "film2",
        name: "WHEN HARRY MET SALLY…",
        time: "21:30",
        subtitle: "1989 · ROMANTIC COMEDY",
        art: "movie_harry_sally",
      },
    ],
  };
  const EVENT = {
    ...common,
    title: "SPECIAL EVENT",
    date: "DATE / TIME",
    tagline: "AT THE BAY",
    headline: "YOUR EVENT OR OFFER",
    description: "Add event details here",
    cta: "JOIN US AT THE BAY",
    art: "",
    highlight: "",
    footer: "FOOD, DRINKS AND COCKTAILS AVAILABLE",
  };
  function wrapLines(v, max = 31, maxLines = 3) {
    const words = String(v || "")
      .trim()
      .split(/\s+/);
    let lines = [],
      line = "";
    for (const word of words) {
      if (
        line &&
        line.length + 1 + word.length > max &&
        lines.length < maxLines - 1
      ) {
        lines.push(line);
        line = word;
      } else line += (line ? " " : "") + word;
    }
    if (line || !lines.length) lines.push(line);
    return lines;
  }
  function extraElements(s, assets, mode) {
    const els = [];
    const R = (name, x, y, w, h, fill, r = 0, stroke = "", sw = 0) =>
      els.push({ t: "rect", name, x, y, w, h, fill, r, stroke, sw });
    const L = (name, x1, y1, x2, y2, stroke, sw = 1, opacity = 1) =>
      els.push({ t: "line", name, x1, y1, x2, y2, stroke, sw, opacity });
    const T = (
      name,
      value,
      x,
      y,
      w,
      h,
      size,
      color,
      key = "",
      bold = true,
      align = "center",
    ) => {
      const words = Array.isArray(value)
        ? value
        : String(value || "").split("\n");
      const max = Math.max(1, ...words.map((x) => x.length));
      const px = Math.min(
        size,
        w / (Math.max(max, 1) * 0.56),
        h / (Math.max(1, words.length) * 1.1),
      );
      els.push({
        t: "text",
        name,
        value: words,
        x,
        y,
        w,
        h,
        size: Math.round(px * 2) / 2,
        color,
        bold,
        align,
        key,
      });
    };
    const img = (name, key, x, y, w, h, fit = "contain") => {
      const url = key?.startsWith("data:image/") ? key : assets[key];
      if (url) els.push({ t: "image", name, src: url, x, y, w, h, fit });
    };
    const { navy, gold, panel, ink } = s;
    R("Background", 0, 0, W, H, navy);
    if (s.background)
      img("Background photo", s.background, 0, 0, W, H, "cover");
    R("Header rail", 0, 0, W, 9, gold);
    if (s.theme === "newyear" || s.theme === "christmas") {
      for (const [cx, cy, r] of [
        [35, 34, 49],
        [820, 42, 43],
        [1040, 240, 38],
      ])
        for (let k = 0; k < 14; k++) {
          const a = (k * Math.PI) / 7;
          L(
            "Spark",
            cx + Math.cos(a) * r * 0.35,
            cy + Math.sin(a) * r * 0.35,
            cx + Math.cos(a) * r,
            cy + Math.sin(a) * r,
            gold,
            1.8,
            0.65,
          );
        }
    }
    if (mode === "movie") {
      // Editorial cinematic layout: all lettering is independent of the theme photo and film artwork.
      R("Title backdrop", 20, 22, 1040, 382, "#07122642", 16);
      T("Tagline", s.tagline, 45, 27, 990, 46, 31, gold, "tagline");
      T(
        "Movie Night title",
        s.title,
        28,
        74,
        1024,
        141,
        116,
        "#fff7e4",
        "title",
      );
      T("Date", s.date, 65, 216, 950, 63, 42, "#FFFFFF", "date");
      L("Date divider", 90, 285, 990, 285, gold, 2, 0.8);
      T("Venue", s.venue, 205, 292, 675, 70, 43, gold, "venue");
      img("The BAY logo", s.brand, 905, 16, 132, 132);
      R("Free entry badge", 35, 301, 154, 79, gold, 10);
      T(
        "Free entry",
        wrapLines(s.entry, 10, 2),
        42,
        307,
        140,
        65,
        27,
        navy,
        "entry",
      );
      R("Popcorn badge", 891, 301, 154, 79, gold, 10);
      T(
        "Free popcorn",
        wrapLines(s.popcorn, 11, 2),
        899,
        307,
        138,
        65,
        25,
        navy,
        "popcorn",
      );
      const films = s.films || [],
        n = Math.min(4, Math.max(1, films.length)),
        gap = 16,
        top = n > 2 ? 407 : 477,
        cardH = n > 2 ? 396 : 616,
        w = n === 1 ? 1000 : (1000 - gap) / 2,
        imgH = n > 2 ? 216 : n === 1 ? 365 : 360;
      const cardY = (i) => top + (n > 2 ? Math.floor(i / 2) * (cardH + 16) : 0);
      films.slice(0, 4).forEach((f, i) => {
        const x =
            40 +
            (n === 1
              ? 0
              : n === 3 && i === 2
                ? (1000 - w) / 2
                : (i % 2) * (w + gap)),
          y = cardY(i);
        R("Film panel", x, y, w, cardH, "#0b1529ed", 8, gold, 4);
        const iy = y + 8;
        R("Artwork backing", x + 8, iy, w - 16, imgH, navy, 5);
        if ((f.art && assets[f.art]) || f.art?.startsWith("data:image/"))
          img("Movie artwork", f.art, x + 8, iy, w - 16, imgH, "cover");
        else {
          R("Film screen", x + w / 2 - 64, iy + imgH * 0.37, 128, 87, gold, 8);
          R(
            "Film inset",
            x + w / 2 - 52,
            iy + imgH * 0.37 + 11,
            104,
            65,
            navy,
            4,
          );
          T(
            "Artwork placeholder",
            "ADD MOVIE ARTWORK",
            x + 22,
            iy + imgH * 0.69,
            w - 44,
            35,
            17,
            "#FFFFFF",
          );
        }
        // Showtimes remain editable and sit over the photograph.
        R(
          "Showtime ticket",
          x + 16,
          y + 16,
          Math.min(172, w - 32),
          n > 2 ? 43 : 64,
          gold,
          6,
        );
        T(
          "Showtime",
          f.time,
          x + 20,
          y + 16,
          Math.min(164, w - 40),
          n > 2 ? 43 : 64,
          n > 2 ? 29 : 41,
          navy,
          "films." + i + ".time",
        );
        const titleTop = iy + imgH + 10,
          titleH = n > 2 ? 91 : 137;
        L(
          "Film separator",
          x + 20,
          titleTop - 4,
          x + w - 20,
          titleTop - 4,
          gold,
          2,
          0.8,
        );
        T(
          "Movie title",
          wrapLines(f.name, n > 2 ? 20 : 18, 2),
          x + 18,
          titleTop,
          w - 36,
          titleH,
          n > 2 ? 32 : 47,
          "#fff8e8",
          "films." + i + ".name",
        );
        T(
          "Movie subtitle",
          wrapLines(f.subtitle, 30, 2),
          x + 18,
          titleTop + titleH + 4,
          w - 36,
          n > 2 ? 39 : 58,
          n > 2 ? 18 : 24,
          gold,
          "films." + i + ".subtitle",
          false,
        );
      });
      if (!films.length)
        T("Empty", "ADD FILMS", 45, 520, 990, 400, 46, "#fff8e8");
      T("Service footer", s.footer, 48, 1222, 984, 44, 28, gold, "footer");
    } else {
      R("Header rail", 0, 0, W, 9, gold);
      if (s.theme === "newyear" || s.theme === "christmas") {
        for (const [cx, cy, r] of [
          [35, 34, 49],
          [820, 42, 43],
          [1040, 240, 38],
        ])
          for (let k = 0; k < 14; k++) {
            const a = (k * Math.PI) / 7;
            L(
              "Spark",
              cx + Math.cos(a) * r * 0.35,
              cy + Math.sin(a) * r * 0.35,
              cx + Math.cos(a) * r,
              cy + Math.sin(a) * r,
              gold,
              1.8,
              0.65,
            );
          }
      }
      T("Title", s.title, 34, 28, 824, 107, 90, "#FFFFFF", "title");
      T("Venue", s.venue, 35, 141, 824, 54, 44, gold, "venue");
      img("The BAY logo", s.brand, 903, 30, 145, 145);
      R("Date band", 40, 206, 1000, 58, gold, 8);
      T("Date", s.date, 56, 206, 968, 58, 31, navy, "date");
      T(
        "Event tagline",
        s.tagline,
        40,
        270,
        1000,
        43,
        26,
        "#FFFFFF",
        "tagline",
      );
      R("Main event card", 40, 332, 1000, 829, panel, 20, gold, 3);
      R("Art backing", 58, 352, 964, 442, navy, 12);
      if (s.art) img("Event artwork", s.art, 58, 352, 964, 442, "cover");
      else {
        for (let i = 0; i < 5; i++)
          L("Light", 65 + i * 218, 357, 160 + i * 175, 790, gold, 2, 0.42);
        T("Artwork placeholder", "ADD EVENT PHOTO", 90, 515, 900, 80, 41, gold);
      }
      T(
        "Main headline",
        wrapLines(s.headline, 23, 2),
        70,
        810,
        940,
        116,
        59,
        ink,
        "headline",
      );
      T(
        "Details",
        wrapLines(s.description, 49, 3),
        76,
        927,
        928,
        103,
        32,
        ink,
        "description",
        false,
      );
      if (s.highlight) {
        R("Highlight", 80, 1042, 920, 55, navy, 8);
        T("Highlight", s.highlight, 95, 1042, 890, 55, 27, gold, "highlight");
      }
      T("CTA", s.cta, 55, 1176, 970, 54, 31, "#FFFFFF", "cta");
      T("Footer offer", s.footer, 55, 1230, 970, 37, 20, "#FFFFFF", "footer");
    }
    R("Address bar", 30, 1290, 1020, 42, gold, 6);
    T("Address", s.address, 40, 1290, 1000, 42, 24, navy, "address");
    return {
      els,
      stats: {
        visible: mode === "movie" ? (s.films || []).length : 1,
        late: 0,
        lateIncluded: 0,
      },
    };
  }

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  function svg(s, assets, mode = "sports", format = "portrait") {
    const { els } =
      mode === "movie"
        ? extraElements(s, assets, "movie")
        : mode === "event"
          ? extraElements(s, assets, "event")
          : makeElements(s, assets);
    for (const item of s.decals || []) {
      const w = Math.max(32, Math.min(1080, +item.size || 140));
      if (item.key === "frame")
        els.push({
          name: "Sticker" + item.id,
          t: "rect",
          x: 10,
          y: 10,
          w: 1060,
          h: 1330,
          fill: "none",
          stroke: s.gold,
          sw: 5,
          r: 20,
        });
      else if (assets[item.key])
        els.push({
          name: "Sticker" + item.id,
          t: "image",
          src: assets[item.key],
          x: 540 - w / 2,
          y: 675 - w / 2,
          w,
          h: w,
        });
    }
    const counts = {};
    const [ow, oh] = FORMATS[format] || FORMATS.portrait;
    const scale = Math.min(ow / W, oh / H),
      dx = (ow - W * scale) / 2,
      dy = (oh - H * scale) / 2;
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' +
      ow +
      '" height="' +
      oh +
      '" viewBox="0 0 ' +
      ow +
      " " +
      oh +
      '" role="img" aria-label="Poster The BAY"><rect width="' +
      ow +
      '" height="' +
      oh +
      '" fill="' +
      esc(s.navy) +
      '"/><g transform="translate(' +
      dx +
      " " +
      dy +
      ") scale(" +
      scale +
      ')">' +
      els
        .map((a) => {
          const shape = () => {
            if (a.t === "rect")
              return (
                '<rect x="' +
                a.x +
                '" y="' +
                a.y +
                '" width="' +
                a.w +
                '" height="' +
                a.h +
                '" rx="' +
                a.r +
                '" fill="' +
                esc(a.fill) +
                '" ' +
                (a.stroke
                  ? 'stroke="' + esc(a.stroke) + '" stroke-width="' + a.sw + '"'
                  : "") +
                "/>"
              );
            if (a.t === "line")
              return (
                '<line x1="' +
                a.x1 +
                '" y1="' +
                a.y1 +
                '" x2="' +
                a.x2 +
                '" y2="' +
                a.y2 +
                '" stroke="' +
                esc(a.stroke) +
                '" stroke-width="' +
                a.sw +
                '" opacity="' +
                a.opacity +
                '"/>'
              );
            if (a.t === "image")
              return (
                '<image x="' +
                a.x +
                '" y="' +
                a.y +
                '" width="' +
                a.w +
                '" height="' +
                a.h +
                '" href="' +
                esc(a.src) +
                '" preserveAspectRatio="xMidYMid ' +
                (a.fit === "cover" ? "slice" : "meet") +
                '"/>'
              );
            let x =
                a.align === "left"
                  ? a.x + 2
                  : a.align === "right"
                    ? a.x + a.w - 2
                    : a.x + a.w / 2,
              anchor =
                a.align === "left"
                  ? "start"
                  : a.align === "right"
                    ? "end"
                    : "middle";
            let lh = a.size * 1.08;
            let base =
              a.y + a.h / 2 - ((a.value.length - 1) * lh) / 2 + a.size * 0.34;
            return (
              "<text " +
              (a.key ? 'data-edit="' + esc(a.key) + '" tabindex="0" ' : "") +
              'x="' +
              x +
              '" y="' +
              base +
              '" fill="' +
              esc(a.color) +
              '" text-anchor="' +
              anchor +
              '" font-family="Arial, Helvetica, sans-serif" font-size="' +
              a.size +
              '" font-weight="' +
              (a.bold ? "700" : "400") +
              '">' +
              a.value
                .map(
                  (v, i) =>
                    '<tspan x="' +
                    x +
                    '" y="' +
                    (base + i * lh) +
                    '">' +
                    esc(v) +
                    "</tspan>",
                )
                .join("") +
              "</text>"
            );
          };
          const group =
            /^((Custom )?Background|Background photo|Background veil)$/i.test(
              a.name,
            )
              ? "bg"
              : /^The BAY (brand )?logo$/.test(a.name)
                ? "brand"
                : /Sticker|spark|sunlight/i.test(a.name)
                  ? "decor"
                  : "layout";
          const id =
              a.slot ||
              a.name + "-" + (counts[a.name] = (counts[a.name] || 0) + 1),
            pos = s.moves?.[id] || {};
          return (
            '<g data-part="' +
            esc(id) +
            '" data-layer="' +
            group +
            '" transform="translate(' +
            (Number(pos.x) || 0) +
            " " +
            (Number(pos.y) || 0) +
            ')">' +
            shape() +
            "</g>"
          );
        })
        .join("") +
      "</g></svg>"
    );
  }
  g.BayRender = {
    W,
    H,
    DEFAULT,
    MOVIE,
    EVENT,
    FORMATS,
    clone,
    timeMin,
    asDay,
    endTime,
    endLabel,
    complete,
    late,
    eligible,
    migrate,
    selected,
    makeElements,
    extraElements,
    svg,
    esc,
  };
})(typeof window !== "undefined" ? window : globalThis);
