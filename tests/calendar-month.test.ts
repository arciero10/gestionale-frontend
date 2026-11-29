import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monthCells,shiftMonth} from '../src/app/features/mobile/calendar-month';
test('Italian month starts Monday, leap year and trailing cells are stable',()=>{
 const leap=monthCells('2028-02',['2028-02-29','2028-02-29']);assert.equal(leap.filter(Boolean).length,29);assert.equal(leap[0],null);assert.equal(leap.find(x=>x?.date==='2028-02-29')?.count,2);assert.equal(leap.length%7,0);
 assert.equal(monthCells('2026-11',[]).length,42);assert.equal(monthCells('2026-02',[]).filter(Boolean).length,28);
});
test('month navigation crosses year and does not depend on device timezone',()=>{
 assert.equal(shiftMonth('2026-12',1),'2027-01');assert.equal(shiftMonth('2026-01',-1),'2025-12');
 const baseline=monthCells('2026-03',['2026-03-29']);for(const tz of ['Europe/Rome','America/Los_Angeles','Pacific/Auckland']){process.env.TZ=tz;assert.deepEqual(monthCells('2026-03',['2026-03-29']),baseline);}
 assert.throws(()=>monthCells('2026-13',[]));
});
