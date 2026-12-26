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
  const REF = "newyear-reference";
  function referenceSports() {
    const state = clone(DEFAULT);
    state.theme = "newyear";
    state.layout = REF;
    state.featureId = "mci-tot";
    state.locks = { bg: true, brand: true, layout: true, decor: false };
    state.panel = "#FBF7EC";
    state.ink = "#080D20";
    for (const section of state.sections)
      for (const row of section.rows) row.enabled = true;
    state.sections.find((section) => section.id === "test").rows[0].date =
      "3RD TEST • 3–7 JAN 2027";
    return state;
  }

  function referenceElements(s, assets, gradientId) {
    const { featured, groups } = selected(s);
    const slots = {
      pl: [16, 568, 540, 492, "ref_pl"],
      bbl: [568, 568, 538, 496, "ref_bbl"],
      efl: [16, 1073, 540, 262, "ref_efl"],
      test: [568, 1073, 538, 262, ""],
    };
    // Use the flexible renderer for schedules that need more room or different leagues.
    const limits = { pl: 4, bbl: 4, efl: 2, test: 1 };
    const twoColumns = groups.length === 2 && groups.every(group=>["pl","bbl"].includes(group.id));
    if (twoColumns) {
      slots.pl[3] = slots.bbl[3] = 767;
      limits.pl = limits.bbl = 7;
    }
    if (
      !featured ||
      !groups.length ||
      groups.some(
        (section) =>
          !Object.hasOwn(slots, section.id) ||
          section.rows.length > limits[section.id],
      )
    )
      return makeElements(s, assets);

    const art = g.BAY_SPORT_ART ?? {};
    const marks = art.images ?? {};
    const unit = (value) => (value * W) / 1122;
    const els = [];
    const { navy, ink, panel } = s;
    const metal = "url(#" + gradientId + "-gold)";
    const cream = "url(#" + gradientId + "-cream)";
    const rect = (name, x, y, w, h, fill, r = 0, stroke = "", sw = 0) =>
      els.push({
        t: "rect",
        name,
        x: unit(x),
        y: unit(y),
        w: unit(w),
        h: unit(h),
        fill,
        r: unit(r),
        stroke,
        sw: unit(sw),
      });
    const line = (name, x1, y1, x2, y2, stroke, sw = 1) =>
      els.push({
        t: "line",
        name,
        x1: unit(x1),
        y1: unit(y1),
        x2: unit(x2),
        y2: unit(y2),
        stroke,
        sw: unit(sw),
        opacity: 1,
      });
    const path = (name, d, fill, stroke = "", sw = 0) =>
      els.push({ t: "path", name, d, scale: unit(1), fill, stroke, sw });
    const text = (name, value, x, y, w, h, maxSize, options = {}) => {
      const {
        align = "center",
        strong = false,
        color = ink,
        key = "",
      } = options;
      const words = Array.isArray(value) ? value : [String(value ?? "")];
      const width = (str) =>
        [...str].reduce(
          (sum, ch) =>
            sum +
            (strong && art.widths?.[ch] !== undefined
              ? art.widths[ch]
              : /[ilI1 .,·]/.test(ch)
                ? 0.31
                : /[MW@]/.test(ch)
                  ? 0.88
                  : 0.59),
          0,
        );
      const size = Math.min(
        maxSize,
        w / Math.max(1, ...words.map(width)),
        h / (words.length * 1.05),
      );
      els.push({
        t: "text",
        name,
        value: words,
        x: unit(x),
        y: unit(y),
        w: unit(w),
        h: unit(h),
        size: unit(size),
        color,
        bold: true,
        align,
        key,
        font: strong
          ? "Bay Poster, Arial, sans-serif"
          : "Arial, Helvetica, sans-serif",
      });
    };
    const image = (name, key, x, y, w, h, fit = "meet") => {
      const src = key?.startsWith("data:image/")
        ? key
        : marks["ref_" + key] || marks[key] || assets[key];
      if (src)
        els.push({
          t: "image",
          name,
          src,
          x: unit(x),
          y: unit(y),
          w: unit(w),
          h: unit(h),
          fit,
        });
    };
    const band = (name, x, y, w, h, notch) =>
      path(
        name,
        `M${x} ${y}H${x + w}l-${notch} ${h / 2} ${notch} ${h / 2}H${x}l${notch} -${h / 2}Z`,
        metal,
      );

    rect("Background", 0, 0, 1122, 1403, "#071835");
    if (s.background) {
      image("Custom background", s.background, 0, 0, 1122, 1403, "cover");
      rect("Background veil", 0, 0, 1122, 1403, "#03153266");
    } else {
      image("Background photo", "ref_stadium", 0, 0, 1122, 283, "stretch");
    }
    text("Title", s.title, 176, 7, 716, 87, 74, {
      color: "#FFFFFF",
      strong: true,
      key: "title",
    });
    text("Venue", s.venue, 215, 87, 637, 56, 50, {
      color: "#F7D15E",
      strong: true,
      key: "venue",
    });
    image("The BAY brand logo", s.brand, 896, 5, 206, 201);
    band("Week band", 274, 154, 571, 53, 18);
    text("Week", s.week, 308, 158, 505, 43, 35, { key: "week", strong: true });
    line("Timezone left rule", 267, 227, 375, 227, "#EAC656", 2);
    line("Timezone right rule", 748, 227, 856, 227, "#EAC656", 2);
    text("Timezone", s.timezone, 378, 212, 367, 28, 23, {
      key: "timezone",
      color: "#FFFFFF",
    });

    const { sec, row } = featured;
    rect("Featured match panel", 22, 275, 1077, 278, cream, 24, metal, 6);
    rect("Featured inset", 29, 282, 1063, 264, "none", 19, "#FFFFFFAA", 2);
    path(
      "Match of the week ribbon",
      "M290 249H830Q849 249 846 267L836 287Q831 302 815 302H307Q290 302 284 286L276 267Q272 249 290 249Z",
      metal,
      "#DBB95A",
      2,
    );
    text("Feature heading", "MATCH OF THE WEEK", 292, 254, 540, 44, 39, {
      strong: true,
    });
    image("Feature league badge", slots[sec.id]?.[4], 380, 306, 76, 76);
    text(
      "Feature league",
      sec.name,
      slots[sec.id]?.[4] ? 459 : 364,
      318,
      slots[sec.id]?.[4] ? 308 : 394,
      50,
      37,
      { strong: true, align: slots[sec.id]?.[4] ? "left" : "center" },
    );
    rect("Featured date band", 449, 381, 224, 47, metal, 24);
    text("Feature date", row.date, 453, 384, 216, 41, 31, { strong: true });
    line("Feature kickoff left rule", 386, 486, 451, 486, "#D5A634", 4);
    line("Feature kickoff right rule", 671, 486, 735, 486, "#D5A634", 4);
    rect("Feature kickoff backing", 467, 453, 188, 70, navy, 16);
    text("Feature time", row.time, 475, 454, 172, 69, 53, {
      strong: true,
      color: "#FFFFFF",
    });
    image("Featured home badge", row.homeLogo, 138, 309, 227, 177);
    image("Featured away badge", row.awayLogo, 777, 293, 181, 194);
    text("Featured home team", row.home.toUpperCase(), 76, 490, 350, 50, 42, {
      strong: true,
    });
    text("Featured away team", row.away.toUpperCase(), 741, 490, 297, 50, 41, {
      strong: true,
    });

    for (const section of groups) {
      const [x, y, w, h, badge] = slots[section.id];
      rect(section.id + " panel", x, y, w, h, cream, 16, metal, 4);
      rect(
        section.id + " inset",
        x + 4,
        y + 4,
        w - 8,
        h - 8,
        "none",
        12,
        "#FFFFFFA0",
        2,
      );
      drawLeagueHeading(section, x, y, w, badge);
      if (section.id === "test") drawTest(section.rows[0], x, y);
      else if (section.id === "bbl") drawBigBash(section.rows, x, y);
      else drawFootball(section.rows, x, y, w, h);
    }
    band("Footer band", 57, 1346, 1005, 48, 16);
    text("Venue address", s.address, 90, 1347, 940, 45, 35, {
      strong: true,
      key: "address",
    });
    return { els };

    function drawLeagueHeading(section, x, y, w, badge) {
      if (section.id === "test") {
        path(
          "Cricket ball",
          `M${x + 94} ${y + 47}a30 30 0 1 0 60 0a30 30 0 1 0-60 0`,
          "#B91A17",
        );
        for (const offset of [0, 5, 10])
          path(
            "Cricket ball seam",
            `M${x + 99 + offset} ${y + 68}q8-24 37-49`,
            "none",
            "#F9EBDB",
            1.15,
          );
      } else {
        const box =
          section.id === "pl"
            ? [90, 4, 79, 79]
            : section.id === "bbl"
              ? [43, 3, 98, 98]
              : [48, 3, 65, 79];
        image(
          section.id + " league badge",
          badge,
          x + box[0],
          y + box[1],
          box[2],
          box[3],
        );
      }
      const offset = { pl: 171, bbl: 186, efl: 153, test: 211 }[section.id];
      if (section.id !== "pl")
        line(
          "Heading rule",
          x + offset - 23,
          y + 16,
          x + offset - 23,
          y + 69,
          "#C9A452",
          2,
        );
      text(
        "Panel heading",
        section.name,
        x + offset,
        y + 12,
        w - offset - 15,
        56,
        35,
        { strong: true, align: "left" },
      );
    }

    function drawFootball(rows, x, y, w, height) {
      const clusters = [];
      for (const row of rows) {
        if (clusters.at(-1)?.date !== row.date)
          clusters.push({ date: row.date, rows: [] });
        clusters.at(-1).rows.push(row);
      }
      const interval = Math.min(
        twoColumns ? 145 : 84,
        (height - 81 - clusters.length * 35) / rows.length,
      );
      let top = y + 75;
      for (const cluster of clusters) {
        rect("Fixture date band", x + 167, top, 231, 33, metal, 16);
        text("Match date", cluster.date, x + 176, top + 1, 213, 30, 25, {
          strong: true,
        });
        top += 35;
        for (const row of cluster.rows) {
          drawTeams(row, x, top, w, interval, false);
          top += interval;
          if (row !== rows.at(-1))
            line("Fixture divider", x + 15, top, x + w - 18, top, "#B8B0A0");
        }
      }
    }

    function drawBigBash(rows, x, y) {
      const step = twoColumns ? Math.min(155, (slots.bbl[3]-91)/rows.length) : 101;
      let top = y + 91;
      for (const row of rows) {
        rect("Fixture date band", x + 137, top, 271, 30, metal, 15);
        text(
          "Match date and time",
          row.date + " • " + row.time,
          x + 142,
          top,
          260,
          30,
          23,
          { strong: true },
        );
        drawTeams(row, x, top + 28, 538, step-29, true);
        if (row !== rows.at(-1))
          line(
            "Fixture divider",
            x + 15,
            top + step,
            x + 524,
            top + step,
            "#B8B0A0",
          );
        top += step;
      }
    }

    function drawTeams(row, x, top, w, height, cricket) {
      const before = els.length;
      const logo = Math.min(height - (cricket ? 3 : 6), 77);
      const logoY = top + (height - logo) / 2;
      const middle = x + w * (cricket ? 0.49 : 0.52);
      const timeWidth = cricket ? 46 : 84;
      const homeText = x + (cricket ? 120 : 112);
      const awayText = middle + (cricket ? 50 : 133);
      const awayLogo = cricket ? x + w - 111 : middle + 46;
      image(
        "Home badge",
        row.homeLogo,
        x + 13,
        logoY,
        cricket ? 102 : 93,
        logo,
      );
      image(
        "Away badge",
        row.awayLogo,
        awayLogo,
        logoY,
        cricket ? 104 : 86,
        logo,
      );
      text(
        "Home team",
        wrapWords(row.home, 11),
        homeText,
        top + 3,
        middle - timeWidth / 2 - homeText - 5,
        height - 6,
        27,
        { align: "left" },
      );
      text(
        "Away team",
        wrapWords(row.away, cricket ? 10 : 9),
        awayText,
        top + 3,
        (cricket ? awayLogo : x + w - 9) - awayText - 4,
        height - 6,
        27,
        { align: "left" },
      );
      rect(
        "Kickoff band",
        middle - timeWidth / 2,
        top + height / 2 - 15,
        timeWidth,
        31,
        metal,
        9,
      );
      text(
        cricket ? "Fixture versus" : "Match time",
        cricket ? "VS" : row.time,
        middle - timeWidth / 2 + 2,
        top,
        timeWidth - 4,
        height,
        cricket ? 18 : 23,
        { strong: true },
      );
      for (let i = before; i < els.length; i++)
        els[i].slot = "ref-" + row.id + "-" + (i - before);
    }

    function drawTest(row, x, y) {
      rect("Fixture date band", x + 84, y + 81, 359, 37, metal, 20);
      text("Match date", row.date, x + 91, y + 82, 345, 35, 25, {
        strong: true,
      });
      for (const [name, logo, left] of [
        [row.home, row.homeLogo, 39],
        [row.away, row.awayLogo, 369],
      ]) {
        rect(
          "Flag frame",
          x + left,
          y + 126,
          115,
          72,
          "#FFFFFF",
          0,
          "#C4C0B6",
          1,
        );
        image("National flag", logo, x + left + 1, y + 127, 113, 70, "stretch");
        text("Test team", name, x + left - 21, y + 201, 156, 39, 31);
      }
      rect("Kickoff band", x + 204, y + 156, 111, 40, metal, 13);
      text("Match time", row.time, x + 209, y + 159, 101, 33, 28, {
        strong: true,
      });
    }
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
  const TEXT_FONTS = {
    Arial: "Arial, Helvetica, sans-serif",
    "Trebuchet MS": "Trebuchet MS, Arial, sans-serif",
    Georgia: "Georgia, Times New Roman, serif",
    "Times New Roman": "Times New Roman, Georgia, serif",
    Verdana: "Verdana, Arial, sans-serif",
    Impact: "Impact, Arial Black, sans-serif",
    "Courier New": "Courier New, monospace",
  };
  const finiteRange = (value, fallback, min, max) =>
    value == null || value === "" || !Number.isFinite(Number(value))
      ? fallback
      : Math.max(min, Math.min(max, Number(value)));
  function cropGeometry(w, h, zoom, x, y) {
    const z = finiteRange(zoom, 100, 100, 200) / 100;
    return {
      x: -(w * z - w) * finiteRange(x, 50, 0, 100) / 100,
      y: -(h * z - h) * finiteRange(y, 50, 0, 100) / 100,
      w: w * z,
      h: h * z,
    };
  }
  // Existing move records contain x/y only. Non-uniform scales are optional,
  // so old drafts and exported templates continue to render identically.
  function partMove(value = {}) {
    const v = value || {};
    return {
      x: finiteRange(v.x, 0, -30000, 30000),
      y: finiteRange(v.y, 0, -30000, 30000),
      sx: finiteRange(v.sx, 1, .05, 12),
      sy: finiteRange(v.sy, 1, .05, 12),
    };
  }
  function partTransform(value) {
    const p = partMove(value);
    return "translate(" + p.x + " " + p.y + ")" +
      (p.sx === 1 && p.sy === 1 ? "" : " scale(" + p.sx + " " + p.sy + ")");
  }
  function partBox(base, value) {
    const p = partMove(value);
    return {
      x: base.x * p.sx + p.x,
      y: base.y * p.sy + p.y,
      w: Math.max(1, base.w) * p.sx,
      h: Math.max(1, base.h) * p.sy,
    };
  }
  function moveForBox(base, box) {
    const sx = finiteRange(box.w / Math.max(1, base.w), 1, .05, 12);
    const sy = finiteRange(box.h / Math.max(1, base.h), 1, .05, 12);
    return partMove({x: box.x - base.x * sx, y: box.y - base.y * sy, sx, sy});
  }
  function resizePartBox(base, box, handle, dx, dy, keepRatio) {
    const east = handle.includes("e"), west = handle.includes("w"),
      south = handle.includes("s"), north = handle.includes("n");
    let w = box.w + (east ? dx : west ? -dx : 0);
    let h = box.h + (south ? dy : north ? -dy : 0);
    const bw = Math.max(1, base.w), bh = Math.max(1, base.h);
    if (keepRatio) {
      const wr = w / box.w, hr = h / box.h;
      let factor = east || west
        ? south || north ? (Math.abs(wr - 1) >= Math.abs(hr - 1) ? wr : hr) : wr
        : hr;
      factor = Math.min(Math.min(bw * 12 / box.w, bh * 12 / box.h),
        Math.max(Math.max(bw * .05 / box.w, bh * .05 / box.h), factor));
      w = box.w * factor;
      h = box.h * factor;
    } else {
      w = finiteRange(w, box.w, bw * .05, bw * 12);
      h = finiteRange(h, box.h, bh * .05, bh * 12);
    }
    return {
      x: west ? box.x + box.w - w : east ? box.x : box.x + (box.w - w) / 2,
      y: north ? box.y + box.h - h : south ? box.y : box.y + (box.h - h) / 2,
      w, h,
    };
  }
  let fontMeasure;
  function textAppearance(a, s, id) {
    const title = a.key === "title";
    const custom = s.partStyles?.[id] || {};
    const font = Object.hasOwn(TEXT_FONTS, custom.font) ? custom.font :
      title ? s.titleFont : s.bodyFont;
    const color = typeof custom.color === "string" && /^#[0-9a-f]{6}$/i.test(custom.color)
      ? custom.color : title ? s.titleTextColor : s.bodyTextColor;
    const chosen = Object.hasOwn(TEXT_FONTS, font) ? TEXT_FONTS[font] : "";
    const result = { ...a, font: chosen || a.font };
    if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color))
      result.color = color;
    if (chosen) {
      // Refit custom fonts without enlarging existing text boxes.
      let width = Math.max(1, ...a.value.map(v => [...String(v)].length * a.size * .68));
      try {
        if (typeof document !== "undefined") {
          fontMeasure ||= document.createElement("canvas").getContext("2d");
          fontMeasure.font = (a.bold ? "700 " : "400 ") + a.size + "px " + chosen;
          width = Math.max(1, ...a.value.map(v => fontMeasure.measureText(v).width));
        }
      } catch {}
      result.size = Math.min(a.size, a.size * Math.max(1, a.w - 4) / width);
    }
    return result;
  }
  let referenceSerial = 0;
  function svg(s, assets, mode = "sports", format = "portrait") {
    const isReference = mode === "sports" && s.layout === REF;
    const gradientId = isReference ? "bay-reference-" + ++referenceSerial : "";
    const { els } =
      mode === "movie"
        ? extraElements(s, assets, "movie")
        : mode === "event"
          ? extraElements(s, assets, "event")
          : isReference
            ? referenceElements(s, assets, gradientId)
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
    const definitions = isReference
      ? "<defs>" +
        (g.BAY_SPORT_ART?.font
          ? "<style>@font-face{font-family:Bay Poster;src:url(" +
            g.BAY_SPORT_ART.font +
            ') format("woff2");font-weight:400 900}</style>'
          : "") +
        '<linearGradient id="' +
        gradientId +
        '-gold"><stop stop-color="#B88817"/><stop offset=".26" stop-color="#EAC657"/><stop offset=".52" stop-color="#FFEA9B"/><stop offset=".76" stop-color="' +
        esc(s.gold) +
        '"/><stop offset="1" stop-color="#B0851D"/></linearGradient>' +
        '<linearGradient id="' +
        gradientId +
        '-cream" x2=".95" y2="1"><stop stop-color="#EDE5D2"/><stop offset=".40" stop-color="' +
        esc(s.panel) +
        '"/><stop offset=".71" stop-color="#FCF9F1"/><stop offset="1" stop-color="#EFE6D2"/></linearGradient></defs>'
      : "";
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' +
      ow +
      '" height="' +
      oh +
      '" viewBox="0 0 ' +
      ow +
      " " +
      oh +
      '" role="img" aria-label="Poster The BAY">' +
      definitions +
      '<rect width="' +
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
        .map((element) => {
          const id = element.slot ||
            element.name + "-" + (counts[element.name] = (counts[element.name] || 0) + 1);
          const a = element.t === "text" ? textAppearance(element, s, id) : element;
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
            if (a.t === "path")
              return (
                '<path d="' +
                esc(a.d) +
                '" transform="scale(' +
                a.scale +
                ')" fill="' +
                esc(a.fill) +
                '" stroke="' +
                esc(a.stroke || "none") +
                '" stroke-width="' +
                a.sw +
                '"/>'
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
            if (a.t === "image" &&
                /^(Custom background|Background photo)$/i.test(a.name) &&
                finiteRange(s.backgroundZoom, 100, 100, 200) !== 100) {
              const c = cropGeometry(a.w, a.h, s.backgroundZoom,
                s.backgroundX, s.backgroundY);
              return '<svg x="' + a.x + '" y="' + a.y +
                '" width="' + a.w + '" height="' + a.h +
                '" overflow="hidden"><image x="' + c.x + '" y="' + c.y +
                '" width="' + c.w + '" height="' + c.h + '" href="' +
                esc(a.src) + '" preserveAspectRatio="' +
                (a.fit === "stretch" ? "none" : "xMidYMid slice") + '"/></svg>';
            }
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
                '" preserveAspectRatio="' +
                (a.fit === "stretch"
                  ? "none"
                  : a.fit === "cover"
                    ? "xMidYMid slice"
                    : "xMidYMid meet") +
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
              '" font-family="' +
              esc(a.font || "Arial, Helvetica, sans-serif") +
              '" font-size="' +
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
          return (
            '<g data-part="' +
            esc(id) +
            '" data-layer="' +
            group +
            '" data-kind="' + a.t +
            '" transform="' + partTransform(s.moves?.[id]) + '">' +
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
    referenceSports,
    MOVIE,
    EVENT,
    FORMATS,
    TEXT_FONTS,
    cropGeometry,
    partMove,
    partTransform,
    partBox,
    moveForBox,
    resizePartBox,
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
