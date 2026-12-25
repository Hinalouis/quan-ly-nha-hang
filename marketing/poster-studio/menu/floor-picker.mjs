import { stationLabel } from "./plan-data.mjs?v=balcony1";

const ns = "http://www.w3.org/2000/svg";
function html(tag, text = "", className = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}
function svg(tag, attributes = {}, text = "") {
  const el = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes))
    el.setAttribute(key, value);
  if (text) el.textContent = text;
  return el;
}
const stationName = (table, t) => stationLabel(table, t) || t("table");
const zoneName = (zone, t) => t("zone_" + zone.id);
export function locationLabel(table, t) {
  if (!table) return t("tableChoose");
  const label = stationLabel(table, t);
  return label && table.kind !== "counter"
    ? zoneName(table.zone, t) + " · " + label
    : zoneName(table.zone, t);
}

function button(text, action, className = "") {
  const el = html("button", text, className);
  el.type = "button";
  el.addEventListener("click", action);
  return el;
}
function interactive(node, label, pressed, invoke) {
  node.setAttribute("role", "button");
  node.setAttribute("tabindex", "0");
  node.setAttribute("aria-label", label);
  node.setAttribute("aria-pressed", String(pressed));
  node.classList.add("floor-hit");
  node.addEventListener("click", invoke);
  node.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      invoke();
    }
  });
}
function drawShape(parent, item) {
  const [kind, x, y, width, height] = item;
  const className = "furniture furniture-" + kind;
  if (kind === "round") {
    parent.append(
      svg("ellipse", {
        cx: x + width / 2,
        cy: y + height / 2,
        rx: width / 2,
        ry: height / 2,
        class: className,
      }),
    );
  } else {
    parent.append(
      svg("rect", {
        x,
        y,
        width,
        height,
        rx: kind === "screen" ? 3 : 6,
        class: className,
      }),
    );
  }
  if (kind === "pool") {
    parent.append(
      svg("rect", {
        x: x + 13,
        y: y + 13,
        width: width - 26,
        height: height - 26,
        rx: 4,
        class: "pool-cloth",
      }),
    );
    for (const cx of [x + 13, x + width / 2, x + width - 13])
      for (const cy of [y + 13, y + height - 13])
        parent.append(svg("circle", { cx, cy, r: 5, fill: "#fbefdb" }));
  }
  if (kind === "darts") {
    for (const [r, fill] of [
      [24, "#dae7d7"],
      [19, "#174d42"],
      [12, "#b57849"],
      [4, "#f6d385"],
    ])
      parent.append(
        svg("circle", {
          cx: x + width / 2,
          cy: y + height / 2,
          r,
          fill,
          stroke: "#13302c",
          "stroke-width": 2,
        }),
      );
  }
}
function label(parent, x, y, text, css) {
  parent.append(
    svg(
      "text",
      {
        x,
        y,
        class: css,
        "text-anchor": "middle",
        "dominant-baseline": "central",
      },
      text,
    ),
  );
}

function drawZone(
  root,
  zone,
  {
    t,
    active,
    table,
    seats,
    zoom,
    selectZone,
    selectTable,
    selectSeat,
    locked,
    tableOnly = false,
  },
) {
  const [x, y, width, height] = zone.box;
  const layer = svg("g", { class: active ? "zone is-active" : "zone" });
  layer.append(svg("rect", { x, y, width, height, rx: 7, class: "zone-rect" }));
  label(layer, x + width / 2, y + 18, zoneName(zone, t), "zone-name");
  for (const fixture of zone.fixtures) drawShape(layer, fixture);
  for (const station of zone.tables) {
    const current = station.id === table?.id;
    const shell = svg("g", {
      class: current ? "station is-active" : "station",
    });
    const tableName = stationName(station, t);
    station.shapes.forEach((shape) => drawShape(shell, shape));
    station.seats.forEach((item, i) => {
      const [kind, sx, sy, w, h] = item;
      const n = i + 1,
        selected = current && seats.includes(n);
      const chair = svg("g", {
        class: selected ? "seat-marker is-selected" : "seat-marker",
      });
      if (zoom)
        chair.append(
          svg("rect", {
            x: sx - 4,
            y: sy - 5,
            width: w + 8,
            height: h + 10,
            fill: "transparent",
          }),
        );
      drawShape(chair, item);
      if (zoom) label(chair, sx + w / 2, sy + h / 2, String(n), "seat-number");
      if (zoom && current && !tableOnly)
        interactive(
          chair,
          t(kind === "sofa" && station.kind === "sofa" ? "sofa" : "seat") +
            " " +
            n,
          selected,
          () => selectSeat(n),
        );
      shell.append(chair);
    });
    if (zoom && !(current && !station.shapes.length)) {
      const [, tx, ty, tw, th] = station.shapes[0] || station.seats[0];
      const mode =
        station.kind === "counter"
          ? t("counter")
          : station.number
            ? String(station.number)
            : tableName;
      label(shell, tx + tw / 2, ty + th / 2, mode, "station-number");
    }
    if (zoom && !current && !locked)
      interactive(shell, tableName, false, () => selectTable(station.id));
    layer.append(shell);
  }
  if (!zoom && zone.tables.length && selectZone)
    interactive(layer, zoneName(zone, t), active, () => selectZone(zone.id));
  root.append(layer);
}

export function floorIllustration(plan, { t, activeZone, onZone } = {}) {
  const map = svg("svg", {
    viewBox: (plan.viewBox || [0, 70, 840, 1325]).join(" "),
    class: "floor-map floor-overview",
    "aria-label": t("planTitle"),
  });
  map.append(
    svg("rect", {
      x: 16,
      y: 73,
      width: 808,
      height: 1272,
      rx: 5,
      class: "floor-shell",
    }),
  );
  map.append(svg("path", { d: "M363 78H477V1344H363Z", class: "floor-aisle" }));
  map.append(
    svg("path", { d: "M364 1344H476V1548H364Z", class: "floor-outside" }),
  );
  map.append(svg("path", { d: "M364 1346H476", class: "floor-threshold" }));
  label(map, 420, 1372, t("planEntrance"), "zone-name");
  label(map, 420, 298, t("planAisle"), "aisle-name");
  label(map, 420, 1484, t("planOutside"), "aisle-name floor-outside-label");
  for (const y of [420, 650, 860, 1120, 1310])
    label(map, 420, y, "↑", "aisle-arrow");
  for (const zone of plan.zones)
    drawZone(map, zone, {
      t,
      active: zone.id === activeZone,
      seats: [],
      selectZone: onZone,
    });
  return map;
}

export function floorPicker(
  dialog,
  {
    plan,
    tables,
    t,
    guest,
    lockedId,
    initialZone,
    tableOnly = false,
    onChoose,
  },
) {
  const getTable = (id) => tables.find((table) => table.id === id);
  let table = getTable(lockedId || guest.table);
  let zone = table?.zone;
  if (!lockedId && initialZone) {
    zone = plan.zones.find((candidate) => candidate.id === initialZone) || zone;
    if (table?.zone.id !== zone?.id)
      table =
        zone?.tables.length === 1 ? getTable(zone.tables[0].id) : undefined;
  }
  let guests = table
    ? Math.min(Math.max(1, guest.guests), table.seats.length)
    : 1;
  let seats =
    table && table.id === guest.table
      ? guest.seats.filter((n) => table.seats[n - 1]).slice(0, guests)
      : [];
  let stage = zone ? "detail" : "overview";
  function selectZone(id) {
    zone = plan.zones.find((item) => item.id === id && item.tables.length);
    table = undefined;
    guests = 1;
    seats = [];
    stage = "detail";
    if (zone?.tables.length === 1) table = getTable(zone.tables[0].id);
    render("floor-title");
  }
  function selectTable(id) {
    if (table?.id === id) return;
    table = getTable(id);
    guests = 1;
    seats = [];
    render("floor-people");
  }
  function selectSeat(number) {
    if (seats.includes(number)) seats = seats.filter((n) => n !== number);
    else if (guests === 1) seats = [number];
    else if (seats.length < guests) seats.push(number);
    render("floor-list-" + number);
  }
  function render(focus) {
    const scroll = dialog.scrollTop;
    const isDetail = stage === "detail" && !!zone;
    const heading = html("header", "", "dialog-head");
    const title = html("h2", isDetail ? zoneName(zone, t) : t("planTitle"));
    title.id = "floor-title";
    title.tabIndex = -1;
    heading.append(
      title,
      button("×", () => dialog.close(), "close"),
    );
    heading.lastChild.setAttribute("aria-label", t("close"));
    const main = html("div", "", "floor-content");
    if (isDetail && !lockedId)
      main.append(
        button(
          t("planOverview"),
          () => {
            stage = "overview";
            render("floor-title");
          },
          "floor-back",
        ),
      );
    main.append(
      html(
        "p",
        isDetail
          ? t(table && !tableOnly ? "planPickSeat" : "planPickTable")
          : t("planPickZone"),
        "floor-help",
      ),
    );
    const map = isDetail
      ? svg("svg", {
          viewBox: zone.box.join(" "),
          class: "floor-map floor-detail",
          "aria-label": title.textContent,
        })
      : floorIllustration(plan, {
          t,
          activeZone: zone?.id,
          onZone: selectZone,
        });
    if (isDetail)
      drawZone(map, zone, {
        t,
        active: true,
        table,
        seats,
        zoom: true,
        selectZone,
        selectTable,
        selectSeat,
        locked: !!lockedId,
        tableOnly,
      });
    main.append(map);
    if (!isDetail) {
      const alternatives = html("div", "", "floor-options");
      for (const area of plan.zones.filter(
        (candidate) => candidate.tables.length,
      ))
        alternatives.append(
          button(zoneName(area, t), () => selectZone(area.id), "floor-choice"),
        );
      main.append(alternatives);
    } else if (!lockedId && zone.tables.length > 1) {
      const alternatives = html("div", "", "floor-options");
      for (const candidate of zone.tables) {
        const choice = button(
          stationName(candidate, t),
          () => selectTable(candidate.id),
          "floor-choice",
        );
        choice.setAttribute("aria-pressed", String(candidate.id === table?.id));
        alternatives.append(choice);
      }
      main.append(alternatives);
    }
    if (isDetail && table && !tableOnly) {
      const controls = html("div", "", "floor-options floor-seat-list");
      const select = html("select");
      select.id = "floor-people";
      for (let i = 1; i <= table.seats.length; i++) {
        const option = html("option", String(i));
        option.value = String(i);
        select.append(option);
      }
      select.value = String(guests);
      select.addEventListener("change", () => {
        guests = Number(select.value);
        seats = seats.slice(0, guests);
        render("floor-people");
      });
      const people = html("label", t("people"), "floor-people");
      people.append(select);
      main.append(
        people,
        html(
          "p",
          t("seatChoose") + " · " + seats.length + "/" + guests,
          "floor-help",
        ),
      );
      for (const [i, item] of table.seats.entries()) {
        const n = i + 1;
        const choice = button(
          t(item[0] === "sofa" && table.kind === "sofa" ? "sofa" : "seat") +
            " " +
            n,
          () => selectSeat(n),
          "floor-choice",
        );
        choice.id = "floor-list-" + n;
        choice.setAttribute("aria-pressed", String(seats.includes(n)));
        controls.append(choice);
      }
      main.append(controls);
    }
    const footer = html("footer", "", "floor-confirm");
    footer.append(html("strong", locationLabel(table, t)));
    const confirm = button(
      t(tableOnly ? "planSelectLocation" : "planSave"),
      () => {
        if (!table || (!tableOnly && seats.length !== guests)) return;
        onChoose({
          table: table.id,
          guests,
          seats: [...seats].sort((a, b) => a - b),
        });
        dialog.close();
      },
      "primary",
    );
    confirm.disabled =
      !isDetail || !table || (!tableOnly && seats.length !== guests);
    footer.append(confirm);
    dialog.replaceChildren(heading, main, footer);
    dialog.scrollTop = focus === "floor-title" ? 0 : scroll;
    dialog
      .querySelector(focus ? "#" + focus : "#floor-title")
      ?.focus({ preventScroll: true });
  }
  render();
  if (!dialog.open) dialog.showModal();
}
