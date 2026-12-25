import {
  floorIllustration,
  floorPicker,
} from "/menu/floor-picker.mjs?v=balcony1";
import {
  PLAN_URL,
  planTables,
  syncPlanTables,
  vietnamesePlanText,
} from "/menu/plan-data.mjs?v=balcony1";

let request, currentPlan;
export function loadPlan() {
  if (!request)
    request = fetch(PLAN_URL, { signal: AbortSignal.timeout(6000) })
      .then((response) => {
        if (!response.ok) throw Error("Không tải được sơ đồ");
        return response.json();
      })
      .then((plan) => (currentPlan = plan))
      .catch((error) => {
        request = null;
        throw error;
      });
  return request;
}
export function withPlan(state) {
  return currentPlan ? syncPlanTables(state, currentPlan) : state;
}
export function posFloorControl(React) {
  const { createElement: h, useEffect, useState, useRef, Fragment } = React;
  return function PosFloorControl({ activeTable, onSelect }) {
    const [plan, setPlan] = useState(currentPlan);
    const [failed, setFailed] = useState(false);
    const preview = useRef(null),
      dialog = useRef(null);
    useEffect(() => {
      let active = true;
      loadPlan()
        .then((value) => {
          if (active) setPlan(value);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
      return () => {
        active = false;
      };
    }, []);
    useEffect(() => {
      if (!preview.current || !plan) return;
      const station = planTables(plan).find(
        (table) => table.id === activeTable,
      );
      const picture = floorIllustration(plan, {
        t: vietnamesePlanText(plan),
        activeZone: station?.zone.id,
      });
      picture.setAttribute("aria-hidden", "true");
      preview.current.replaceChildren(picture);
    }, [plan, activeTable]);

    async function show() {
      try {
        const layout = await loadPlan();
        setPlan(layout);
        setFailed(false);
        if (!dialog.current) return;
        floorPicker(dialog.current, {
          plan: layout,
          tables: planTables(layout),
          t: vietnamesePlanText(layout),
          guest: { table: activeTable, guests: 1, seats: [] },
          tableOnly: true,
          onChoose: (selection) => onSelect(selection.table),
        });
      } catch {
        setFailed(true);
      }
    }
    return h(
      Fragment,
      null,
      h(
        "button",
        {
          type: "button",
          className: "pos-floor-preview",
          onClick: show,
          "aria-haspopup": "dialog",
        },
        h("span", { ref: preview }),
        h("span", null, failed ? "Tải lại sơ đồ" : "Sơ đồ bàn"),
      ),
      h("dialog", {
        id: "floor-dialog",
        className: "pos-floor-dialog",
        ref: dialog,
        "aria-labelledby": "floor-title",
      }),
    );
  };
}
