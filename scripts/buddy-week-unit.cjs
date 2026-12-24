const test = require('node:test');
const assert = require('node:assert/strict');
const {summarizeWeek} = require('../js/mindcheck-week.js');

const now = new Date(2026, 11, 24, 15);
const entry = (day, hour, mood) => ({ts: new Date(2026, 11, day, hour).toISOString(), mood_value: mood});
test('shows seven calendar days, including empty days; no scores', () => {
  const week = summarizeWeek([entry(18, 10, 3), entry(24, 10, 4)], now);
  assert.equal(week.length, 7);
  assert.equal(week[0].date.getDate(), 18);
  assert.equal(week[6].date.getDate(), 24);
  assert.deepEqual(week.map(x => x.label), ['Happy',null,null,null,null,null,'Very happy']);
  assert.deepEqual(Object.keys(week[0]).sort(), ['date','label']);
});
test('rejects malformed, future and out-of-window entries; newest per day wins', () => {
  const history = [entry(17,10,4), entry(24,16,4), entry(22,10,1), entry(22,11,2), entry(22,9,0),
    null, {ts:'invalid',mood_value:4}, {ts:entry(23,1,1).ts,mood_value:5},
    {ts:entry(23,1,1).ts,mood_value:'3'}];
  const before = JSON.stringify(history);
  assert.deepEqual(summarizeWeek(history,now).map(x=>x.label), [null,null,null,null,'Okay',null,null]);
  assert.equal(JSON.stringify(history),before);
});
test('uses calendar dates across month boundaries and handles empty records', () => {
  const date = new Date(2027,0,2,15);
  assert.deepEqual(summarizeWeek([],date).map(x=>x.date.getDate()), [27,28,29,30,31,1,2]);
  assert.equal(summarizeWeek(null,date).filter(x=>x.label).length,0);
});
