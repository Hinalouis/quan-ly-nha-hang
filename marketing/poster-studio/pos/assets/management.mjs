import { orderLocationText } from "../../menu/order-locations.mjs";
import { deletePaidBill } from "./bills.mjs?v=party1";
import {
  billTotal,
  rangeFor,
  reportFor,
  revisePaidBill,
  vnDay,
} from "./report-data.mjs?v=party1";

const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});
const when = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});
const methods = { cash: "Tiền mặt", transfer: "Chuyển khoản", other: "Khác" };
const whole = (value) =>
  /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value));
const defaults = {
  period: "7",
  from: "",
  to: "",
  method: "",
  table: "",
  group: "day",
  rank: "qty",
  limit: "5",
  trend: true,
  top: true,
  payments: true,
  categories: true,
};
const preferenceKey = "bay-dashboard-v1";

export function managementViews({
  React,
  useApp,
  actions,
  Modal,
  Confirm,
  EditProduct,
  ReceiveStock,
  uid,
}) {
  const { createElement: h, useState, useEffect } = React;
  const button = (label, onClick, primary = false, props = {}) =>
    h(
      "button",
      {
        type: "button",
        className: "btn " + (primary ? "btn-primary" : "btn-ghost"),
        onClick,
        ...props,
      },
      label,
    );
  const input = (label, props) =>
    h("label", { className: "manage-field" }, label, h("input", props));
  const select = (label, value, change, options) =>
    h(
      "label",
      { className: "manage-field" },
      label,
      h(
        "select",
        {
          "aria-label": label,
          value,
          onChange: (event) => change(event.target.value),
        },
        options.map(([id, name]) => h("option", { key: id, value: id }, name)),
      ),
    );
  const totals = (entries, display = (name) => name) =>
    h(
      "dl",
      { className: "payment-list" },
      entries.map(([name, total]) =>
        h(
          "div",
          { key: name },
          h("dt", null, display(name)),
          h("dd", null, money.format(total)),
        ),
      ),
    );
  const search = (value, set, placeholder) =>
    input("Tìm kiếm", {
      type: "search",
      value,
      placeholder,
      onChange: (event) => set(event.target.value),
    });
  const panel = (title, children) =>
    h("section", { className: "manage-panel" }, h("h2", null, title), children);
  const empty = (message) => h("p", { className: "manage-empty" }, message);
  const toolbar = (...children) =>
    h("div", { className: "manage-toolbar" }, ...children);
  const tabs = (items, active, set) =>
    h(
      "div",
      { className: "manage-tabs" },
      items.map(([name, label]) =>
        button(label, () => set(name), active === name, {
          key: name,
          "aria-pressed": active === name,
        }),
      ),
    );
  const screen = (title, subtitle, children, end) =>
    h(
      "div",
      { className: "manage-screen" },
      h(
        "header",
        { className: "manage-heading" },
        h("div", null, h("h1", null, title), h("p", null, subtitle)),
        end,
      ),
      children,
    );
  const table = (columns, rows, message = "Không có dữ liệu phù hợp.") =>
    rows.length
      ? h(
          "div",
          { className: "manage-table" },
          h(
            "table",
            null,
            h(
              "thead",
              null,
              h(
                "tr",
                null,
                columns.map((column) =>
                  h("th", { key: column, scope: "col" }, column),
                ),
              ),
            ),
            h(
              "tbody",
              null,
              rows.map(([id, ...cells]) =>
                h(
                  "tr",
                  { key: id },
                  cells.map((cell, index) => h("td", { key: index }, cell)),
                ),
              ),
            ),
          ),
        )
      : empty(message);

  const categoryView = (state) => [
    ["", "Tất cả nhóm"],
    ...state.categories.map((category) => [category.id, category.name]),
  ];
  const categoryName = (state, product) =>
    state.categories.find((c) => c.id === product.categoryId)?.name || "Khác";
  const matching = (name, query) =>
    String(name)
      .toLocaleLowerCase("vi")
      .includes(query.trim().toLocaleLowerCase("vi"));
  function saveState(next, setState, toast, message) {
    try {
      localStorage.setItem("bay-pos-v1", JSON.stringify(next));
      setState(next);
      toast(message);
      return true;
    } catch {
      toast("Không lưu được. Kiểm tra dung lượng trình duyệt.", "err");
      return false;
    }
  }

  function Dashboard() {
    const { state } = useApp();
    const [prefs, setPrefs] = useState(() => {
      try {
        return {
          ...defaults,
          ...JSON.parse(localStorage.getItem(preferenceKey)),
        };
      } catch {
        return defaults;
      }
    });
    const [customizing, setCustomizing] = useState(false);
    useEffect(() => {
      try {
        localStorage.setItem(preferenceKey, JSON.stringify(prefs));
      } catch {}
    }, [prefs]);
    const set = (key, value) =>
      setPrefs((current) => ({ ...current, [key]: value }));
    const [from, to] = rangeFor(prefs);
    const data = reportFor(state, prefs);
    const max = Math.max(
      1,
      ...data.trend.map((point) => Math.max(point.sales, point.cost)),
    );
    const ranking =
      prefs.rank === "qty"
        ? (value) => value + " món"
        : (value) => money.format(value);
    const range =
      from && to
        ? from === to
          ? from
          : from + " đến " + to
        : from
          ? "Từ " + from
          : to
            ? "Đến " + to
            : "Toàn bộ thời gian";
    const cards = [
      ["Doanh thu sau giảm giá", money.format(data.sales), "revenue"],
      ["Hóa đơn đã thanh toán", String(data.count), "bills"],
      [
        "Trung bình mỗi bill",
        money.format(data.count ? data.sales / data.count : 0),
        "average",
      ],
      ["Chi nhập kho trong kỳ", money.format(data.cost), "cost"],
    ];
    return screen(
      "Dashboard",
      "Theo dõi doanh thu, món bán chạy và chi nhập kho.",
      [
        toolbar(
          select(
            "Khoảng thời gian",
            prefs.period,
            (value) => set("period", value),
            [
              ["1", "Hôm nay"],
              ["7", "7 ngày gần nhất"],
              ["30", "30 ngày gần nhất"],
              ["all", "Toàn bộ"],
              ["custom", "Tùy chọn"],
            ],
          ),
          prefs.period === "custom" &&
            input("Từ ngày", {
              type: "date",
              value: prefs.from,
              max: prefs.to || undefined,
              onChange: (event) => set("from", event.target.value),
            }),
          prefs.period === "custom" &&
            input("Đến ngày", {
              type: "date",
              value: prefs.to,
              min: prefs.from || undefined,
              onChange: (event) => set("to", event.target.value),
            }),
          select("Bàn", prefs.table, (value) => set("table", value), [
            ["", "Tất cả bàn"],
            ...state.tables.map((t) => [t.id, t.name]),
          ]),
          select("Thanh toán", prefs.method, (value) => set("method", value), [
            ["", "Mọi hình thức"],
            ...Object.entries(methods).filter(([id]) => id !== "other"),
          ]),
        ),
        h(
          "section",
          { className: "kpi-grid", "aria-label": "Chỉ số chính" },
          cards.map(([label, value, kind]) =>
            h(
              "div",
              { className: "kpi " + kind, key: label },
              h("span", null, label),
              h("strong", null, value),
            ),
          ),
        ),
        prefs.trend &&
          panel(
            "Doanh thu và chi nhập kho",
            h(
              "div",
              null,
              h(
                "p",
                { className: "manage-muted" },
                range +
                  " · Giờ Việt Nam. Chi nhập kho tính toàn quán trong kỳ.",
              ),
              data.trend.length
                ? h(
                    "div",
                    null,
                    h(
                      "div",
                      { className: "chart-key" },
                      h("span", null, "Doanh thu"),
                      h("span", null, "Chi nhập"),
                    ),
                    h(
                      "div",
                      { className: "chart-scroll" },
                      h(
                        "div",
                        {
                          className: "chart",
                          style: {
                            gridTemplateColumns:
                              "repeat(" +
                              data.trend.length +
                              ", minmax(62px, 1fr))",
                          },
                        },
                        data.trend.map((point) =>
                          h(
                            "div",
                            { className: "chart-point", key: point.key },
                            h(
                              "div",
                              {
                                className: "chart-bars",
                                title:
                                  point.key +
                                  " · Thu " +
                                  money.format(point.sales) +
                                  " · Chi " +
                                  money.format(point.cost),
                              },
                              h("i", {
                                className: "sales-bar",
                                style: {
                                  height:
                                    (Math.max(0, point.sales) / max) * 100 +
                                    "%",
                                },
                              }),
                              h("i", {
                                className: "cost-bar",
                                style: {
                                  height: (point.cost / max) * 100 + "%",
                                },
                              }),
                            ),
                            h(
                              "time",
                              { dateTime: point.key },
                              point.key.slice(8) + "/" + point.key.slice(5, 7),
                            ),
                            h("small", null, money.format(point.sales)),
                          ),
                        ),
                      ),
                    ),
                  )
                : empty("Chưa có giao dịch trong khoảng đã chọn."),
            ),
          ),
        (prefs.top || prefs.payments || prefs.categories) &&
          h(
            "div",
            { className: "insight-grid" },
            prefs.top &&
              panel(
                "Món bán chạy",
                data.top.length
                  ? h(
                      "ol",
                      { className: "rank-list" },
                      data.top.map((item) =>
                        h(
                          "li",
                          { key: item.id },
                          h("span", null, item.name),
                          h("b", null, ranking(item[prefs.rank])),
                        ),
                      ),
                    )
                  : empty("Chưa có món nào được bán trong khoảng đã chọn."),
              ),
            prefs.payments &&
              panel(
                "Doanh thu theo thanh toán",
                data.payments.length
                  ? totals(
                      data.payments,
                      (name) => methods[name] || methods.other,
                    )
                  : empty("Chưa có hóa đơn đã thanh toán."),
              ),
            prefs.categories &&
              panel(
                "Tiền món theo nhóm",
                data.categories.length
                  ? h(
                      "div",
                      null,
                      h(
                        "p",
                        { className: "manage-muted" },
                        "Tính trước giảm giá hóa đơn.",
                      ),
                      totals(data.categories),
                    )
                  : empty("Chưa có doanh số theo nhóm."),
              ),
          ),
        customizing &&
          h(
            Modal,
            {
              open: true,
              title: "Tùy chỉnh Dashboard",
              onClose: () => setCustomizing(false),
            },
            h(
              "div",
              { className: "manage-form" },
              select(
                "Gộp doanh thu theo",
                prefs.group,
                (value) => set("group", value),
                [
                  ["day", "Ngày"],
                  ["week", "Tuần"],
                ],
              ),
              select(
                "Xếp hạng món theo",
                prefs.rank,
                (value) => set("rank", value),
                [
                  ["qty", "Số lượng bán"],
                  ["sales", "Tiền món trước giảm giá"],
                ],
              ),
              select(
                "Số món hiển thị",
                prefs.limit,
                (value) => set("limit", value),
                [
                  ["5", "5 món"],
                  ["10", "10 món"],
                  ["15", "15 món"],
                ],
              ),
              ...[
                ["trend", "Biểu đồ doanh thu và chi nhập"],
                ["top", "Món bán chạy"],
                ["payments", "Hình thức thanh toán"],
                ["categories", "Tiền món theo nhóm"],
              ].map(([key, label]) =>
                h(
                  "label",
                  { key },
                  h("input", {
                    type: "checkbox",
                    checked: prefs[key],
                    onChange: (event) => set(key, event.target.checked),
                  }),
                  " ",
                  label,
                ),
              ),
              h(
                "div",
                { className: "manage-actions" },
                button("Đặt lại mặc định", () => setPrefs(defaults)),
                button("Xong", () => setCustomizing(false), true),
              ),
            ),
          ),
      ],
      button("Tùy chỉnh", () => setCustomizing(true), true),
    );
  }

  function CountEditor({ product, field, close }) {
    const { state, setState, toast } = useApp();
    const [value, setValue] = useState(String(product[field] ?? 0));
    const sold = field === "sold";
    const label = sold ? "Số lượng đã bán" : "Số lượng tồn";
    function save() {
      if (!whole(value)) return;
      const next = {
        ...state,
        products: state.products.map((item) =>
          item.id === product.id ? { ...item, [field]: Number(value) } : item,
        ),
      };
      if (saveState(next, setState, toast, "Đã lưu " + product.name)) close();
    }
    return h(
      Modal,
      { open: true, title: label + " · " + product.name, onClose: close },
      h(
        "form",
        {
          className: "manage-form",
          onSubmit: (event) => {
            event.preventDefault();
            save();
          },
        },
        h(
          "p",
          { className: "manage-muted" },
          sold
            ? "Số này dùng cho bộ đếm của món. Doanh thu và báo cáo theo ngày lấy từ hóa đơn."
            : "Nhập số đếm thực tế. Dùng Nhập kho để ghi nhận đợt nhập và chi phí.",
        ),
        input(label, {
          type: "number",
          value,
          min: 0,
          step: 1,
          autoFocus: true,
          required: true,
          onChange: (event) => setValue(event.target.value),
        }),
        h(
          "div",
          { className: "manage-actions" },
          button("Đóng", close),
          button("Lưu thay đổi", undefined, true, {
            type: "submit",
            disabled: !whole(value),
          }),
        ),
      ),
    );
  }

  function BillEditor({ bill, close }) {
    const { state, setState, toast } = useApp();
    const [items, setItems] = useState(() =>
      bill.items.map((item) => ({ ...item })),
    );
    const [discount, setDiscount] = useState(String(bill.discount || 0));
    const [method, setMethod] = useState(bill.method || "");
    const [picked, setPicked] = useState("");
    const [error, setError] = useState("");
    function addItem() {
      const product = state.products.find((p) => p.id === picked);
      if (!product) return;
      setItems((old) => [
        ...old,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          qty: 1,
        },
      ]);
      setPicked("");
    }
    function patch(index, update) {
      setItems((old) =>
        old.map((item, i) => (i === index ? { ...item, ...update } : item)),
      );
    }
    function save(event) {
      event.preventDefault();
      if (!whole(discount)) return;
      try {
        const next = revisePaidBill(state, bill, {
          items: items.map((item) => ({
            ...item,
            qty: Number(item.qty),
            note: item.note?.trim() || "",
          })),
          discount: Number(discount),
          method: method || bill.method,
        });
        if (saveState(next, setState, toast, "Đã sửa " + bill.code)) close();
      } catch (error) {
        setError(error.message);
      }
    }
    return h(
      Modal,
      {
        open: true,
        title: "Chỉnh sửa " + bill.code,
        onClose: close,
        wide: true,
      },
      h(
        "form",
        { className: "manage-form", onSubmit: save },
        h(
          "p",
          { className: "manage-muted" },
          "Đổi số lượng sẽ cập nhật doanh thu, số đã bán và tồn của món theo dõi kho.",
        ),
        h(
          "div",
          { className: "edit-lines" },
          items.map((item, index) =>
            h(
              "div",
              { className: "edit-line", key: index },
              h(
                "div",
                null,
                h("strong", null, item.name),
                h("small", null, money.format(item.price)),
              ),
              input("Số lượng", {
                type: "number",
                required: true,
                min: 1,
                step: 1,
                value: item.qty,
                onChange: (event) => patch(index, { qty: event.target.value }),
              }),
              input("Ghi chú", {
                value: item.note || "",
                onChange: (event) => patch(index, { note: event.target.value }),
              }),
              button("Bỏ món", () =>
                setItems((old) => old.filter((_, i) => i !== index)),
              ),
            ),
          ),
        ),
        toolbar(
          select("Thêm món", picked, setPicked, [
            ["", "Chọn món"],
            ...state.products.map((p) => [p.id, p.name]),
          ]),
          button("+ Thêm", addItem, false, { disabled: !picked }),
        ),
        toolbar(
          input("Giảm giá (₫)", {
            type: "number",
            min: 0,
            step: 1,
            required: true,
            value: discount,
            onChange: (event) => setDiscount(event.target.value),
          }),
          select("Thanh toán", method, setMethod, [
            ["", "Giữ hình thức cũ"],
            ["cash", methods.cash],
            ["transfer", methods.transfer],
          ]),
        ),
        h(
          "strong",
          null,
          "Tổng sau giảm giá " +
            money.format(billTotal({ items, discount: Number(discount) })),
        ),
        error && h("p", { role: "alert", className: "manage-error" }, error),
        h(
          "div",
          { className: "manage-actions" },
          button("Đóng", close),
          button("Lưu thay đổi", undefined, true, { type: "submit" }),
        ),
      ),
    );
  }

  function Sold() {
    const { state, setState, toast } = useApp();
    const [deleting, setDeleting] = useState(null);
    const [view, setView] = useState("orders");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [date, setDate] = useState("");
    const [selected, setSelected] = useState(null);
    const changeView = (view) => {
      setView(view);
      setQuery("");
    };
    const labelOf = (bill) =>
      orderLocationText(
        bill,
        (id) =>
          state.tables.find((table) => table.id === id)?.name || "Mang về",
      ) || "Mang về";
    const orders = state.orders
      .filter((bill) => {
        if (bill.status !== "paid") return false;
        const tableName = labelOf(bill);
        return (
          (!date || vnDay(bill.paidAt ?? bill.createdAt ?? 0) === date) &&
          matching(
            bill.code +
              " " +
              tableName +
              " " +
              bill.items.map((item) => item.name).join(" "),
            query,
          )
        );
      })
      .sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt));
    const products = state.products
      .filter(
        (p) =>
          (!category || p.categoryId === category) && matching(p.name, query),
      )
      .sort((a, b) => (b.sold || 0) - (a.sold || 0));
    return screen(
      "Đã bán",
      "Tra cứu và chỉnh sửa hóa đơn đã thanh toán hoặc số lượng đã bán của từng món.",
      [
        tabs(
          [
            ["orders", "Hóa đơn"],
            ["products", "Theo món"],
          ],
          view,
          changeView,
        ),
        toolbar(
          search(
            query,
            setQuery,
            view === "orders" ? "Mã bill, tên bàn hoặc món" : "Tên món",
          ),
          view === "orders"
            ? input("Ngày thanh toán", {
                type: "date",
                value: date,
                onChange: (event) => setDate(event.target.value),
              })
            : select("Nhóm món", category, setCategory, categoryView(state)),
        ),
        view === "orders"
          ? table(
              ["Hóa đơn", "Thanh toán lúc", "Món", "Tổng tiền", "Thao tác"],
              orders.map((bill) => [
                bill.id,
                h(
                  "div",
                  null,
                  h("strong", null, bill.code),
                  h("small", null, labelOf(bill)),
                ),
                h(
                  "div",
                  null,
                  when.format(bill.paidAt ?? bill.createdAt ?? 0),
                  h("small", null, methods[bill.method] || methods.other),
                ),
                bill.items
                  .map((item) => item.qty + " × " + item.name)
                  .join(" · "),
                h("strong", null, money.format(billTotal(bill))),
                h(
                  "div",
                  { className: "row-actions" },
                  button("Chỉnh sửa", () => setSelected(bill), false, {
                    "aria-label": "Chỉnh sửa " + bill.code,
                  }),
                  button("Xóa", () => setDeleting(bill), false, {
                    "aria-label": "Xóa " + bill.code,
                  }),
                ),
              ]),
              "Chưa có hóa đơn phù hợp.",
            )
          : table(
              ["Món", "Nhóm", "Đã bán", "Thao tác"],
              products.map((p) => [
                p.id,
                h("strong", null, p.name),
                categoryName(state, p),
                p.sold || 0,
                button("Chỉnh sửa", () => setSelected(p), false, {
                  "aria-label": "Chỉnh sửa đã bán " + p.name,
                }),
              ]),
            ),
        deleting &&
          h(Confirm, {
            open: true,
            title: "Xóa hóa đơn " + deleting.code + "?",
            message:
              "Hóa đơn sẽ bị xóa khỏi báo cáo, số đã bán và tồn kho sẽ được điều chỉnh. Thao tác không hoàn tác được.",
            danger: true,
            onCancel: () => setDeleting(null),
            onOk: () => {
              const next = deletePaidBill(state, deleting.id);
              if (saveState(next, setState, toast, "Đã xóa " + deleting.code))
                setDeleting(null);
            },
          }),
        selected &&
          (view === "orders"
            ? h(BillEditor, { bill: selected, close: () => setSelected(null) })
            : h(CountEditor, {
                product: selected,
                field: "sold",
                close: () => setSelected(null),
              })),
      ],
    );
  }

  function Inventory() {
    const { state } = useApp();
    const [view, setView] = useState("stock");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [filter, setFilter] = useState("all");
    const [editor, setEditor] = useState(null);
    const tracked = state.products.filter((p) => p.trackStock);
    const products = tracked.filter(
      (p) =>
        matching(p.name, query) &&
        (!category || p.categoryId === category) &&
        (filter === "all" ||
          (filter === "low" ? p.stock > 0 && p.stock <= 5 : p.stock <= 0)),
    );
    const entries = [...state.stockEntries].sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    const close = () => setEditor(null);
    return screen(
      "Tồn kho",
      "Theo dõi số lượng thực tế và các đợt nhập hàng.",
      [
        h(
          "div",
          { className: "stock-summary" },
          h("span", null, h("b", null, tracked.length), " món theo dõi"),
          h(
            "span",
            null,
            h(
              "b",
              null,
              tracked.filter((p) => p.stock > 0 && p.stock <= 5).length,
            ),
            " sắp hết (≤ 5)",
          ),
          h(
            "span",
            null,
            h("b", null, tracked.filter((p) => p.stock <= 0).length),
            " hết hàng",
          ),
        ),
        tabs(
          [
            ["stock", "Tồn hiện tại"],
            ["history", "Lịch sử nhập"],
          ],
          view,
          setView,
        ),
        view === "stock" &&
          toolbar(
            search(query, setQuery, "Tên món"),
            select("Nhóm món", category, setCategory, categoryView(state)),
            select("Trạng thái", filter, setFilter, [
              ["all", "Tất cả"],
              ["low", "Sắp hết"],
              ["out", "Hết hàng"],
            ]),
          ),
        view === "stock"
          ? table(
              ["Món", "Nhóm", "Tồn hiện tại", "Thao tác"],
              products.map((p) => [
                p.id,
                h("strong", null, p.name),
                categoryName(state, p),
                h(
                  "span",
                  { className: "stock-pill" + (p.stock <= 5 ? " low" : "") },
                  p.stock + " " + p.unit,
                ),
                h(
                  "div",
                  { className: "row-actions" },
                  button(
                    "Nhập kho",
                    () => setEditor({ product: p, receive: true }),
                    true,
                  ),
                  button("Chỉnh sửa", () => setEditor({ product: p }), false, {
                    "aria-label": "Chỉnh sửa tồn " + p.name,
                  }),
                ),
              ]),
            )
          : table(
              ["Thời điểm", "Món", "Số lượng nhập", "Chi phí"],
              entries.map((entry) => [
                entry.id,
                when.format(entry.createdAt),
                entry.productName ||
                  state.products.find((p) => p.id === entry.productId)?.name ||
                  "Món đã xóa",
                entry.qty,
                money.format(entry.qty * entry.cost),
              ]),
              "Chưa có lịch sử nhập kho.",
            ),
        editor &&
          (editor.receive
            ? h(ReceiveStock, { product: editor.product, onClose: close })
            : h(CountEditor, {
                product: editor.product,
                field: "stock",
                close,
              })),
      ],
    );
  }

  function Menu() {
    const { state } = useApp();
    const { deleteProduct } = actions();
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [editor, setEditor] = useState(null);
    const [remove, setRemove] = useState(null);
    const products = state.products.filter(
      (p) =>
        matching(p.name, query) && (!category || p.categoryId === category),
    );
    return screen(
      "Thực đơn",
      "Quản lý tên, nhóm, giá bán và thiết lập theo dõi kho cho từng món.",
      [
        toolbar(
          search(query, setQuery, "Tên món"),
          select("Nhóm món", category, setCategory, categoryView(state)),
        ),
        table(
          ["Món", "Nhóm", "Giá bán", "Theo dõi kho", "Thao tác"],
          products.map((p) => [
            p.id,
            h("strong", null, p.name),
            categoryName(state, p),
            money.format(p.price),
            p.trackStock ? "Có" : "—",
            h(
              "div",
              { className: "row-actions" },
              button("Chỉnh sửa", () => setEditor(p), false, {
                "aria-label": "Chỉnh sửa món " + p.name,
              }),
              button("Xóa", () => setRemove(p)),
            ),
          ]),
        ),
        editor &&
          h(EditProduct, { product: editor, onClose: () => setEditor(null) }),
        remove &&
          h(Confirm, {
            open: true,
            title: "Xóa món?",
            message:
              "Xóa " + remove.name + " khỏi thực đơn. Hóa đơn cũ vẫn được lưu.",
            danger: true,
            onOk: () => {
              deleteProduct(remove.id);
              setRemove(null);
            },
            onCancel: () => setRemove(null),
          }),
      ],
      button(
        "+ Thêm món",
        () =>
          setEditor({
            id: uid(),
            name: "",
            price: 0,
            categoryId: state.categories[0]?.id || "c1",
            unit: "ly",
            stock: 0,
            trackStock: true,
            sold: 0,
          }),
        true,
      ),
    );
  }
  return { Dashboard, Sold, Inventory, Menu };
}
