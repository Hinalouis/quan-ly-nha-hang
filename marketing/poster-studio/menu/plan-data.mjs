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

export const PLAN_URL = "/menu/floor-plan.json?v=balcony1";

export function syncPlanTables(state, plan) {
  const stations = planTables(plan);
  const previous = new Map(state.tables.map((table) => [table.id, table]));
  const occupied = new Set(
    state.orders
      .filter((order) => order.status === "open")
      .map((order) => order.tableId),
  );
  const updated = stations.map((station) => {
    const old = previous.get(station.id);
    previous.delete(station.id);
    return {
      ...old,
      id: station.id,
      name: floorLabel(station),
      status: occupied.has(station.id) ? "serving" : "empty",
      floor: true,
    };
  });
  const tables = [...updated, ...previous.values()];
  return state.tables.length === tables.length &&
    tables.every((table, index) => {
      const old = state.tables[index];
      return (
        table === old ||
        (table.id === old.id &&
          table.name === old.name &&
          table.status === old.status &&
          old.floor === true)
      );
    })
    ? state
    : { ...state, tables };
}

export function vietnamesePlanText(plan) {
  const translations = new Map([
    ["planTitle", "Sơ đồ chỗ ngồi"],
    ["planEntrance", "LỐI VÀO"],
    ["planAisle", "Lối đi"],
    ["planOutside", "Ngoài lối vào"],
    ["planOverview", "Xem toàn bộ sơ đồ"],
    ["planPickZone", "Chọn khu trên sơ đồ."],
    ["planPickTable", "Chọn bàn, sofa hoặc quầy."],
    ["planSelectLocation", "Mở bàn trong POS"],
    ["tableChoose", "Chưa chọn vị trí"],
    ["table", "Bàn"],
    ["sofa", "Sofa"],
    ["sofaL", "Sofa L"],
    ["counter", "Quầy"],
    ["seat", "Ghế"],
    ["close", "Đóng"],
    ...plan.zones.map((zone) => ["zone_" + zone.id, zone.label]),
  ]);
  return (key) => translations.get(key) ?? key;
}
