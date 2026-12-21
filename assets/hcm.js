(() => {
  'use strict';
  const $ = id => document.getElementById('hc-'+id);
  if(typeof HCM_DATA==='undefined'||typeof BUDGET_DATA==='undefined'){
    $('intro').textContent='Thiếu dữ liệu. Hãy giải nén toàn bộ thư mục dự án trước khi mở index.html.';
    return;
  }
  const D=HCM_DATA, B=BUDGET_DATA;
  const regions={central:'Trung tâm',east:'Đông · Thủ Đức',west:'Tây',north:'Bắc',south:'Nam','binh-duong':'Bình Dương','ba-ria-vung-tau':'BR–VT đất liền','con-dao':'Côn Đảo'};
  const kinds={apartment:'Căn hộ',house:'Nhà riêng',villa:'Biệt thự / Liền kề',land:'Đất',shop:'Shophouse'};
  const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const fmt=(x,n=2)=>x==null?'—':x.toLocaleString('vi-VN',{maximumFractionDigits:n});
  const pct=x=>x==null?'—':fmt(x)+'%';
  const norm=x=>x.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
  const options=(id,obj,first)=>$(id).replaceChildren(...(first?[new Option(first,'')]:[]),...Object.entries(obj).map(([k,v])=>new Option(v,k)));
  const get=id=>$(id).value||null;
  const select=()=>({region:get('region'),district:get('district'),kind:get('kind'),month:get('month')});
  const mname=m=>m.slice(5)+'/'+m.slice(0,4);
  const monthOpts=Object.fromEntries(D.months.map(m=>[m,mname(m)]));
  const localities=r=>Object.fromEntries(Object.entries(B.regions[r]?.localities||{}).filter(([k])=>k!=='sai-gon'));
  const districtName=(r,d)=>B.regions[r]?.localities[d]||d;
  const table=(heads,rows)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const lookup=new Map(D.trends.map(r=>[JSON.stringify([r.region,r.district,r.kind,r.month]),r]));
  const find=({region,district,kind,month})=>lookup.get(JSON.stringify([region,district,kind,month]));
  const empty='<p class="hc-warn">Chưa đủ 20 tin trong nhóm này. Hãy mở rộng phạm vi hoặc đổi loại hình.</p>';
  options('region',regions,'Toàn TP.HCM mở rộng');
  options('kind',kinds,'Tất cả loại hình');
  options('month',monthOpts,'Cả kỳ');
  options('test',Object.fromEntries(D.checks.map(c=>[c.month,mname(c.month)])));
  $('test').value=D.checks.at(-1).month;
  for(const id of ['beds','floors'])options(id,{1:'1',2:'2',3:'3',4:'4',5:'5 trở lên'},'Không chọn');
  function districts(){
    options('district',localities(get('region')),'Tất cả địa bàn');
    $('district').disabled=!get('region');
  }
  function jump(r,d,m){
    $('region').value=r||'';districts();$('district').value=d||'';$('month').value=m||'';
    refresh();$('controls').scrollIntoView({block:'center'});
  }
  function drawChart(f){
    const a=D.months.map(month=>find({...f,month}));
    const valid=a.filter(Boolean);
    $('change').textContent='';
    if(!valid.length){$('chart').innerHTML=empty;return}
    const max=Math.max(...valid.map(x=>x.unit)),min=Math.min(...valid.map(x=>x.unit));
    const x=i=>42+444*i/Math.max(1,a.length-1),y=v=>165-115*(v-min)/(max-min||1);
    let svg='<svg role="group" aria-label="Đơn giá theo tháng" viewBox="0 0 530 215">';
    for(let j=0;j<4;j++)svg+='<path d="M25 '+(50+j*38)+'h480" stroke="#dfe8ec" stroke-dasharray="4 4"/>';
    a.forEach((v,i)=>{
      if(v&&a[i-1])svg+='<line x1="'+x(i-1)+'" y1="'+y(a[i-1].unit)+'" x2="'+x(i)+'" y2="'+y(v.unit)+'" stroke="#128076" stroke-width="3"/>';
    });
    a.forEach((v,i)=>{
      const m=D.months[i],cy=v?y(v.unit):170;
      svg+='<text x="'+x(i)+'" y="204" text-anchor="middle" font-size="13" fill="#526777">T'+m.slice(5)+'</text>';
      if(v)svg+='<g data-m="'+m+'" role="button" tabindex="0" aria-label="'+mname(m)+' · '+fmt(v.unit)+' triệu mỗi mét vuông"><title>'+fmt(v.n)+' tin</title><circle cx="'+x(i)+'" cy="'+cy+'" r="6" fill="'+(f.month===m?'#c45327':'#08776c')+'" stroke="white" stroke-width="2"/><text x="'+x(i)+'" y="'+(cy-14)+'" text-anchor="middle" font-size="13" font-weight="600" fill="#16384d">'+fmt(v.unit,1)+'</text></g>';
    });
    $('chart').innerHTML=svg+'</svg>';
    $('chart').querySelectorAll('g').forEach(g=>{
      g.onclick=()=>jump(f.region,f.district,g.dataset.m);
      g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();g.onclick()}};
    });
    const first=valid[0],last=valid.at(-1),delta=100*(last.unit/first.unit-1);
    $('change').textContent=valid.length>1?'Từ '+mname(first.month)+' đến '+mname(last.month)+', đơn giá trung vị '+(delta===0?'không đổi':(delta>0?'tăng ':'giảm ')+pct(Math.abs(delta)))+'. Cơ cấu tin có thể thay đổi giữa các tháng.':'Chỉ một tháng đủ mẫu.';
  }
  function compare(f){
    const sub=!!f.region;
    $('rank-title').textContent=sub?'Địa bàn trong cụm '+regions[f.region]:'So sánh 8 cụm';
    const items=Object.entries(sub?localities(f.region):regions).map(([k,name])=>({k,name,v:find({...f,region:sub?f.region:k,district:sub?k:null})})).sort((a,b)=>(b.v?.unit||0)-(a.v?.unit||0));
    const max=items[0]?.v?.unit||1;
    $('rank').innerHTML=items.map(({k,name,v})=>'<button class="'+(k===f.district?'chosen':'')+'" title="'+(v?fmt(v.n)+' tin':'Chưa đủ 20 tin')+'"><span>'+esc(name)+'</span><i><em style="width:'+100*(v?.unit||0)/max+'%"></em></i><b>'+fmt(v?.unit,1)+'</b></button>').join('');
    $('rank').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>jump(sub?f.region:items[i].k,sub?items[i].k:null,f.month));
    const cells=Object.keys(regions).map(r=>D.months.map(m=>find({region:r,district:null,kind:f.kind,month:m})));
    const top=Math.max(1,...cells.flat().map(v=>v?.unit||0));
    $('heat').innerHTML=table(['Cụm',...D.months.map(m=>mname(m))],cells.map((row,i)=>[Object.values(regions)[i],...row.map((v,j)=>{
      if(!v)return '—';
      const ratio=v.unit/top;
      const selected=f.region===v.region&&f.month===v.month;
      return '<button class="'+(selected?'chosen':'')+'" data-r="'+v.region+'" data-m="'+v.month+'" title="'+fmt(v.n)+' tin" style="background:hsl(173 51% '+(96-ratio*69)+'%);color:'+(ratio>.67?'white':'#102f37')+'">'+fmt(v.unit,1)+'</button>'
    })]))+'<p>Đơn vị triệu đồng/m². Dấu — chỉ nhóm dưới 20 tin hoặc không có dữ liệu.</p>';
    $('heat').querySelectorAll('button').forEach(b=>b.onclick=()=>jump(b.dataset.r,null,b.dataset.m));
  }
  function detail(){
    const f=select(),dim=get('dim'),q=norm(($('query').value||'').trim());
    const local=['project','ward','street'].includes(dim);
    const rows=D.details.filter(v=>v.dim===dim&&v.kind===f.kind&&(local?(!f.region||f.region===v.region)&&(!f.district||f.district===v.district):v.region===f.region&&v.district===f.district)&&norm(v.item+' '+(districtName(v.region,v.district)||'')).includes(q));
    $('detail-note').textContent='Cả kỳ · '+(kinds[f.kind]||'Tất cả loại hình')+' · '+(districtName(f.region,f.district)||regions[f.region]||'TP.HCM mở rộng')+'. '+(local?'Xếp theo số tin trong từng địa bàn cũ.':dim==='road'?'Chỉ xét độ rộng đường từ 0,5 đến 100 m.':'Phân nhóm theo từ khóa trong mô tả. Việc nhắc đến một đặc điểm không xác nhận khoảng cách, tình trạng pháp lý hay tác động lên giá.');
    $('detail').innerHTML=rows.length?table(['Nhóm','Địa bàn','Số tin','Trung vị (tr/m²)','50% giữa (tr/m²)','Giá (tỷ)','Tỷ lệ ≤ 3 tỷ'],rows.slice(0,80).map(v=>[esc(v.item),esc(districtName(v.region,v.district)||regions[v.region]||'TP.HCM'),fmt(v.n),fmt(v.unit),fmt(v.lo)+' – '+fmt(v.hi),fmt(v.price),pct(v.cheap)])):'<p>Không có nhóm khớp với ít nhất 20 tin.</p>';
    $('more').textContent=rows.length>80?'Đang hiện 80 trong '+fmt(rows.length)+' nhóm. Nhập tên để thu hẹp kết quả.':'';
  }
  const models=D.levels.map(({keys,rows})=>({keys,index:new Map(rows.map(r=>[JSON.stringify(r.slice(0,keys.length)),r.slice(-4)]))}));
  function places(f){
    $('floors').disabled=['apartment','land'].includes(f.kind);
    $('beds').disabled=f.kind==='land';
    const items=new Map();
    for(const {keys,rows} of D.levels){
      const s=keys.find(k=>['project','ward','street'].includes(k));if(!s)continue;
      for(const r of rows)if(r[0]===f.kind&&r[1]===f.region&&r[2]===f.district){
        const val=r[keys.indexOf(s)];items.set(JSON.stringify([s,val]),({project:'Dự án',ward:'Phường/xã',street:'Đường'})[s]+' · '+val);
      }
    }
    options('place',Object.fromEntries([...items].sort((a,b)=>a[1].localeCompare(b[1],'vi'))),'Không chọn');
    $('place').disabled=!items.size;
    $('pred').textContent=f.kind&&f.district?'':'Chọn cụm, địa bàn và loại hình ở đầu trang hoặc dùng ví dụ Thủ Đức.';
  }
  function predict(e){
    e.preventDefault();
    const f=select(),area=+$('area').value;
    if(!f.district||!f.kind){$('pred').textContent='Cần chọn cụm, địa bàn và loại hình ở đầu trang.';return}
    f.band=B.areaEdges.findIndex((n,i)=>i>0&&(area<n||(i===B.areaEdges.length-1&&area===n)))-1;
    for(const id of ['beds','floors'])f[id]=$(id).disabled?null:Number(get(id))||null;
    const place=get('place')?JSON.parse(get('place')):null;
    if(place)f[place[0]]=place[1];
    for(const {keys,index} of models){
      if(f.district==='Cần Giờ'&&!keys.includes('district'))continue;
      const stats=index.get(JSON.stringify(keys.map(k=>f[k])));
      if(!stats)continue;
      const [n,lo,mid,hi]=stats;
      const loc=keys.includes('district')?districtName(f.region,f.district):regions[f.region];
      const used=keys.filter(k=>!['district','region','kind'].includes(k)).map(k=>({band:'dải diện tích',beds:'phòng ngủ',floors:'số tầng',project:f.project,street:f.street,ward:f.ward})[k]);
      const ignored=[place?.[0],f.beds?'beds':null,f.floors?'floors':null,'district','band'].filter(k=>k&&!keys.includes(k)).map(k=>({district:'quận/huyện',band:'dải diện tích',beds:'phòng ngủ',floors:'số tầng',project:'dự án',ward:'phường/xã',street:'đường'})[k]);
      $('pred').innerHTML='<strong>'+fmt(mid*area/1000)+' tỷ đồng</strong> Khoảng giữa 50% đơn giá quy đổi cho '+fmt(area)+' m² là '+fmt(lo*area/1000)+' – '+fmt(hi*area/1000)+' tỷ đồng. Đây là giá rao tham khảo năm 2025.<br>'+fmt(n)+' tin · '+esc([kinds[f.kind],loc,...used].join(' · '))+(ignored.length?'<p class="hc-warn">Nhóm được dùng không xét '+ignored.join(', ')+'.</p>':'');
      return;
    }
    $('pred').textContent='Chưa đủ 20 tin tương đồng. Không thể đưa ra ước tính đáng tin cậy.';
  }
  function audit(){
    const c=D.checks.find(v=>v.month===get('test')),axis=get('audit-by'),v=c.rows[0];
    const rows=c.rows.filter(r=>r[axis]&&(axis!=='region'||!r.kind)&&(axis!=='kind'||!r.region));
    $('audit').innerHTML='<p class="hc-note"><strong>'+fmt(v.n)+' / '+fmt(v.total)+' tin có dự đoán</strong> · Sai số phần trăm tuyệt đối trung vị (MdAPE) <strong>'+pct(v.md)+'</strong> so với '+pct(v.base)+' khi chỉ dùng loại hình và dải diện tích. '+pct(v.within30)+' dự đoán có sai số không quá 30%.</p><p>Huấn luyện trên '+fmt(c.train)+' tin trước tháng '+mname(c.month)+'. Đã loại '+fmt(c.overlap)+' tin kiểm thử trùng cả tiêu đề và mô tả với tập huấn luyện. Hai phương pháp được so trên cùng các tin có dự đoán.</p><div class="hc-scroll">'+table(['Nhóm','Dự đoán / kiểm thử','Độ phủ','MdAPE địa bàn','MdAPE cơ sở','MAE (tỷ)','Sai số ≤ 30%'],rows.map(r=>[esc(regions[r.region]||kinds[r.kind]||r.segment),fmt(r.n)+' / '+fmt(r.total),pct(100*r.n/r.total),pct(r.md),pct(r.base),fmt(r.mae),pct(r.within30)]))+'</div><p class="'+(D.ready?'hc-note':'hc-warn')+'">'+(D.ready?'Đạt ngưỡng đề xuất để xem xét địa bàn tiếp theo.':'Tiếp tục ưu tiên TP.HCM. ')+D.checks.map(t=>mname(t.month)+' có '+t.passing.length+'/8 cụm đạt ngưỡng').join(' · ')+'.</p><p>Ngưỡng đề xuất cho cả hai tháng kiểm thử gồm ít nhất '+D.minTest+' dự đoán, độ phủ từ '+D.coverage+'%, MdAPE không cao hơn mức cơ sở và không vượt '+D.maxError+'% toàn thành phố hoặc '+D.maxGroup+'% từng cụm. MAE là sai số tuyệt đối trung bình.</p>';
  }
  function refresh(){
    const f=select(),v=find(f),where=districtName(f.region,f.district)||regions[f.region]||'TP.HCM mở rộng';
    $('intro').textContent=where+' · '+(kinds[f.kind]||'5 loại hình')+' · '+(f.month?mname(f.month):'Cả kỳ')+' · Giá trên tin đăng';
    $('stats').innerHTML=v?[['Tin rao bán',fmt(v.n),'Sau sàng lọc'],['Đơn giá trung vị',fmt(v.unit)+' tr/m²','50% giữa từ '+fmt(v.lo)+' đến '+fmt(v.hi)+' tr/m²'],['Giá rao trung vị',fmt(v.price)+' tỷ','Đồng mỗi bất động sản'],['Tỷ lệ tin ≤ 3 tỷ',pct(v.cheap),'Trong nhóm đã chọn']].map(([t,n,s])=>'<div><span>'+t+'</span><strong>'+n+'</strong><span>'+s+'</span></div>').join(''):'<div style="grid-column:1/-1">'+empty+'</div>';
    drawChart(f);compare(f);detail();places(f);
  }
  $('method').innerHTML='<p>Nguồn <a href="https://huggingface.co/datasets/Phuscca/vietnam-real-estates">Tinix Vietnam Real Estate Listings 2025 · TiniX AI</a> · <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>. Dữ liệu đã được làm sạch, phân vùng và tổng hợp cho nghiên cứu.</p><p>Trong '+fmt(D.stats.clean)+' tin sạch tại ba địa bàn cũ, '+fmt(D.stats.missing)+' tin không ghép được cụm. Thống kê giá dùng '+fmt(D.stats.kept)+' tin rao bán qua sàng lọc, diện tích 10–2.000 m² và giá từ 100 triệu đồng. Công cụ ngân sách dùng '+fmt(D.budgetCount)+' tin thuộc ba loại nhà. Thống kê toàn quốc giữ địa giới gốc.</p><p>Mô hình ước tính dùng trung vị đơn giá của nhóm cùng loại, ưu tiên dự án, đường, phường, quận rồi cụm. Mô hình và kiểm định không dùng cờ ngoại lệ tính trên cả kỳ. Khoảng 50% giữa là phân vị 25–75 của đơn giá, không phải khoảng tin cậy. Nguồn không có tọa độ hay khoảng cách đến Metro. Kết quả theo từ khóa chỉ mô tả tin rao.</p>';
  $('region').onchange=()=>{districts();refresh()};
  for(const id of ['district','month','kind'])$(id).onchange=refresh;
  $('dim').onchange=()=>{$('query').value='';detail()};
  $('query').oninput=detail;
  $('test').onchange=$('audit-by').onchange=audit;
  $('reset').onclick=()=>{$('kind').value=$('query').value='';$('dim').value='project';jump(null,null,null)};
  $('form').onsubmit=predict;$('form').oninput=()=>{$('pred').textContent=''};
  $('example').onclick=()=>{
    $('region').value='east';districts();$('district').value='Thủ Đức';$('kind').value='apartment';$('month').value='';refresh();
    $('area').value=70;$('beds').value='2';$('form').requestSubmit();$('model').scrollIntoView({block:'center'});
  };
  districts();refresh();audit();
})();
