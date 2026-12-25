const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../marketing/poster-studio");
require(path.join(root, "renderer.js"));
const window = {};
require("node:vm").runInNewContext(fs.readFileSync(path.join(root, "kit-render.js"), "utf8"), {window});
const R = globalThis.BayRender, K = window.BayKit;
const image = "data:image/png;base64,AAAA";
const assets = { bay: image, custom: image };
const make = (mode) => ({
  ...R.clone(mode === "sports" ? R.DEFAULT : R.MOVIE),
  background: "custom", titleFont: "Georgia", bodyFont: "Verdana",
  titleTextColor: "#123456", bodyTextColor: "#ABCDEF",
  backgroundZoom: 150, backgroundX: 80, backgroundY: 20,
  decals: [{id:"user1", key:"custom", size:480}]
});
for (const mode of ["sports", "movie"]) {
  test(mode + " renders custom text, background position and image layer", () => {
    const svg = R.svg(make(mode), assets, mode);
    assert.match(svg, /font-family="Georgia, Times New Roman, serif"/);
    assert.match(svg, /font-family="Verdana, Arial, sans-serif"/);
    assert.ok(svg.includes('fill="#123456"'));
    assert.ok(svg.includes('fill="#ABCDEF"'));
    assert.ok(svg.includes('overflow="hidden"><image x="-432" y="-135" width="1620" height="2025"'));
    assert.match(svg, /data-part="Stickeruser1-1"[^>]*data-layer="decor"/);
  });
}
test("Invalid or unset text overrides preserve the original template", () => {
  const state = {...R.DEFAULT, titleFont: "invalid", titleTextColor: "url(evil)"};
  assert.equal(R.svg(state, assets), R.svg(R.DEFAULT, assets));
});
test("Background position cannot expose an uncovered edge", () => {
  for (const zoom of [100,125,200]) for (const x of [0,50,100]) for (const y of [0,50,100]) {
    const c = R.cropGeometry(1080,1350,zoom,x,y);
    assert.ok(c.x <= 0 && c.y <= 0 && c.x+c.w >= 1080 && c.y+c.h >= 1350);
  }
});
test("Free design background crop is used by SVG export", () => {
  const svg = K.svg({title:"Custom",format:"portrait",background:{
    asset:"custom",color:"#333333",overlay:0,zoom:150,x:80,y:20
  },layers:[]}, assets);
  assert.ok(svg.includes('overflow="hidden"><image x="-432" y="-135" width="1620" height="2025"'));
});
test("All 12 smoothies and juices have names in all 9 menu languages", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root,"menu/catalog.json"),"utf8"));
  const languages = JSON.parse(fs.readFileSync(path.join(root,"menu/languages.json"),"utf8"));
  const fruit = catalog.products.filter(p => p.categoryId === "bay-c6");
  assert.equal(fruit.length,12);
  assert.equal(Object.keys(languages).length,9);
  for (const p of fruit) for (const [code,dict] of Object.entries(languages)) {
    assert.ok(typeof dict[p.id] === "string" && dict[p.id].trim(), code + " " + p.id);
    if (code !== "en") assert.notEqual(dict[p.id], p.name, code + " " + p.id);
  }
  const menu = fs.readFileSync(path.join(root,"menu/menu.mjs"),"utf8");
  assert.match(menu, /product.categoryId !== "bay-c6"/);
});
