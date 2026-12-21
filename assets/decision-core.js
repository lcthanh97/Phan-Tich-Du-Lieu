const Decision=(()=>{
  const iso=day=>day.split('-').reverse().map(x=>x.padStart(2,'0')).join('-');
  const today=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  const monthId=s=>12*Number(s.slice(0,4))+Number(s.slice(5,7))-1;
  const month=(s,n)=>Math.floor((monthId(s)+n)/12)+'-'+String((monthId(s)+n)%12+1).padStart(2,'0');
  const label=s=>s.slice(5,7)+'/'+s.slice(0,4);
  function snapshot(db,d,kind,detail,asof=today()){
    const project=detail?.key==='j'&&kind==='apartment'?db.projects[d+'|'+detail.value]:null;
    for(const entry of [project,db.districts[d]]){
      if(!entry||!entry[kind])continue;
      const rows=[];
      for(const [i,key] of ['nt','mb'].entries()){
        const tuple=entry[kind][key];
        if(!tuple||tuple[0]<20)continue;
        const date=iso(entry.days[i]);
        const age=(Date.parse(asof)-Date.parse(date))/86400000;
        if(!(age>=0&&age<=60))continue;
        const [n,u,lo,hi,area]=tuple;
        rows.push({n,u,lo,hi,area,date,name:i?'muaban.net':'Nhà Tốt'});
      }
      if(rows.length)return {...rows[0],sources:rows,url:entry.url,project:entry===project};
    }
    return null;
  }
  function compare(price,area,sources){
    if(!(price>0&&area>0&&sources.length))return null;
    const unit=price/area/1e6;
    const signs=sources.map(x=>unit>x.hi?1:unit<x.lo?-1:0);
    return {unit,delta:unit/sources[0].u-1,sign:signs.every(s=>s===signs[0])?signs[0]:null};
  }
  // Only compare similar sizes. Do not select observations on asking price.
  function history(A,rows,f,detail,area,months){
    const matches=rows.filter(x=>x.m>=area*.85&&x.m<=area*1.15&&(!f.beds||x.b>=f.beds));
    for(const part of detail?[detail,null]:[null]){
      const filtered=part?matches.filter(x=>x[part.key]===part.value):matches;
      const groups=A.group(filtered,'t');
      const seq=months.map(t=>groups.get(t)||[]);
      const recent=seq.slice(-3).flat(),n=A.sum(recent);
      if(n<20)continue;
      return {n,part,u:A.q(recent,'u')};
    }
    return null;
  }
  // Test the broad median × area rule against later asking prices for similar homes.
  // The final month is excluded from training, including the definition of scope.
  function audit(A,rows,f,detail,area,months){
    const last=months.at(-1),trainMonths=months.slice(-4,-1);
    const inScope=x=>!detail||x[detail.key]===detail.value;
    const train=rows.filter(x=>inScope(x)&&trainMonths.includes(x.t));
    const test=rows.filter(x=>inScope(x)&&x.t===last&&x.m>=area*.85&&x.m<=area*1.15&&(!f.beds||x.b>=f.beds));
    const n=A.sum(test);
    if(n<20||A.sum(train)<20)return null;
    const median=A.q(train,'u');
    const key=f.kind==='apartment'?'j':'w';
    const similar=x=>x.m>=area*.85&&x.m<=area*1.15&&(!f.beds||x.b>=f.beds);
    const sized=train.filter(similar);
    const fallback=A.sum(sized)>=20?A.q(sized,'u'):median;
    const locations=new Map();
    for(const [place,group] of A.group(train,key)){
      if(A.sum(group)<20)continue;
      const matching=group.filter(similar);
      locations.set(place,A.q(A.sum(matching)>=20?matching:group,'u'));
    }
    const evaluate=estimate=>{
      const errors=test.map(x=>({n:x.n,error:Math.abs(estimate(x)/x.u-1)}));
      return {mdae:A.q(errors,'error'),hits:A.sum(errors.filter(x=>x.error<=.10000000001))};
    };
    const matched=evaluate(x=>locations.get(x[key])??fallback);
    const localN=A.sum(test.filter(x=>locations.has(x[key])));
    return {n,median,...evaluate(()=>median),matched,localN};
  }
  // Future value of funds net of the extra monthly cost of waiting, paid at month end.
  function breakEven(price,months,annual,monthly){
    const i=Math.expm1(Math.log1p(annual/100)/12);
    const growth=Math.expm1(months*Math.log1p(i));
    return price*(1+growth)-monthly*(i?growth/i:months);
  }
  function parseSeries(text){
    const fields=text.trim().split(/[\s;]+/);
    if(fields.length<12||fields.length>120||fields.some(x=>!/^\d+(?:[.,]\d+)?$/.test(x)))throw Error('Cần 12–120 đơn giá liên tiếp, cách nhau bằng khoảng trắng.');
    const vals=fields.map(x=>Number(x.replace(',','.')));
    if(vals.some(v=>!(v>0&&v<100000)))throw Error('Kiểm tra lại đơn giá theo triệu đồng/m².');
    return vals;
  }
  function csv(text,districts,asof=today()){
    const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    if(lines.length<2||lines.length>20001)throw Error('Tệp cần 1–20.000 dòng dữ liệu.');
    const sep=lines[0].includes(';')?';':',';
    const split=s=>s.split(sep).map(v=>v.trim().replace(/^"(.*)"$/,'$1').trim());
    if(split(lines[0]).join(',')!=='district,kind,month,median,count')throw Error('Cần năm cột district,kind,month,median,count.');
    const groups=new Map();
    lines.slice(1).forEach((line,i)=>{
      const [district,k,t,m,n,...extra]=split(line);
      const d=district.replace(/^Quận (?=\d+$)/i,'');
      const u=Number(m?.replace(',','.'));
      if(extra.length||!districts.includes(d)||!['land','house','apartment','villa'].includes(k)||
        !/^20\d\d-(0[1-9]|1[0-2])$/.test(t)||t>=asof.slice(0,7)||!(/^\d+([.,]\d+)?$/.test(m)&&u>0&&u<100000)||
        !/^\d+$/.test(n)||!Number.isSafeInteger(+n)||+n<20)throw Error('Dòng '+(i+2)+' không hợp lệ. Dùng tháng đã kết thúc và ít nhất 20 tin mỗi tháng.');
      const key=d+'|'+k;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push({t,u,n:+n});
    });
    const result=new Map();
    for(const [key,rows] of groups){
      rows.sort((a,b)=>a.t.localeCompare(b.t));
      const last=rows.at(-1).t;
      if(rows.length<12||rows.length>120||rows.some((r,i)=>month(rows[0].t,i)!==r.t)||monthId(asof)-monthId(last)>2){
        throw Error(key+' cần 12–120 tháng liên tiếp, không lặp và kết thúc trong hai tháng vừa qua.');
      }
      result.set(key,{last,y:rows.map(r=>r.u),n:rows.at(-1).n,origin:'CSV'});
    }
    return result;
  }
  return {month,label,monthId,today,snapshot,compare,history,audit,breakEven,parseSeries,csv};
})();
if(typeof module!=='undefined')module.exports=Decision;
