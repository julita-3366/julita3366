import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide, parseSnapshot, type Snapshot } from './racer.js';
import { regimeOf } from './regime.js';
import { sizeAndStops } from './risk.js';

function fixture(direction = 1, spread = 0.15): Snapshot {
  let c = 100;
  return { asset: 'BTC', interval: '4h', funding: 0,
    candles: Array.from({length: 120}, (_, i) => {
      const o = c;
      c += direction * (i % 3 === 2 ? -0.16 : 0.15);
      return {t: i * 14_400_000, o, c, h: Math.max(o,c)+spread, l: Math.min(o,c)-spread, v: 100};
    }) };
}
test('snapshot defaults to 4h', () => assert.equal(parseSnapshot('{}').interval, '4h'));
test('rejects 5m', async () => assert.equal((await decide({...fixture(), interval:'5m'})).action,'flat'));
test('rejects insufficient history', async () => assert.equal((await decide({...fixture(), candles:fixture().candles.slice(0,54)})).action,'flat'));
test('rejects nonfinite prices', async () => {const s=fixture(); s.candles[0].c=NaN; assert.equal((await decide(s)).action,'flat');});
test('volatile market is blocked', async () => {const s=fixture(1,2); assert.equal(regimeOf(s),'volatile'); assert.equal((await decide(s)).action,'flat');});
test('long and short sizing is bounded and stops face correct direction', () => {
  const s=fixture(); const p=s.candles.at(-1)!.c;
  for(const bias of ['long','short'] as const) {
    const r=sizeAndStops(s,{bias,strength:0.9,reason:'test'},'trending');
    assert.ok(r.size>0 && r.size<=0.12);
    assert.ok(bias==='long'?r.stop<p&&r.take>p:r.stop>p&&r.take<p);
  }
});
test('volatility scaling permits targets below 0.10', () => {
  const r=sizeAndStops(fixture(1,0.32),{bias:'long',strength:0.5,reason:'test'},'trending');
  assert.ok(r.size>0 && r.size<0.10);
});
test('nontrending regime blocks sizing', () => assert.equal(sizeAndStops(fixture(),{bias:'long',strength:0.9,reason:'test'},'ranging').size,0));
