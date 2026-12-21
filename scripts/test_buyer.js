'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../assets',name),'utf8');
const core=require('../assets/buyer-core');
const flood=require('node:vm').runInNewContext(read('flood.js')+'\nFLOOD');
const data=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(read('buyer-data.js').split("'")[1],'base64')));
const land=core.unpack(data,'land'),flat=core.unpack(data,'apartment');
const base={kind:'land',area:70,cap:3e9,budget:3,reserve:0,beds:0,order:'n',d:''};
const check=(a,f)=>{
 const r=core.search(a,f);
 assert(r.matches.every(x=>x.m>=f.area&&x.p<=f.cap&&x.b>=f.beds&&(!f.d||x.d===f.d)&&(!f.place||x[f.place.key]===f.place.value)));
 console.log(f.kind,f.d,f.beds,f.area,r.summary.n,r.summary.area,r.ranked.slice(0,3).map(x=>[x.name,x.n,x.price]),r.choices.map(x=>[x.action,x.value,x.stats.n]));
 assert.ok(r.ranked.every(x=>x.n>=5));
 for(const {action,value,stats} of r.choices){
  let g={...f};
  if(action==='district'){g.d=value;g.place=null}
  else if(action==='place')g.place=null;
  else if(action==='budget'){g.cap=Math.round(value*1e9*(1-f.reserve/100));assert(g.cap>f.cap)}
  else g[action]=value;
  assert.equal(core.sum(a.filter(x=>core.fits(x,g)&&core.where(x,g)&&!(core.fits(x,f)&&core.where(x,f)))),stats.n);
 }
 return r;
};
assert.equal(core.q([{n:2,x:2},{n:2,x:6}],'x'),4);
const all=check(land,base);
assert(all.summary.n>0);
const cu=check(land,{...base,d:'Củ Chi',area:0});
assert(cu.summary.area>0);
const apt=check(flat,{...base,kind:'apartment',area:65,beds:2,cap:4e9,budget:4});
assert(apt.summary.n>0);
check(flat,{...base,kind:'apartment',area:65,beds:2,d:'7',cap:2.7e9,reserve:10});
const none=check(flat,{...base,kind:'apartment',area:100,beds:3,d:'1',cap:1e8,budget:.1});
assert.equal(none.summary.n,0);
assert(none.choices.length);
check(flat,{...base,kind:'apartment',area:45,beds:2,d:'7',cap:6e9,budget:6,place:{key:'s',value:'Nguyễn Lương Bằng'}});
assert(core.flood(flood.entries,'7','Đường Huỳnh Tấn Phát').length>=2);
assert.equal(core.flood(flood.entries,'Dĩ An','Huỳnh Tấn Phát').length,0);
assert.equal(core.flood(flood.entries,'1','Trần Hưng Đạo').length,0);
assert.equal(core.flood(flood.entries,'1','').length,0);
for(const e of flood.entries)assert(e.slice(4).every(i=>flood.sources[i][2].startsWith('https://')));
assert.equal(core.trend([],base,'1',100,data.months,2).delta,null);
const t=core.trend(land,base,'Củ Chi',cu.summary.area,data.months,2);
assert(t.n>20&&t.m>20&&Number.isFinite(t.delta));console.log(t);
console.log('OK',flood.entries.length, 'flood records');
