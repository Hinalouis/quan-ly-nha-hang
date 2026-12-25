const test = require("node:test");
const assert = require("node:assert/strict");
require("../marketing/poster-studio/renderer.js");
require("../marketing/poster-studio/assets.js");
require("../marketing/poster-studio/sports-reference-art.js");
const R = globalThis.BayRender;
const base = { x: 100, y: 200, w: 300, h: 100 };
const almost = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a+" != "+b);

test("Past move-only templates preserve their default scale", () => {
  assert.equal(R.partTransform({x:20,y:-15}), "translate(20 -15)");
  assert.deepEqual(R.partBox(base,{x:20,y:-15}),{x:120,y:185,w:300,h:100});
});
test("Independent dimensions retain the selected top-left corner", () => {
  const target = {x:50,y:80,w:600,h:65};
  const move = R.moveForBox(base,target);
  assert.equal(move.sx,2);
  assert.equal(move.sy,.65);
  for (const k of ["x","y","w","h"]) almost(R.partBox(base,move)[k],target[k]);
});
test("Left/top resizing preserves the opposite corner", () => {
  const initial = R.partBox(base,{});
  const result = R.resizePartBox(base,initial,"nw",-100,-50,false);
  assert.deepEqual(result,{x:0,y:150,w:400,h:150});
  almost(result.x+result.w,initial.x+initial.w);
  almost(result.y+result.h,initial.y+initial.h);
});
test("Edge resize can preserve the current width/height ratio", () => {
  const initial = R.partBox(base,{});
  const result = R.resizePartBox(base,initial,"e",150,0,true);
  almost(result.w/result.h,initial.w/initial.h);
  almost(result.y+result.h/2,initial.y+initial.h/2);
  almost(result.x,initial.x);
});
test("Resizing never flips or yields unusable non-finite transforms", () => {
  for (const handle of ["n","ne","e","se","s","sw","w","nw"])
    for (const keep of [true,false]) {
      const next = R.resizePartBox(base,R.partBox(base,{}),handle,-10000,-10000,keep);
      const p=R.moveForBox(base,next);
      assert.ok(p.sx>=.05 && p.sx<=12 && p.sy>=.05 && p.sy<=12);
      assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));
    }
  assert.equal(R.partTransform({x:"invalid",y:Infinity,sx:-1,sy:"bad"}),"translate(0 0) scale(0.05 1)");
});
test("Saved parts render title and logo independently in movie and sports exports", () => {
  for (const [mode,state,title,brand] of [
    ["movie",R.MOVIE,"Movie Night title-1","The BAY logo-1"],
    ["sports",R.referenceSports(),"Title-1","The BAY brand logo-1"]
  ]) {
    const s={...R.clone(state),moves:{
      [title]:{x:30,y:50,sx:1.5,sy:.7},
      [brand]:{x:-8,y:12,sx:.8,sy:1.2}
    },partStyles:{[title]:{font:"Georgia",color:"#abcdef"}}};
    const svg=R.svg(s,globalThis.BAY_ASSETS,mode);
    const group=(id)=>svg.match(new RegExp('data-part="'+id+'"[^>]*>[^]*?</g>'))?.[0] || "";
    assert.match(group(title), /transform="translate\(30 50\) scale\(1.5 0.7\)"/);
    assert.match(group(title), /font-family="Georgia, Times New Roman, serif"/);
    assert.match(group(title), /fill="#abcdef"/);
    assert.match(group(brand), /transform="translate\(-8 12\) scale\(0.8 1.2\)"/);
    assert.ok(!svg.includes('part-selection'));
    // JSON round-trip preserves independent settings.
    assert.deepEqual(JSON.parse(JSON.stringify(s)).moves,s.moves);
  }
});
