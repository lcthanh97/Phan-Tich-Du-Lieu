(async () => {
  'use strict';
  const $ = id => document.getElementById('buy-'+id);
  const esc = s => String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const num = (n,dec=2) => n.toLocaleString('vi-VN',{maximumFractionDigits:dec});
  const cash = v => v<1e9?num(v/1e6,2)+' triệu':num(v/1e9,3)+' tỷ';
  const link = (url,t) => '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+' ↗</a>';
  const kinds={land:'đất',apartment:'căn hộ',house:'nhà riêng',villa:'biệt thự / liền kề'};
  const fields={w:'Phường, xã',s:'Đường',j:'Dự án',d:'Địa bàn'};
  const options=(id,pairs,first)=>$(id).replaceChildren(...(first?[new Option(first,'')]:[]),...pairs.map(([v,k])=>new Option(k,v)));
  let data;
  try {
    const bytes=Uint8Array.from(atob(BUYER_GZIP),c=>c.charCodeAt(0));
    data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  } catch(e) {
    $('summary').textContent='Không đọc được dữ liệu tìm mua. Hãy dùng Chrome hoặc Edge bản mới và kiểm tra assets/buyer-data.js.';
    return;
  }
  const A=Buyer;
  const districts=Object.values(BUDGET_DATA.regions).flatMap(r=>Object.keys(r.localities)).filter(d=>d!=='sai-gon').sort((a,b)=>A.label(a).localeCompare(A.label(b),'vi',{numeric:true}));
  options('d',districts.map(d=>[d,A.label(d)]),'Toàn TP.HCM mở rộng');
  let rows,kind,f,result,chosen,windowSize=2,limit=6;
  $('count').textContent=num(Object.values(data.groups).reduce((n,group)=>n+group.reduce((sum,r)=>sum+r[8],0),0))+' tin sau sàng lọc thuộc bốn loại hình. Chỉ hiển thị thống kê giá cho nhóm có ít nhất 5 tin.';
  function changeKind(){
    kind=$('kind').value;
    rows=A.unpack(data,kind);
    $('room-field').hidden=kind==='land';
    $('beds').disabled=kind==='land';
    changeDistrict();
  }
  function changeDistrict(){
    const d=$('d').value;
    $('place-field').hidden=!d;
    options('place',[],'Toàn địa bàn');
    if(!d)return;
    const local=rows.filter(x=>x.d===d);
    for(const k of (kind==='apartment'?['j','w','s']:['w','s','j'])){
      const names=[...A.group(local,k)].filter(([,a])=>A.sum(a)>=5).map(([v])=>v).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));
      if(!names.length)continue;
      const opt=document.createElement('optgroup');opt.label=fields[k];
      for(const name of names)opt.append(new Option(fields[k]+' · '+name,JSON.stringify({key:k,value:name})));
      $('place').append(opt);
    }
  }
  function parameters(){
    const budget=Number($('budget').value),reserve=Number($('reserve').value);
    return {kind,d:$('d').value,area:Number($('area').value),beds:kind==='land'?0:Number($('beds').value),
      budget,reserve,cap:Math.round(budget*1e9*(1-reserve/100)),order:$('order').value,
      place:$('place').value?JSON.parse($('place').value):null};
  }
  function describe(f){
    return [kinds[f.kind],f.area?'từ '+num(f.area)+' m²':'mọi diện tích',f.beds?'từ '+f.beds+' PN':'',
      f.d?A.label(f.d):'TP.HCM mở rộng',f.place?.value,'tối đa '+cash(f.cap)].filter(Boolean).join(' · ');
  }
  function summary(){
    const s=result.summary;
    const title=s.n>=5?num(s.n)+' tin phù hợp':s.n?'Chỉ có '+s.n+' tin phù hợp':'Chưa tìm thấy tin phù hợp';
    $('summary').innerHTML='<div class="buy-kicker">Kết quả theo tin rao năm 2025</div><h3>'+title+'</h3><p>'+esc(describe(f))+'</p>'+
      (s.n>=5?'<div class="buy-metrics"><div>Diện tích trung vị<b>'+num(s.area)+' m²</b></div><div>50% tin ở giữa<b>'+num(s.lo)+' – '+num(s.hi)+' m²</b></div><div>Giá rao trung vị<b>'+cash(s.price)+'</b></div></div>':
      '<p>'+(result.total?'Mẫu dưới 5 tin nên chưa hiển thị giá và diện tích điển hình.':'Không có dữ liệu loại này ở địa bàn đã chọn.')+' Thử thay đổi một điều kiện hoặc mở rộng địa bàn.</p>')+
      (f.beds&&result.unknown?'<small>Đã bỏ qua '+num(result.unknown)+' tin đủ điều kiện giá và diện tích nhưng thiếu số phòng.</small>':'')+
      (f.kind==='land'?'<p>Nhóm đất có thể gồm cả đất nông nghiệp. Cần kiểm tra mục đích sử dụng và diện tích đất ở của từng thửa.</p>':'');
  }
  function suggest(){
    let choices=[...result.choices];
    if(!f.d&&result.ranked.length>1){
      const economical=[...result.ranked].sort((a,b)=>a.price-b.price||b.n-a.n)[0];
      const spacious=[...result.ranked].sort((a,b)=>b.area-a.area||b.n-a.n)[0];
      choices=[{action:'district',value:economical.name,stats:economical,tag:'Giá trung vị thấp nhất'}];
      if(economical.name!==spacious.name)choices.push({action:'district',value:spacious.name,stats:spacious,tag:'Diện tích trung vị lớn nhất'});
    }
    if(!choices.length){$('alternatives').innerHTML='';return}
    const card=(c,i)=>{
      const s=c.stats,v=c.value;
      const [tag,action]=({
        district:[c.tag||'Đổi địa bàn',A.label(String(v))],
        area:['Giảm '+num(f.area-Number(v))+' m²','Từ '+v+' m²'],
        place:['Bỏ vị trí chi tiết','Cả địa bàn'],
        budget:[Number(v)>f.budget*1.2?'Vượt xa ngân sách (+'+num((Number(v)/f.budget-1)*100,1)+'%)':'Thêm '+cash((Number(v)-f.budget)*1e9),'Ngân sách '+num(Number(v))+' tỷ'],
        beds:['Bớt một phòng','Từ '+v+' phòng ngủ']
      })[c.action];
      const extra=['budget','area','beds','place'].includes(c.action);
      return '<button type="button" data-alt="'+i+'"><small>'+esc(tag)+'</small><b>'+esc(action)+' ↗</b><span>'+num(s.n)+(extra?' tin thêm':' tin')+' · '+num(s.area)+' m² · '+cash(s.price)+'</span></button>';
    };
    $('alternatives').innerHTML='<h3>'+(f.d||result.ranked.length<2?'Phương án khác':'Gợi ý theo tiêu chí')+'</h3><div class="buy-suggest">'+choices.map(card).join('')+'</div><p>So sánh trung vị trong từng nhóm từ 5 tin. Bấm để áp dụng và xem kết quả.</p>';
    $('alternatives').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
      const c=choices[+btn.dataset.alt];
      if(c.action==='district'){$('d').value=c.value;changeDistrict()}
      else $(c.action).value=c.value;
      run();$('summary').scrollIntoView({block:'center'});
    });
  }
  function trendFor(d,items){
    return A.trend(rows,f,d,A.q(items,'m'),data.months,windowSize);
  }
  const delta=t=>t.delta==null?'Ít mẫu':(t.delta>0?'+':'')+num(t.delta,1)+'%';
  function list(){
    const a=result.ranked;
    if(result.summary.n<5){$('list').innerHTML='';return}
    const buttons=a.slice(0,limit).map((r,i)=>{
      const d=f.d||r.name;
      const name=r.key==='d'?A.label(r.name):r.name;
      const t=trendFor(d,r.items);
      const signals=A.signals(FLOOD.entries,d,r.items,f.place?.key==='s'?f.place.value:'');
      return '<button type="button" class="buy-row" data-row="'+i+'" aria-pressed="'+(chosen===i)+'"><span><b>'+esc(name)+'</b><small>'+num(r.n)+' tin'+(r.n<20?' · Ít mẫu':'')+'</small></span><span>'+num(r.area)+' m²<small>'+num(r.lo)+' – '+num(r.hi)+' m²</small></span><span>'+cash(r.price)+'<small>'+num(r.unit,1)+' tr/m²</small></span><span>'+delta(t)+'<small>'+(signals.length?'Có ghi nhận ngập trên tuyến':'')+'</small></span></button>';
    }).join('');
    const unlisted=result.summary.n-a.reduce((s,x)=>s+x.n,0);
    const type=fields[result.key];
    $('list').innerHTML='<h3>'+type+' phù hợp</h3><p>Chọn một dòng để xem định giá, tiện ích và tin khu vực. Biến động so sánh '+period(data.months.slice(0,windowSize))+' với '+period(data.months.slice(-windowSize))+'.</p>'+
      (buttons?'<div class="buy-row buy-head"><span>'+type+'</span><span>Diện tích</span><span>Giá rao</span><span>Biến động địa bàn</span></div>'+buttons:'')+
      (a.length>limit?'<button type="button" id="buy-more">Xem thêm '+Math.min(6,a.length-limit)+' nhóm</button>':'')+
      (unlisted?'<p>'+num(unlisted)+' tin thiếu tên nhóm hoặc thuộc nhóm dưới 5 tin nên chỉ tính vào tổng.</p>':'')+
      '<p>Giá và diện tích là trung vị. Biến động tính theo địa bàn cũ, cho nhóm có diện tích tương tự.</p>';
    $('list').querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{
      chosen=+b.dataset.row;list();info();$('info').scrollIntoView({block:'start'});
    });
    if($('more'))$('more').onclick=()=>{limit+=6;list()};
  }
  const monthLabel=m=>m.slice(5)+'/'+m.slice(0,4);
  const period=a=>a.length===1?monthLabel(a[0]):a[0].slice(5)+'–'+monthLabel(a.at(-1));
  function info(onlyTrend=false){
    const r=result.ranked[chosen],d=f.d||r?.name,items=r?.items||result.matches;
    if(!d){$('info').innerHTML='';return}
    const place=f.place?.value||(r&&r.key!=='d'?r.name:'');
    const title=esc([A.label(d),place].filter(Boolean).join(' · '));
    const canTrend=A.sum(items)>=5;
    if(!onlyTrend)$('info').innerHTML='<article><div class="buy-info-top"><h3>'+title+'</h3>'+(r&&!f.place?'<button id="buy-focus">Lọc riêng vị trí này</button>':'')+'</div><div id="buy-valuation"></div><div id="buy-breakdown"></div><div id="buy-trend"></div><details class="dg-archive"><summary>Xem lịch sử giá rao và chỉ số toàn TP.HCM</summary><div id="buy-archive"></div></details><div id="buy-nearby"></div><div id="buy-water" hidden></div><div id="buy-news"></div></article>';
    $('summary').querySelector('.buy-jumps')?.remove();
    const jumps=document.createElement('div');
    jumps.className='buy-jumps';
    for(const [id,name] of [['valuation','Định giá'],['nearby','Tiện ích'],['news','Tin khu vực']]){
      const btn=document.createElement('button');btn.textContent=name;
      btn.onclick=()=>$(id).scrollIntoView({block:'start'});jumps.append(btn);
    }
    const scope=document.createElement('span');scope.textContent=[A.label(d),place].filter(Boolean).join(' · ');
    jumps.prepend(scope);
    $('summary').append(jumps);
    if($('focus'))$('focus').onclick=()=>{
      $('d').value=d; changeDistrict();
      if(r.key!=='d')$('place').value=JSON.stringify({key:r.key,value:r.name});
      run();$('summary').scrollIntoView({block:'center'});
    };
    if(canTrend){
      const t=trendFor(d,items);
      const key=f.place?.key==='s'?'w':'s';
      const top=A.rank(items,key,'n').slice(0,5);
      $('breakdown').innerHTML=top.length?'<p>'+fields[key]+' có nhiều tin khớp trong nhóm này</p><div class="buy-mini">'+top.map(v=>'<div><b>'+esc(v.name)+'</b><span>'+num(v.n)+' tin</span><span>'+num(v.area)+' m²</span><span>'+cash(v.price)+'</span></div>').join('')+'</div>':'';
      const val=x=>x==null?'Ít mẫu':num(x,1)+' tr/m²';
      $('trend').innerHTML='<div class="buy-info-top"><h4>Biến động giá rao · '+esc(A.label(d))+'</h4><label>So sánh <select id="buy-window"><option value="1">Tháng 6 và 12</option><option value="2">Hai tháng đầu và cuối</option><option value="3">Ba tháng đầu và cuối</option></select></label></div>'+
        '<div class="buy-period"><div>'+period(t.first)+'<b>'+val(t.before)+'</b>'+num(t.n)+' tin</div><div>'+period(t.last)+'<b>'+val(t.after)+'</b>'+num(t.m)+' tin</div><div>Thay đổi<b>'+delta(t)+'</b>'+(t.delta==null?'Cần 20 tin mỗi kỳ':t.delta>0?'Tăng':t.delta<0?'Giảm':'Đi ngang')+'</div></div>'+
        '<p>So sánh đơn giá trung vị của '+kinds[f.kind]+' từ '+num(t.low)+' đến '+num(t.high)+' m² (±20% diện tích trung vị của nhóm)'+(f.beds?', từ '+f.beds+' phòng ngủ':'')+' trên cả địa bàn cũ, không giới hạn giá. Cơ cấu tin có thể thay đổi. Số liệu chỉ phản ánh biến động giá rao trong kỳ đã chọn.</p>';
      $('window').value=windowSize;
      $('window').onchange=()=>{windowSize=+$('window').value;list();info(true)};
    }else $('trend').innerHTML='<p>Chưa đủ mẫu phù hợp để đối chiếu giá theo thời gian.</p>';
    if(onlyTrend)return;
    const detail=f.place||(place?{key:r.key,value:place}:null);
    floodBox(d,items);
    BuyingGuide.render($('valuation'),{A,rows,f,d,detail,months:data.months,esc,num,link,cash,items,kinds});
    Outlook.render($('archive'),{A,rows,f,d,detail,months:data.months,esc,num,link,cash});
    Neighborhood.articles($('news'),d,place,A,link,esc);
    Neighborhood.render($('nearby'),{d,place,A,data:PLACES,esc,link,num});
  }
  function floodBox(d,items){
    const exact=f.place?.key==='s'?f.place.value:'';
    const shown=A.signals(FLOOD.entries,d,items,exact);
    if(!shown.length)return;
    $('water').hidden=false;
    const links=indices=>indices.map(i=>{const [publisher,date,url]=FLOOD.sources[i];return link(url,publisher+' · '+date)}).join(' · ');
    const render=({e:[,cause,roads,note,...sources],matched,direct})=>'<div class="buy-event"><b>'+esc(roads.split('|').join(' · '))+'</b><span>'+(cause==='Triều'?'Triều cường':'Mưa lớn')+'</span><p>'+esc(note)+'</p><small>'+(direct?'Trùng tên đường đã chọn':matched.length?'Tin có tên đường trùng khớp gồm '+esc(matched.join(', ')):'Thông tin cấp địa bàn')+'</small><div>'+links(sources)+'</div></div>';
    const n=sumKnown(items);
    function sumKnown(a){return A.sum(a.filter(x=>x.s))}
    const warning='Có '+shown.length+' ghi nhận trùng tên đường trong phạm vi tìm kiếm. ';
    const before=shown.slice(0,Math.max(2,shown.filter(x=>x.direct).length));
    const rest=shown.slice(before.length);
    $('water').innerHTML='<div class="buy-info-top"><h4>Ngập do mưa và triều cường</h4>'+link(FLOOD.bulletin,'Bản tin triều mới nhất của TP.HCM')+'</div>'+
      '<div class="buy-warning">'+warning+'Đây là thông tin theo tuyến, chưa xác định được mức ngập tại bất động sản. Thiếu ghi nhận không có nghĩa là không ngập.</div>'+
      '<p>'+num(n)+' / '+num(A.sum(items))+' tin trong nhóm có tên đường. Danh mục chọn lọc cập nhật ngày '+FLOOD.checked+', không phải cảnh báo trực tiếp.</p>'+
      before.map(render).join('')+(rest.length?'<details><summary>Xem thêm '+rest.length+' mục tại '+esc(A.label(d))+'</summary>'+rest.map(render).join('')+'</details>':'')+
      '<p>Kiểm tra '+(f.kind==='apartment'?'đường tới tòa nhà, lối xuống hầm và hệ thống chống tràn':'cao độ nền so với mặt đường, lối vào và đường thoát nước')+'. Hỏi cư dân về dấu ngập gần nhất và xem bản tin triều trước khi khảo sát.</p>'+
      '<small>Đối chiếu danh sách đầy đủ của '+links([0])+'</small>';
  }
  function cap(){
    const p=parameters();$('limit').textContent=p.cap>0?'Tiền dành cho giá mua · '+cash(p.cap):'Nhập ngân sách hợp lệ.';
  }
  function run(){
    cap();
    if(!$('form').checkValidity())return;
    f=parameters();result=A.search(rows,f);chosen=0;limit=6;
    summary();suggest();list();info();
  }
  function preset(key){
    $('kind').value=key==='flat'?'apartment':'land';
    $('budget').value=key==='flat'?4:3;
    $('reserve').value=0;
    $('area').value=key==='size'?'':key==='flat'?65:70;
    $('d').value=key==='size'?'Củ Chi':'';
    $('beds').value=key==='flat'?'2':'';
    $('order').value='n';windowSize=2;
    changeKind();run();
  }
  $('form').onsubmit=e=>{e.preventDefault();run();$('summary').scrollIntoView({block:'start'})};
  $('form').oninput=()=>{
    cap();
    $('summary').textContent='Nhu cầu đã thay đổi. Bấm “Tìm nơi phù hợp” để cập nhật.';
    for(const id of ['alternatives','list','info'])$(id).replaceChildren();
  };
  $('kind').onchange=changeKind;$('d').onchange=changeDistrict;
  $('reset').onclick=()=>preset('land');
  $('examples').querySelectorAll('button').forEach(b=>b.onclick=()=>preset(b.dataset.case));
  $('go').disabled=false;
  preset('land');
})();
