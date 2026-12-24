const languages = {
  vi: "Tiếng Việt",
  en: "English",
  ko: "한국어",
  ja: "日本語",
  "zh-CN": "简体中文",
  ru: "Русский",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
};
const $ = (id) => document.getElementById(id);
const node = (tag, text, className) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
};
function button(label, onClick, className = "") {
  const control = node("button", label, className);
  control.type = "button";
  control.onclick = onClick;
  return control;
}
const read = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {}
};
const params = new URLSearchParams(location.search);
const cartKey = "bay-guest-cart:" + (params.get("table") || "general");
const scan = /^t[1-6]$/.test(params.get("table") || "")
  ? params.get("table")
  : "";
const cart = new Map(read(cartKey) || []);
const guest = read(cartKey + ":guest") || {
  table: scan || "",
  guests: 1,
  seats: [],
  attempt: null,
};
let catalog,
  dictionary,
  scope = "",
  active = "",
  query = "",
  busy = false;
const quantityControls = new Map();
let categoriesById;
const initial = navigator.languages.map((lang) =>
  lang.startsWith("zh") ? "zh-CN" : lang.split("-")[0],
);
let language =
  read("bay-menu-language") || initial.find((lang) => languages[lang]) || "en";
let focusedMenu;
const t = (key) => dictionary[language]?.[key] ?? dictionary.en[key] ?? key;
let money;
const format = (amount) => money.format(amount);
const dialog = $("checkout");
dialog.addEventListener("cancel", (event) => {
  if (busy) event.preventDefault();
});
dialog.addEventListener("close", () => {
  if (focusedMenu?.disabled) $("menu-search")?.focus();
  else focusedMenu?.focus();
});
function recordGuest() {
  write(cartKey + ":guest", guest);
}
function change(id, delta) {
  const current = (cart.get(id) || 0) + delta;
  if (current <= 0) cart.delete(id);
  else if (current <= 20 && (cart.has(id) || cart.size < 30))
    cart.set(id, current);
  write(cartKey, [...cart]);
}
function itemName(product) {
  if (categoriesById.get(product.categoryId)?.kind !== "food")
    return product.name;
  return dictionary[language]?.[product.id] ?? product.name;
}
function searchable(text) {
  return text
    .toLocaleLowerCase(language)
    .normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .replace(/đ/g, "d");
}
const total = () =>
  catalog.products.reduce(
    (sum, product) => sum + (cart.get(product.id) || 0) * product.price,
    0,
  );
const count = () => [...cart.values()].reduce((sum, qty) => sum + qty, 0);
function tableLabel(id) {
  const table = catalog.tables.find((row) => row.id === id);
  return table ? t("table") + " " + table.number : t("tableChoose");
}
function choice(value, label, selected, onClick) {
  const control = button(label, onClick, selected ? "is-selected" : "");
  control.value = value;
  control.setAttribute("aria-pressed", String(selected));
  return control;
}
function adjustQuantity(id, direction) {
  change(id, direction);
  updateCart();
}
function productControls(product) {
  const controls = node("div", "", "product-controls");
  const minus = button(
    "−",
    () => {
      adjustQuantity(product.id, -1);
      if (!cart.has(product.id)) plus.focus();
    },
    "subtract",
  );
  const quantity = node("span", "", "quantity");
  const plus = button("+", () => adjustQuantity(product.id, 1), "add");
  minus.setAttribute("aria-label", t("remove") + " " + itemName(product));
  plus.setAttribute("aria-label", t("add") + " " + itemName(product));
  controls.append(minus, quantity, plus);
  quantityControls.set(product.id, { minus, quantity, plus });
  return controls;
}
function renderList() {
  const list = $("list");
  const value = searchable(query.trim());
  quantityControls.clear();
  list.replaceChildren();
  for (const category of catalog.categories) {
    if (scope && scope !== category.kind) continue;
    if (active && category.id !== active) continue;
    const products = catalog.products.filter(
      (item) =>
        item.categoryId === category.id &&
        (!value ||
          searchable(itemName(item) + " " + item.name).includes(value)),
    );
    if (!products.length) continue;
    const section = node("section", "", "category");
    section.append(node("h2", t(category.id)));
    const grid = node("div", "", "products");
    for (const product of products) {
      const card = node("article", "", "product");
      const info = node("div", "", "product-info");
      info.append(node("h3", itemName(product)));
      if (itemName(product) !== product.name)
        info.append(node("small", product.name));
      info.append(node("strong", format(product.price)));
      card.append(info, productControls(product));
      grid.append(card);
    }
    section.append(grid);
    list.append(section);
  }
  if (!list.childElementCount) {
    const empty = node("div", "", "menu-empty");
    empty.append(
      node("p", t("noResults"), "empty-message"),
      button(
        t("clearFilters"),
        () => {
          scope = active = query = "";
          $("menu-search").value = "";
          renderFilters();
          renderList();
          $("menu-search").focus();
        },
        "filter-reset",
      ),
    );
    list.append(empty);
  }
  updateCart();
}
function updateCart() {
  for (const [id, controls] of quantityControls) {
    const qty = cart.get(id) ?? 0;
    controls.minus.hidden = controls.quantity.hidden = qty === 0;
    controls.quantity.textContent = String(qty);
    controls.plus.disabled = qty >= 20 || (!qty && cart.size >= 30);
  }
  $("cart-total").textContent = format(total());
  $("cart-count").textContent = String(count());
  $("review").disabled = !cart.size;
  const summary = $("cart-count").parentElement;
  summary.setAttribute(
    "aria-label",
    t("qty") + " " + count() + " · " + format(total()),
  );
}
function render() {
  money = new Intl.NumberFormat(language, {
    style: "currency",
    currency: "VND",
  });
  document.documentElement.lang = language;
  $("language").setAttribute("aria-label", t("language"));
  $("place").textContent = guest.table
    ? tableLabel(guest.table) + " · MŨI NÉ"
    : "117A NGUYỄN ĐÌNH CHIỂU · MŨI NÉ";
  $("title").textContent = t("menu");
  $("intro").textContent = t("browse");
  const app = $("app");
  const search = node("input");
  search.id = "menu-search";
  search.type = "search";
  search.placeholder = t("menuSearch");
  search.value = query;
  search.setAttribute("aria-label", t("menuSearch"));
  search.oninput = () => {
    query = search.value;
    renderList();
  };
  const filters = node("div", "", "filters");
  filters.id = "filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", t("menuCategories"));
  const scopes = node("div", "", "menu-scopes");
  scopes.id = "scopes";
  const controls = node("div", "", "menu-tools");
  controls.append(search, scopes, filters);
  const list = node("div");
  list.id = "list";
  const footer = node("footer", "", "cart-bar");
  const summary = node("div", "", "cart-summary");
  summary.setAttribute("role", "status");
  const quantity = node("span", "", "cart-count");
  quantity.id = "cart-count";
  summary.append(quantity, node("div", "", "cart-details"));
  const total = node("strong");
  total.id = "cart-total";
  summary.lastChild.append(node("small", t("cart")), total);
  footer.append(summary);
  const review = button(
    t("review"),
    () => {
      focusedMenu = review;
      showCart();
    },
    "primary",
  );
  review.id = "review";
  footer.append(review);
  app.replaceChildren(controls, list, footer);
  renderFilters();
  renderList();
}
function renderFilters() {
  const scopes = $("scopes");
  scopes.replaceChildren(
    ...[
      ["", "all"],
      ["food", "foodTab"],
      ["drink", "drinkTab"],
    ].map(([kind, label]) =>
      choice(kind, t(label), scope === kind, () => {
        scope = kind;
        active = "";
        renderFilters();
        renderList();
        [...scopes.children]
          .find((control) => control.value === scope)
          ?.focus();
      }),
    ),
  );
  const filters = $("filters");
  const scrollLeft = filters.scrollLeft;
  const categories = catalog.categories.filter(
    (category) => !scope || category.kind === scope,
  );
  filters.replaceChildren(
    ...[{ id: "" }, ...categories].map((cat) =>
      choice(
        cat.id,
        cat.id ? t(cat.id) : t("allCategories"),
        active === cat.id,
        () => {
          active = cat.id;
          renderFilters();
          renderList();
          [...filters.children]
            .find((control) => control.value === active)
            ?.focus();
        },
      ),
    ),
  );
  filters.scrollLeft = active ? scrollLeft : 0;
}
function area(title) {
  dialog.replaceChildren();
  const heading = node("header", "", "dialog-head");
  const titleLabel = node("h2", title);
  titleLabel.id = "cart-heading";
  heading.append(
    titleLabel,
    button(
      "×",
      () => {
        if (!busy) dialog.close();
      },
      "close",
    ),
  );
  heading.lastChild.setAttribute("aria-label", t("close"));
  dialog.append(heading);
  if (!dialog.open) dialog.showModal();
}
function showCart() {
  area(t("cart"));
  if (!cart.size) {
    dialog.append(node("p", t("empty")));
    renderList();
    return;
  }
  const list = node("div", "", "cart-list");
  for (const product of catalog.products) {
    const qty = cart.get(product.id);
    if (!qty) continue;
    const row = node("div", "", "cart-row");
    const meta = node("div");
    meta.append(
      node("strong", itemName(product)),
      node("small", format(product.price * qty)),
    );
    const minus = button("−", () => {
      change(product.id, -1);
      showCart();
    });
    const plus = button("+", () => {
      change(product.id, 1);
      showCart();
    });
    minus.setAttribute("aria-label", t("remove") + " " + itemName(product));
    plus.setAttribute("aria-label", t("add") + " " + itemName(product));
    plus.disabled = qty >= 20;
    row.append(meta, minus, node("b", String(qty)), plus);
    list.append(row);
  }
  const location = node("section", "", "location");
  location.append(
    node("h3", scan ? tableLabel(guest.table) : t("tableChoose")),
    node("p", t("layout"), "hint"),
  );
  if (!scan) {
    const floor = node("div", "", "floor");
    floor.append(
      ...catalog.tables.map((table) =>
        choice(table.id, tableLabel(table.id), guest.table === table.id, () => {
          guest.table = table.id;
          guest.seats = [];
          guest.guests = 1;
          recordGuest();
          showCart();
        }),
      ),
    );
    location.append(floor);
  }
  const table = catalog.tables.find((table) => table.id === guest.table);
  if (table) {
    const label = node("label", t("people"));
    const select = node("select");
    for (let i = 1; i <= table.seats; i++) {
      const op = node("option", String(i));
      op.value = i;
      select.append(op);
    }
    select.value = guest.guests;
    select.onchange = () => {
      guest.guests = Number(select.value);
      guest.seats = guest.seats.slice(0, guest.guests);
      recordGuest();
      showCart();
    };
    label.append(select);
    const seats = node("div", "", "seats");
    for (let i = 1; i <= table.seats; i++)
      seats.append(
        choice(String(i), t("seat") + " " + i, guest.seats.includes(i), () => {
          if (guest.seats.includes(i))
            guest.seats = guest.seats.filter((seat) => seat !== i);
          else if (guest.seats.length < guest.guests) guest.seats.push(i);
          else guest.seats = [...guest.seats.slice(1), i];
          recordGuest();
          showCart();
        }),
      );
    seats.append(node("span", tableLabel(table.id), "seat-table"));
    location.append(
      label,
      node(
        "h3",
        t("seatChoose") + " · " + guest.seats.length + "/" + guest.guests,
      ),
      seats,
    );
  }
  const message = node("p", "", "hint");
  message.setAttribute("role", "status");
  const submit = button(
    t("send"),
    () => submitOrder(submit, message),
    "primary",
  );
  dialog.append(
    list,
    location,
    node("strong", t("total") + " · " + format(total()), "total"),
    node("p", t("note"), "hint"),
    message,
    submit,
  );
  renderList();
}
async function submitOrder(submit, message) {
  if (busy) return;
  if (!guest.table || guest.seats.length !== guest.guests) {
    message.textContent = t("selectError");
    return;
  }
  const payload = {
    table: guest.table,
    guests: guest.guests,
    seats: guest.seats,
    items: [...cart].map(([id, qty]) => ({ id, qty })),
  };
  const signature = JSON.stringify(payload);
  if (guest.attempt?.signature !== signature)
    guest.attempt = { signature, key: crypto.randomUUID() };
  const key = guest.attempt.key;
  recordGuest();
  busy = true;
  submit.disabled = true;
  dialog.inert = true;
  message.textContent = t("sending");
  try {
    const response = await fetch("/api/qr/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, key }),
    });
    if (!response.ok) throw Error();
    const { code } = await response.json();
    cart.clear();
    write(cartKey, []);
    guest.attempt = null;
    recordGuest();
    area(t("sent"));
    dialog.append(
      node("strong", code, "receipt"),
      node(
        "p",
        tableLabel(guest.table) +
          " · " +
          t("seats") +
          " " +
          guest.seats.join(", "),
      ),
      node("p", t("sentBody")),
      button(t("back"), () => dialog.close(), "primary"),
    );
    renderList();
  } catch {
    message.textContent = t("error");
  } finally {
    busy = false;
    submit.disabled = false;
    dialog.inert = false;
  }
}
async function init() {
  for (const [id, name] of Object.entries(languages)) {
    const opt = node("option", name);
    opt.value = id;
    $("language").append(opt);
  }
  $("language").value = language;
  const responses = await Promise.all([
    fetch("/menu/catalog.json?v=20261224-menu2"),
    fetch("/menu/languages.json?v=20261224-menu2"),
  ]);
  if (responses.some((response) => !response.ok)) throw Error();
  [catalog, dictionary] = await Promise.all(
    responses.map((response) => response.json()),
  );
  categoriesById = new Map(
    catalog.categories.map((category) => [category.id, category]),
  );
  if (!catalog.tables.some((table) => table.id === guest.table))
    guest.table = "";
  for (const id of cart.keys())
    if (!catalog.products.some((product) => product.id === id)) cart.delete(id);
  $("language").onchange = () => {
    language = $("language").value;
    write("bay-menu-language", language);
    render();
  };
  render();
}
init().catch(
  () =>
    ($("app").textContent = dictionary
      ? t("failed")
      : "Menu unavailable. Reload to try again."),
);
