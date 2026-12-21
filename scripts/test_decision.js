'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../assets/buyer-core'),D=require('../assets/decision-core'),db=require('../assets/asking-snapshot');
const now='2026-12-16',snap=(d,k,p)=>D.snapshot(db,d,k,p,now);
const src=fs.readFileSync(path.join(__dirname,'../assets/buyer-data.js'),'utf8');
const data=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(src.split("'")[1],'base64')));
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,[x,y]);
assert.equal(Object.keys(db.districts).length,36);
assert.equal(Object.keys(db.projects).length,7);
for(const row of [...Object.values(db.districts),...Object.values(db.projects)]){
  assert(row.url.startsWith('https://nmquan.vn/'));
  for(const kind of ['land','house','apartment'])for(const [n,u,lo,hi,area] of Object.values(row[kind]||{})){
    assert(n>=10&&lo>0&&lo<=u&&u<=hi&&area>0);
  }
}
const c=snap('Củ Chi','land');
assert.equal(c.u*100,500);
assert.equal(D.compare(1e9,100,c.sources).sign,null);
assert.equal(D.compare(1.2e9,100,c.sources).sign,1);
assert.equal(D.compare(5e8,100,c.sources).sign,0);
assert.equal(D.compare(2e8,100,c.sources).sign,-1);
assert.equal(D.snapshot(db,'Củ Chi','land',null,'2027-03-01'),null);
assert.equal(snap('Củ Chi','villa'),null);
assert.equal(snap('6','land'),null);
assert.equal(snap('7','apartment',{key:'j',value:'The Era Town'}).u,32.4);
assert.equal(snap('7','apartment',{key:'s',value:'The Era Town'}).u,59);
assert.equal(D.breakEven(1e9,3,0,5e6),985e6);
assert.equal(D.breakEven(1e9,6,0,5e6),970e6);
close(D.breakEven(1e9,12,5,0),1.05e9);
let iterative=1e9;for(let i=0;i<6;i++)iterative=iterative*1.05**(1/12)-5e6;
close(D.breakEven(1e9,6,5,5e6),iterative);
const testSeries=Array.from({length:48},(_,i)=>50*1.006**i);
assert.equal(D.validate,undefined);
const header='district,kind,month,median,count\n';
const csv=header+testSeries.map((u,i)=>'Quận 7,apartment,'+D.month('2021-12',i)+','+u+',20').join('\n');
const accept=s=>D.csv(s,['7'],'2025-12-16');
assert.equal(accept(csv).get('7|apartment').y.length,48);
assert.throws(()=>accept(csv.replace('2022-04','2022-05')));
assert.throws(()=>accept(csv.replace(',20\n',',19\n')));
assert.throws(()=>accept(csv.replace('Quận 7','Quận 1')));
assert.throws(()=>D.csv(csv,['7'],now));
assert.throws(()=>D.parseSeries('1 2 3'));
assert.equal(D.parseSeries(Array(24).fill('10,2').join(' '))[0],10.2);
for(const [d,kind,area,beds] of [['Củ Chi','land',100,0],['7','apartment',65,2],['Thủ Đức','apartment',70,2]]){
 const rows=A.unpack(data,kind).filter(x=>x.d===d),f={beds,kind};
 const h=D.history(A,rows,f,null,area,data.months);
 const a=D.audit(A,rows,f,null,area,data.months);
 assert(h.n>=20&&a.n>=20);
 const train=rows.filter(x=>['2025-09','2025-10','2025-11'].includes(x.t));
 assert.equal(a.median,A.q(train,'u'));
 assert.equal(D.audit(A,rows.map(x=>x.t==='2025-12'?{...x,u:300}:x),f,null,area,data.months).median,a.median);
 assert(a.matched.hits<=a.n&&a.localN<=a.n);
 console.log(d,kind,area,'median relative error',a.mdae,'within 10%',a.hits,'/',a.n,'matched',a.matched);
}
console.log('OK decision tests');
