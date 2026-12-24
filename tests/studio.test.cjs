const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../marketing/poster-studio");
require(path.join(root, "renderer.js"));
require(path.join(root, "assets.js"));
const R = globalThis.BayRender;

test("A late fixture remains selectable across sports", () => {
  for (const type of ["football", "cricket"]) {
    const row = {...R.DEFAULT.sections[0].rows[0], time:"20:45", duration:135};
    assert.equal(R.late(R.DEFAULT, {type}, row), false);
    row.time = "20:46";
    assert.equal(R.late(R.DEFAULT, {type}, row), true);
    assert.equal(R.eligible(R.DEFAULT, {type}, row), true);
  }
});

test("Sports artwork preserves independent layers and venue", () => {
  const svg = R.svg(R.DEFAULT, globalThis.BAY_ASSETS);
  for (const layer of ["bg", "brand", "layout", "decor"])
    assert.ok(svg.includes('data-layer="' + layer + '"'));
  assert.ok(svg.includes(R.DEFAULT.address));
  assert.ok(svg.includes("MATCH OF THE WEEK"));
});

test("Editor scripts, styles and image sheets are bundled", () => {
  for (const name of ["index.html", "kit.html", "app.js", "kit-render.js"]) {
    const source = fs.readFileSync(path.join(root, name), "utf8");
    for (const [, file] of source.matchAll(/"(kit-assets\/[^"]+|images\/[^"]+|[\w.-]+\.(?:js|css))"/g))
      assert.ok(fs.statSync(path.join(root, file)).size > 0, file);
  }
});
