import { stationLabel } from "./plan-data.mjs?v=party1";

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
    selected = new Map(),
    zoom,
    selectZone,
    selectTable,
    selectSeat,
    tableOnly = false,
  },
) {
  const [x, y, width, height] = zone.box;
  const layer = svg("g", { class: active ? "zone is-active" : "zone" });
  layer.append(svg("rect", { x, y, width, height, rx: 7, class: "zone-rect" }));
  label(layer, x + width / 2, y + 18, zoneName(zone, t), "zone-name");
  for (const fixture of zone.fixtures) drawShape(layer, fixture);
  for (const station of zone.tables) {
    const current = selected.has(station.id);
    const shell = svg("g", {
      class: current ? "station is-active" : "station",
    });
    const tableName = stationName(station, t);
    const tableShape = svg("g", { class: "floor-table-shape" });
    station.shapes.forEach((shape) => drawShape(tableShape, shape));
    if (zoom && !tableOnly && station.shapes.length) {
      interactive(tableShape, tableName, current, () =>
        selectTable(station.id),
      );
      tableShape.id = "map-table-" + station.id;
    }
    shell.append(tableShape);
    station.seats.forEach((item, i) => {
      const [, sx, sy, w, h] = item;
      const n = i + 1,
        seatSelected =
          station.kind === "sofa"
            ? current
            : selected.get(station.id)?.includes(n);
      const chair = svg("g", {
        class: seatSelected ? "seat-marker is-selected" : "seat-marker",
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
      if (zoom && !tableOnly)
        interactive(
          chair,
          station.kind === "sofa"
            ? tableName
            : t("seat") + " " + n + " · " + tableName,
          Boolean(seatSelected),
          () =>
            station.kind === "sofa"
              ? selectTable(station.id)
              : selectSeat(station.id, n),
        );
      if (zoom) chair.id = "map-seat-" + station.id + "-" + n;
      shell.append(chair);
    });
    if (zoom && (tableOnly || station.shapes.length)) {
      const [, tx, ty, tw, th] = station.shapes[0] || station.seats[0];
      const mode =
        station.kind === "counter"
          ? t("counter")
          : station.number
            ? String(station.number)
            : tableName;
      label(shell, tx + tw / 2, ty + th / 2, mode, "station-number");
    }
    if (zoom && tableOnly)
      interactive(shell, tableName, current, () => selectTable(station.id));
    layer.append(shell);
  }
  if (!zoom && zone.tables.length && selectZone)
    interactive(layer, zoneName(zone, t), active, () => selectZone(zone.id));
  root.append(layer);
}

export function floorIllustration(
  plan,
  { t, activeZone, selected = new Map(), onZone } = {},
) {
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
      active:
        zone.id === activeZone ||
        zone.tables.some((table) => selected.has(table.id)),
      selected,
      selectZone: onZone,
    });
  return map;
}

export function floorPicker(
  dialog,
  { plan, tables, t, guest, initialZone, tableOnly = false, onChoose },
) {
  const byId = new Map(tables.map((table) => [table.id, table]));
  const selected = new Map(
    tableOnly
      ? guest.table
        ? [[guest.table, []]]
        : []
      : (guest.positions ?? [])
          .filter((place) => byId.has(place.table))
          .map((place) => [place.table, [...place.seats]]),
  );
  let guests = String(guest.guests || 1);
  let zone =
    plan.zones.find((value) => value.id === initialZone) ??
    byId.get(selected.keys().next().value)?.zone;
  const validParty = () =>
    Number.isInteger(+guests) && +guests >= 1 && +guests <= 9999;
  const canChoose = () => selected.size > 0 && (tableOnly || validParty());

  function selectZone(id) {
    zone = plan.zones.find((value) => value.id === id);
    render("floor-zone-title");
  }
  function selectTable(id) {
    if (tableOnly) {
      selected.clear();
      selected.set(id, []);
    } else if (selected.has(id)) selected.delete(id);
    else selected.set(id, []);
    render("map-table-" + id, "pick-station-" + id);
  }
  function selectSeat(id, number) {
    const seats = selected.get(id) ?? [];
    selected.set(
      id,
      seats.includes(number)
        ? seats.filter((n) => n !== number)
        : [...seats, number],
    );
    render("map-seat-" + id + "-" + number, "pick-seat-" + id + "-" + number);
  }
  function pressedButton(text, id, action, on) {
    const item = button(text, action, "floor-choice");
    item.id = id;
    item.setAttribute("aria-pressed", String(on));
    return item;
  }

  function render(focus, fallback) {
    const scroll = dialog.scrollTop;
    const header = html("header", "", "dialog-head");
    const title = html("h2", t("planTitle"));
    title.id = "floor-title";
    title.tabIndex = -1;
    header.append(
      title,
      button("×", () => dialog.close(), "close"),
    );
    header.lastChild.setAttribute("aria-label", t("close"));
    const main = html("div", "", "floor-content");
    const confirm = button(
      t(tableOnly ? "planSelectLocation" : "planSave"),
      () => {
        if (!canChoose()) return;
        const positions = [...selected.entries()].map(([table, seats]) => ({
          table,
          seats: [...seats].sort((a, b) => a - b),
        }));
        onChoose({
          table: positions[0].table,
          guests: Number(guests),
          seats: positions[0].seats,
          positions,
        });
        dialog.close();
      },
      "primary",
    );
    confirm.disabled = !canChoose();

    if (!tableOnly) {
      const people = html("label", t("people"), "floor-people floor-party");
      const number = html("input");
      Object.assign(number, {
        id: "floor-people",
        type: "number",
        inputMode: "numeric",
        min: "1",
        max: "9999",
        step: "1",
        value: guests,
      });
      number.addEventListener("input", () => {
        guests = number.value;
        confirm.disabled = !canChoose();
      });
      people.append(number);
      main.append(people, html("p", t("planGroupHelp"), "floor-help"));
    }

    const mapTitle = html(
      "h3",
      zone ? zoneName(zone, t) : t("planPickZone"),
      "floor-zone-title",
    );
    mapTitle.id = "floor-zone-title";
    mapTitle.tabIndex = -1;
    if (zone) {
      main.append(
        button(
          t("planOverview"),
          () => {
            zone = undefined;
            render("floor-zone-title");
          },
          "floor-back",
        ),
        mapTitle,
      );
      const map = svg("svg", {
        viewBox: zone.box.join(" "),
        class: "floor-map floor-detail",
        "aria-label": mapTitle.textContent,
      });
      drawZone(map, zone, {
        t,
        active: true,
        selected,
        zoom: true,
        selectTable,
        selectSeat,
        tableOnly,
      });
      main.append(map);
      const controls = html("div", "", "floor-stations");
      for (const station of zone.tables) {
        const row = html("div", "", "floor-station-controls");
        row.append(
          pressedButton(
            stationName(station, t),
            "pick-station-" + station.id,
            () => selectTable(station.id),
            selected.has(station.id),
          ),
        );
        if (!tableOnly && station.kind !== "sofa") {
          for (let i = 1; i <= station.seats.length; i++)
            row.append(
              pressedButton(
                t("seat") + " " + i,
                "pick-seat-" + station.id + "-" + i,
                () => selectSeat(station.id, i),
                Boolean(selected.get(station.id)?.includes(i)),
              ),
            );
        }
        controls.append(row);
      }
      main.append(controls);
    } else {
      main.append(
        mapTitle,
        floorIllustration(plan, { t, selected, onZone: selectZone }),
      );
      const controls = html("div", "", "floor-options");
      for (const area of plan.zones.filter(
        (candidate) => candidate.tables.length,
      )) {
        controls.append(
          button(zoneName(area, t), () => selectZone(area.id), "floor-choice"),
        );
      }
      main.append(controls);
    }

    const footer = html("footer", "", "floor-confirm");
    if (selected.size) {
      const recap = html("div", "", "floor-selected-list");
      for (const [id, seats] of selected) {
        const location =
          locationLabel(byId.get(id), t) +
          (seats.length ? " · " + t("seats") + " " + seats.join(", ") : "");
        if (tableOnly) recap.append(html("strong", location));
        else
          recap.append(
            button(
              location + " ×",
              () => {
                selected.delete(id);
                render("floor-zone-title");
              },
              "floor-selection",
            ),
          );
      }
      footer.append(recap);
    } else footer.append(html("strong", t("tableChoose")));
    footer.append(confirm);
    dialog.replaceChildren(header, main, footer);
    dialog.scrollTop = focus === "floor-zone-title" ? 0 : scroll;
    const target =
      dialog.querySelector("#" + (focus || "floor-title")) ??
      (fallback && dialog.querySelector("#" + fallback));
    target?.focus({ preventScroll: true });
  }
  render();
  if (!dialog.open) dialog.showModal();
}
