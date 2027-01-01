import { test } from "node:test";
import assert from "node:assert/strict";
import { decide, parseSnapshot, type Snapshot } from "./racer.js";
import { regimeOf } from "./regime.js";
import { sizeAndStops } from "./risk.js";

function fixture(direction = 1, spread = 0.15): Snapshot {
  let c = 100;
  return { asset: "BTC", interval: "4h", funding: 0,
    candles: Array.from({length: 60}, (_, i) => {
      const o = c;
      c += direction * (i % 3 === 2 ? -0.16 : 0.15);
      return {t: i * 14_400_000, o, c, h: Math.max(o,c)+spread, l: Math.min(o,c)-spread, v: 100};
    }) };
}
test("snapshot defaults to 4h", () => assert.equal(parseSnapshot("{}").interval, "4h"));
test("rejects 5m", async () => assert.equal((await decide({...fixture(), interval:"5m"})).action,"flat"));
test("rejects insufficient history", async () => assert.equal((await decide({...fixture(), candles:fixture().candles.slice(0,54)})).action,"flat"));
test("rejects nonfinite prices", async () => {const s=fixture(); s.candles[0].c=NaN; assert.equal((await decide(s)).action,"flat");});
test("volatile trend permits long", async () => {const s=fixture(1,2); assert.equal(regimeOf(s),"volatile"); const d=await decide(s); assert.equal(d.action,"long"); assert.ok(d.size>0);});
test("volatile trend permits short", async () => {const s=fixture(-1,2); assert.equal(regimeOf(s),"volatile"); const d=await decide(s); assert.equal(d.action,"short"); assert.ok(d.size>0);});
test("volatile market without direction stays flat", async () => {const s=fixture(0,2); assert.equal(regimeOf(s),"volatile"); assert.equal((await decide(s)).action,"flat");});
test("crowded long remains blocked", async () => assert.equal((await decide({...fixture(1,2),funding:0.001})).action,"flat"));
test("base size is 0.20 at reference strength and low volatility", () => assert.ok(Math.abs(sizeAndStops(fixture(),{bias:"long",strength:0.7,reason:"test"},"trending").size-0.20)<1e-9));
test("long and short sizing is bounded and stops face correct direction", () => {
  const s=fixture(); const p=s.candles.at(-1)!.c;
  for(const bias of ["long","short"] as const) {
    const r=sizeAndStops(s,{bias,strength:0.9,reason:"test"},"trending");
    assert.ok(r.size>0 && r.size<=1);
    assert.ok(bias==="long"?r.stop<p&&r.take>p:r.stop>p&&r.take<p);
  }
});
test("volatility reduces sizing and permits targets below 0.10", () => {
  const sig={bias:"long" as const,strength:0.7,reason:"test"};
  const lo=sizeAndStops(fixture(),sig,"trending");
  const hi=sizeAndStops(fixture(1,2),sig,"volatile");
  assert.ok(hi.size>0 && hi.size<0.10 && hi.size<lo.size);
});
test("ranging reduces size for an otherwise valid signal", () => {
  const s=fixture(); const sig={bias:"long" as const,strength:0.9,reason:"test"};
  const r=sizeAndStops(s,sig,"ranging");
  assert.ok(r.size>0 && r.size<sizeAndStops(s,sig,"trending").size);
});
test("unknown or flat remains zero", () => {
  assert.equal(sizeAndStops(fixture(),{bias:"long",strength:0.9,reason:"test"},"unknown").size,0);
  assert.equal(sizeAndStops(fixture(),{bias:"flat",strength:0.9,reason:"test"},"trending").size,0);
});
