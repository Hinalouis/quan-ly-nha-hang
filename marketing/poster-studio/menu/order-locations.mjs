export function orderLocations(order) {
  if (order?.positions?.length) return order.positions;
  return order?.tableId
    ? [
        {
          tableId: order.tableId,
          tableLabel: order.tableLabel,
          seats: order.seats || [],
        },
      ]
    : [];
}

export function billAtTable(order, id) {
  return orderLocations(order).some((place) => place.tableId === id);
}

export function occupiedTables(orders) {
  return new Set(
    orders
      .filter((order) => order.status === "open")
      .flatMap((order) => orderLocations(order).map((place) => place.tableId)),
  );
}

export function orderLocationText(order, nameForId = (id) => id) {
  return orderLocations(order)
    .map(
      (place) =>
        (place.tableLabel || nameForId(place.tableId)) +
        (place.seats?.length ? " · Ghế " + place.seats.join(", ") : ""),
    )
    .join(" / ");
}
