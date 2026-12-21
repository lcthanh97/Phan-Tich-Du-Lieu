const Outlook=(()=>{
  // REvalue: monthly mix-adjusted asking-price indices (Jun 2026 = 100).
  // Unit levels are separate November averages of ward medians, VND million/m².
  const report='https://revalue.vn/bao-cao-thi-truong/2026-11';
  const market={
    land:['Đất nền',64.6,[100,98.7,96.2,96.8,94.3,94.1]],
    apartment:['Căn hộ',55.1,[100,100.4,100.1,99,98.1,97.2]],
    house:['Nhà phố',93.3,[100,99.5,98.9,98.6,96.7,95.9]]
  };
  const shift=(m,i)=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5)-1+i,1)).toISOString().slice(0,7);
  const date=m=>m.slice(5)+'/'+m.slice(0,4);
  function local(A,rows,f,d,detail,months){
    // Use fixed user constraints, independent of future prices or the budget ceiling.
    const all=rows.filter(x=>x.d===d&&(!f.beds||x.b>=f.beds)&&x.m>=f.area);
    for(const part of detail?[detail,null]:[null]){
      const g=A.group(part?all.filter(x=>x[part.key]===part.value):all,'t');
      const seq=months.map(t=>g.get(t)||[]);
      const n=seq.map(A.sum);
      if(n.every(v=>v>=20)&&months.every((m,i)=>m===shift(months[0],i))){
        const y=seq.map(a=>A.q(a,'u'));
        return {label:part?part.value:A.label(d),n,y,last:months.at(-1)};
      }
    }
    return null;
  }
  function chart(a,last,num){
    const min=Math.min(...a),max=Math.max(...a),span=max-min||1;
    const x=i=>50+i*524/(a.length-1),v=p=>max===min?75:126-102*(p-min)/span;
    const xy=(p,i)=>x(i)+','+v(p);
    const grid=[...new Set([max,(max+min)/2,min])].map(t=>'<path d="M43 '+v(t)+'H596" stroke="#d3e2e3"/><text x="38" y="'+(v(t)+4)+'" text-anchor="end">'+num(t,1)+'</text>').join('');
    return '<svg class="out-chart" viewBox="0 0 605 164" role="img" aria-label="Lịch sử theo tháng, số liệu chi tiết ở dưới biểu đồ">'+grid+
      '<polyline points="'+a.map(xy).join(' ')+'" fill="none" stroke="#096960" stroke-width="3"/>'+
      a.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+v(p)+'" r="4" fill="#096960"><title>'+date(shift(last,i-a.length+1))+' · '+num(p)+'</title></circle><text x="'+x(i)+'" y="156" text-anchor="middle">'+date(shift(last,i-a.length+1)).replace('/20','/')+'</text>').join('')+'</svg>';
  }
  function render(root,{A,rows,f,d,detail,months,esc,num,link}){
    const city=market[f.kind],past=local(A,rows,f,d,detail,months);
    root.innerHTML='<div class="buy-info-top"><h4>Lịch sử giá rao</h4></div>'+
      '<div id="out-buttons">'+(city?'<button data-mode="city">Toàn TP.HCM</button>':'')+'<button data-mode="local">'+esc(A.label(d))+' · Tin 2025</button></div>'+
      '<div id="out-panel" aria-live="polite"></div>';
    const panel=root.querySelector('#out-panel');
    function draw(title,y,last,base,source,isCity){
      const unit=isCity?'Chỉ số giá, 06/2026 = 100':'Trung vị giá rao, triệu đồng/m²';
      panel.innerHTML='<h4>'+esc(title)+'</h4><p>'+source+'</p>'+
        (isCity?'<p>Bình quân trung vị các phường tháng '+date(last)+' là '+num(base)+' triệu đồng/m². Chỉ số toàn thành phố có thể khác diễn biến tại từng địa bàn.</p>':'')+
        chart(y,last,num)+'<small>'+unit+'</small>'+
        '<div class="out-seq">'+y.map((v,i)=>'<span>'+date(shift(last,i-y.length+1))+'<b>'+num(v)+'</b></span>').join('')+'</div>';
    }
    function select(mode){
      root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
      panel.innerHTML='';
      if(mode==='city')draw(city[0]+' · Toàn TP.HCM',city[2],'2026-11',city[1],link(report,'REvalue · Báo cáo 11/2026')+' · Chỉ số giá chào bán đã điều chỉnh cơ cấu. '+(f.kind==='house'?'Nhà phố là nhóm tham khảo cho nhà riêng. ':'')+'Không lọc theo ngân sách, diện tích hoặc số phòng.',true);
      if(mode==='local'){
        if(!past){panel.innerHTML='<p>Chưa có ít nhất 20 tin mỗi tháng trong cả chuỗi. '+(!city?'Chưa có chuỗi mới tương ứng cho biệt thự và liền kề.':'')+'</p>';return}
        draw('Giá rao · '+past.label,past.y,past.last,past.y.at(-1),'Tinix · '+(detail&&past.label!==detail.value?'Vị trí chi tiết thiếu mẫu nên dùng toàn địa bàn cũ. ':'')+'Cùng loại, theo diện tích và số phòng tối thiểu, bỏ trần ngân sách. Mỗi tháng có '+num(Math.min(...past.n))+'–'+num(Math.max(...past.n))+' tin.',false);
      }
    }
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>select(b.dataset.mode));
    select(city?'city':'local');
  }
  return {local,market,shift,render};
})();
if(typeof module!=='undefined')module.exports=Outlook;
