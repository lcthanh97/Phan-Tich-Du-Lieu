'use strict';
const assert=require('node:assert/strict');
const A=require('../assets/buyer-core'),O=require('../assets/outlook'),N=require('../assets/neighborhood');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const file=name=>fs.readFileSync(path.join(__dirname,'../assets',name+'.js'),'utf8');
const flood=vm.runInNewContext(file('flood')+'\nFLOOD');
const data=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(file('buyer-data').split("'")[1],'base64')));
const map=vm.runInNewContext(file('places-data')+'\nPLACES');
assert.equal(O.fit,undefined);
for(const [kind,[,unit,y]] of Object.entries(O.market)){
  assert(unit>0&&y.length===6&&y.every(v=>v>0));
  const panel={},root={querySelector:()=>panel,querySelectorAll:()=>[]};
  O.render(root,{A,rows:[],d:'7',f:{kind,area:50},months:data.months,esc:String,num:String,link:String});
  assert.equal(panel.innerHTML.match(/<circle /g).length,y.length);
  assert(panel.innerHTML.includes('11/2026'));
  assert(!/12\/2026|2027|stroke-dasharray/.test(panel.innerHTML));
}
for(const [kind,d,area,beds] of [['land','Củ Chi',70,0],['apartment','7',65,2]]){
  const rows=A.unpack(data,kind),f={area,beds,cap:1};
  const q=O.local(A,rows,f,d,{key:'s',value:'missing'},data.months);
  assert.equal(q.label,A.label(d));
  assert.equal(q.n.length,7);
  assert(q.n.every(n=>n>=20));
  assert.deepEqual(q.y,O.local(A,rows,{...f,cap:1e11},d,null,data.months).y);
  assert.equal(O.local(A,rows.filter(r=>r.t!==data.months[2]),f,d,null,data.months),null);
  console.log(q.label,'N',q.n.join(','),'unit',q.y.map(x=>x.toFixed(1)).join(','));
}
assert.equal(A.signals(flood.entries,'7',[]).length,0);
assert.equal(A.signals(flood.entries,'7',[{s:'Đường số 99999'}]).length,0);
assert.equal(A.signals(flood.entries,'7',[{s:'Huỳnh Tấn Phát'}],'Đường số 99999').length,0);
assert(A.signals(flood.entries,'7',[],'Đường Trần Xuân Soạn').length);
assert(!A.signals(flood.entries,'Củ Chi',[],'Đường Trần Xuân Soạn').length);
assert.equal(N.distance([10,106],[10,106]),0);
assert(Math.abs(N.distance([10,106],[10.01,106])-1111.95)<.1);
assert.equal(N.nearby(map,[20,105],500,A),null);
const fake={bounds:[9,105,12,108],points:[['s','Trường A',10,106],['s','Trường A',10.0001,106],['s','Trường B',10.01,106],['r','Đường B',10,106]]};
assert.equal(N.nearby(fake,[10,106],500,A).length,1);
assert.equal(N.nearby(fake,[10,106],2000,A).length,2);
const town=map.points.find(p=>p[1]==='Chợ Tân Mỹ'&&p[0]==='m'&&N.distance(p.slice(2,4),N.view['7'])<2500);
assert(town);
for(const r of [500,1000,2000,3000]){
  const found=N.nearby(map,town.slice(2,4),r,A);
  assert(found.every((x,i)=>x.meters<=r&&(!i||x.meters>=found[i-1].meters)));
  console.log(town[1],r,Object.fromEntries(['s','m','c','h'].map(k=>[k,found.filter(x=>x.p[0]===k).length])));
}
for(const n of N.news)assert(n[0].split('|').every(d=>N.view[d])&&n[5].startsWith('https://'));
if(map.bounds[0]<10){
  for(const c of Object.values(N.view))assert(N.nearby(map,c,3000,A));
  assert(N.nearby(map,N.view['Củ Chi'],3000,A).length>0);
}
console.log('OK',map.points.length,'OSM records',Object.keys(N.view).length,'localities');
