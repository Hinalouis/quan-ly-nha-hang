export function planTables(plan) {
  return plan.zones.flatMap((zone) =>
    zone.tables.map((table) => ({ ...table, zone })),
  );
}

export function stationLabel(table, t) {
  if (table.number) return t(table.kind) + " " + table.number;
  return ["counter", "sofaL"].includes(table.kind) ? t(table.kind) : "";
}

export function floorLabel(table) {
  if (!table) return "";
  const name = stationLabel(
    table,
    (kind) =>
      ({
        table: "Bàn",
        sofa: "Sofa",
        counter: "Quầy",
        sofaL: "Sofa L",
      })[kind],
  );
  return name && table.kind !== "counter"
    ? table.zone.label + " · " + name
    : table.zone.label;
}
