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

test("New Year reference shows the 12 pictured fixtures with protected proportions", () => {
  require(path.join(root, "sports-reference-art.js"));
  const state = R.referenceSports();
  const selection = R.selected(state);
  assert.equal(selection.all.length, 12);
  assert.deepEqual(
    [selection.featured.row.home, selection.featured.row.away, selection.featured.row.time],
    ["Man City", "Tottenham", "23:30"],
  );
  assert.equal(R.late(state, selection.featured.sec, selection.featured.row), true);
  assert.equal(state.locks.layout, true);
  const svg = R.svg(state, globalThis.BAY_ASSETS);
  for (const id of ["pl", "bbl", "efl", "test"]) assert.ok(svg.includes(id + " panel"));
  assert.match(svg, /<g data-part="Featured home badge-1"[^>]*><image[^>]*preserveAspectRatio="xMidYMid meet"/);
  assert.match(svg, /<g data-part="The BAY brand logo-1"[^>]*><image[^>]*preserveAspectRatio="xMidYMid meet"/);
  assert.equal((svg.match(/data-part="Featured away badge-1"/g) || []).length, 1);
});

test("Team names and short aliases resolve to available logos", () => {
  require(path.join(root, "team-catalog-data.js"));
  require(path.join(root, "team-catalog.js"));
  const catalog = globalThis.BAY_TEAM_CATALOG;
  for (const [id, count] of [["pl",20],["efl",24],["bbl",8],["test",12]]) {
    const teams = catalog.teams.filter(team => team.league === id);
    assert.equal(teams.length,count);
    for (const team of teams) assert.ok(team.src || globalThis.BAY_ASSETS[team.key]);
  }
  assert.equal(catalog.find("Man. Utd", { id:"pl" })?.key,"man_united");
  assert.equal(catalog.find("SPURS", { id:"pl" })?.key,"tottenham");
  assert.equal(catalog.find("Windies", { id:"test" })?.key,"west_indies");
  assert.equal(catalog.find("Manchester", { id:"pl" }),null);
});
