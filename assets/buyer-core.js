const Buyer = (() => {
  const norm = v => String(v??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').trim().replace(/\s+/g,' ');
  const roadKey = v => norm(v).replace(/^duong /,'').replace(/^(quoc lo|ql)\s*/,'ql').replace(/[^a-z0-9]/g,'');
  const label = d => /^\d+$/.test(d)?'Quận '+d:d;
  const sum = a => a.reduce((s,r)=>s+r.n,0);
  function group(a,key) {
    const m=new Map();
    for(const r of a){
      const name=r[key];
      if(!name)continue;
      if(!m.has(name))m.set(name,[]);
      m.get(name).push(r);
    }
    return m;
  }
  // Weighted quantile with linear interpolation over the expanded observations.
  function q(a,key,p=.5) {
    if(!a.length)return null;
    const i=p*(sum(a)-1);
    let pos=0,lo;
    for(const r of [...a].sort((x,y)=>x[key]-y[key])){
      pos+=r.n;
      if(pos>Math.floor(i)&&lo===undefined)lo=r[key];
      if(pos>Math.ceil(i))return lo+(r[key]-lo)*(i%1);
    }
  }
  function stats(a) {
    const n=sum(a);
    return {n,price:q(a,'p'),area:q(a,'m'),lo:q(a,'m',.25),hi:q(a,'m',.75),unit:q(a,'u')};
  }
  function unpack(data,kind){
    const names=data.names;
    return data.groups[kind].map(([d,w,s,j,b,m,p,t,n])=>({d:names[d],w:names[w],s:names[s],j:names[j],b,m,p,t,n,u:p/m/1e6}));
  }
  function fits(r,f){
    return r.p<=f.cap && r.m>=f.area && (!f.beds||r.b>=f.beds);
  }
  function where(r,f){
    return (!f.d||r.d===f.d)&&(!f.place||r[f.place.key]===f.place.value);
  }
  function rank(a,key,order='n'){
    const rows=[];
    for(const [name,items] of group(a,key)){
      if(sum(items)<5)continue;
      rows.push({key,name,items,...stats(items)});
    }
    return rows.sort((a,b)=>(order==='price'?a.price-b.price:b[order]-a[order])||b.n-a.n||a.name.localeCompare(b.name,'vi'));
  }
  function search(rows,f){
    const inArea=[],matches=[],outside=[],smaller=[],costlier=[],fewer=[];
    for(const r of rows){
      if(!where(r,f)){if(fits(r,f))outside.push(r);continue}
      inArea.push(r);
      if(fits(r,f))matches.push(r);
      else if(f.beds&&r.b<f.beds){
        if(f.beds>1&&r.b===f.beds-1&&r.p<=f.cap&&r.m>=f.area)fewer.push(r);
      }else if(r.p<=f.cap)smaller.push(r);
      else if(r.m>=f.area)costlier.push(r);
    }
    const key=!f.d?'d':f.place?'d':f.kind==='apartment'?'j':'w';
    const ranked=rank(matches,key,f.order);
    const choices=[];
    // Change exactly one condition at a time, retaining the other constraints.
    if(f.d){
      const alternate=rank(outside.filter(r=>r.d!==f.d),'d',f.order)[0];
      if(alternate)choices.push({action:'district',value:alternate.name,stats:alternate});
      if(f.place){
        const local=outside.filter(r=>r.d===f.d);
        if(sum(local)>=5)choices.push({action:'place',value:'',stats:stats(local)});
      }
    }
    // Find the closest observed threshold which opens at least 5 additional
    // listings. Target up to 20 extra observations for a larger sample.
    const step=a=>Math.min(20,Math.max(5,Math.ceil(sum(a)*.1)));
    if(sum(smaller)>=5){
      const size=Math.floor(q(smaller,'m',(sum(smaller)-step(smaller))/(sum(smaller)-1)));
      const a=smaller.filter(r=>r.m>=size);
      if(sum(a)>=5)choices.push({action:'area',value:size,stats:stats(a)});
    }
    if(sum(costlier)>=5){
      const price=Math.ceil(q(costlier,'p',(step(costlier)-1)/(sum(costlier)-1))/(1-f.reserve/100)/1e7)/100;
      const a=costlier.filter(r=>r.p<=Math.round(price*1e9*(1-f.reserve/100)));
      if(sum(a)>=5&&price<=100000)choices.push({action:'budget',value:price,stats:stats(a)});
    }
    if(sum(fewer)>=5)choices.push({action:'beds',value:f.beds-1,stats:stats(fewer)});
    return {matches,summary:stats(matches),key,ranked,choices,total:sum(inArea),
      unknown:sum(inArea.filter(r=>!r.b&&r.p<=f.cap&&r.m>=f.area))};
  }
  function trend(rows,f,d,center,months,windowSize){
    const first=months.slice(0,windowSize),last=months.slice(-windowSize);
    const low=center*.8,high=center*1.2;
    const comparable=rows.filter(r=>r.d===d&&(!f.beds||r.b>=f.beds)&&r.m>=low&&r.m<=high);
    const a=comparable.filter(r=>first.includes(r.t)),b=comparable.filter(r=>last.includes(r.t));
    const n=sum(a),m=sum(b);
    const before=n>=20?q(a,'u'):null,after=m>=20?q(b,'u'):null;
    return {n,m,low,high,first,last,before,after,delta:before&&after?100*(after/before-1):null};
  }
  function flood(entries,d,street=''){
    return entries.filter(([loc,,roads])=>loc===d&&(!street||roads.split('|').some(s=>roadKey(s)===roadKey(street))));
  }
  function signals(entries,d,items,street=''){
    const names=street?[street]:[...group(items,'s').keys()];
    const roads=new Map(names.map(s=>[roadKey(s),s]).filter(([key])=>key));
    return flood(entries,d).map(e=>({
      e,direct:!!street,matched:e[2].split('|').map(s=>roads.get(roadKey(s))).filter(Boolean)
    })).filter(x=>x.matched.length);
  }
  return {signals,norm,roadKey,label,sum,group,q,stats,unpack,fits,where,rank,search,trend,flood};
})();
if(typeof module!=='undefined')module.exports=Buyer;
