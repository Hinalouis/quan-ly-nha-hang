const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../marketing/poster-studio");
test("POS defaults have no orders and preserve existing browser data", () => {
  const source=fs.readFileSync(path.join(root,"pos/seed.js"),"utf8");
  const window={};
  require("node:vm").runInNewContext(source,{window,localStorage:{getItem:()=>"existing",setItem:()=>window.overwritten=true}});
  assert.ok(!window.overwritten);
  assert.equal(window.BAY_POS_SEED.orders.length,0);
  assert.equal(window.BAY_POS_SEED.products.length,120);
});
test("Image API rejects cross-origin requests and missing request keys", async () => {
  const api=(await import("../worker.mjs")).default;
  for(const [headers,status] of [[{origin:"https://other.test"},403],[{},400]]){
    const result=await api.fetch(new Request("https://bay.test/api/image",{method:"POST",headers}),{});
    assert.equal(result.status,status);
  }
});
