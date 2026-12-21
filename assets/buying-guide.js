const BuyingGuide=(()=>{
  const D=Decision;
  let imported=new Map();
  function render(root,{A,rows,f,d,detail,months,esc,num,cash,link,items,kinds}){
    const byDistrict=A.group(rows,'d'),base=byDistrict.get(d)||[],now=D.today();
    const name=A.label(d),where=detail?.value||name;
    const get=id=>root.querySelector('#dec-'+id);
    const pct=x=>(x>0?'+':'')+num(100*x,1)+'%';
    const money=x=>cash(Math.round(x));
    const unit=u=>num(u)+' tr/m²';
    const ref=D.snapshot(AskingSnapshot,d,f.kind,detail,now);
    const init=f.area||(A.sum(items)>=5?A.q(items,'m'):ref?.area||'');
    let manual=null;
    const fmtDay=t=>t.split('-').reverse().join('/');
    const budget=x=>Math.abs(f.cap-x)<1?'Vừa đủ ngân sách':(x>f.cap?'Vượt ':'Còn ')+money(Math.abs(f.cap-x))+' so với tiền mua';
    root.innerHTML=`<div class="buy-info-top"><h3>Định giá theo diện tích</h3><span class="dg-kind">${esc(kinds[f.kind])} · ${esc(name)}</span></div>
      <p>Chọn diện tích cần định giá. Giá người bán đưa ra chỉ dùng để so sánh.</p>
      <div class="dg-fields">
        <label>Diện tích định giá (m²)<input id="dec-area" type="number" min="10" max="2000" step="any" required value="${init}"></label>
        <label>Giá người bán đưa ra (tỷ đồng)<input id="dec-ask" type="number" min="0.001" max="100000" step="any" placeholder="Không bắt buộc"></label>
      </div>
      <small>${f.area?'Lấy diện tích tối thiểu của bộ lọc làm mốc ban đầu.':'Dùng diện tích trung vị nếu có dữ liệu.'} Thay đổi ở đây chỉ áp dụng cho phần định giá.</small>
      <div id="dec-value" aria-live="polite"></div>
      <div id="dec-offer" aria-live="polite"></div>
      <details class="dg-inputs"><summary>Dùng giá tham chiếu từ dữ liệu của bạn</summary>
        <p>Dùng giá tháng cuối để định giá. Chỉ nhập đơn giá trung vị cùng địa bàn, loại hình và cách thu thập. Không nối hai nguồn khác nhau. Dữ liệu ở trong trình duyệt, mất khi tải lại trang.</p>
        <form id="dec-enter">
          <label>Tháng cuối đã hoàn tất<input id="dec-end" type="month" min="${D.month(now,-2)}" max="${D.month(now,-1)}" value="${D.month(now,-1)}" required></label>
          <label>Giá tại ${esc(where)} (triệu đồng/m²)<textarea id="dec-series" rows="3" maxlength="1500" placeholder="Nhập 12–120 giá theo tháng, cách nhau bằng khoảng trắng, từ cũ đến mới" required></textarea></label>
          <button>Áp dụng giá tháng cuối</button>
        </form>
        <p>Hoặc chọn CSV cho nhiều địa bàn. Mỗi dòng gồm địa bàn cũ, loại, tháng, trung vị triệu đồng/m² và số tin. Cần 12–120 tháng liền nhau đến một trong hai tháng vừa qua, tối thiểu 20 tin mỗi tháng. Dùng land, apartment, house hoặc villa.</p>
        <code>district,kind,month,median,count</code>
        <input type="file" id="dec-upload" accept=".csv,text/csv" aria-label="Tệp giá theo địa bàn">
        <button id="dec-clear">Bỏ dữ liệu bổ sung</button><p id="dec-status" role="status"></p>
      </details>
      <details class="dg-inputs" id="dec-wait"><summary>Tính chi phí chờ mua bằng tiền mặt</summary>
        <p>Ngưỡng hòa vốn chỉ dựa vào các khoản bạn nhập. Nhập 0 nếu không phát sinh chi phí hoặc lãi.</p>
        <label>Thời gian chờ (tháng)<input id="dec-duration" type="number" min="1" max="120" step="1" required placeholder="Nhập số tháng"></label>
        <div class="dg-fields"><label>Chi phí chờ ròng (triệu/tháng)<input id="dec-rent" min="0" max="10000" type="number" step="any" placeholder="Tiền thuê trừ phí sở hữu"></label>
        <label>Lợi suất tiền giữ lại (%/năm)<input id="dec-rate" min="0" max="100" type="number" step="any" placeholder="Sau thuế và phí"></label></div>
        <div id="dec-threshold" aria-live="polite"></div>
      </details>
      <section id="dec-compare"><h4>Khu vực trong tầm tiền</h4>
      <div id="dec-list"></div></section>`;
    let area,price,hist,series;
    const refTitle=ref?.project?where:name;
    const src=r=>link(r.url,'nmquan.vn · xem bảng nguồn');
    const dateSource=s=>esc(s.name)+' · '+fmtDay(s.date);
    const refTable=r=>r.sources.map(x=>`<div class="dg-row"><div>${dateSource(x)}<small>${num(x.n)} tin đang đăng · diện tích trung vị ${num(x.area)} m²</small></div><div><b>${unit(x.u)}</b><small>50% ở giữa · ${num(x.lo)}–${unit(x.hi)}</small></div></div>`).join('');
    function summarize(){
      const node=get('value');
      if(!area){node.textContent='Nhập diện tích từ 10 đến 2.000 m².';return}
      const source=series?(series.origin==='CSV'?name:where):refTitle;
      let out=price?`<div class="dg-main"><div><small>Tham chiếu cho ${num(area)} m² · ${esc(source)}</small><strong>${money(price)}</strong><span>${unit(price/area/1e6)} × ${num(area)} m²</span></div><div><b>${budget(price)}</b><small>${series?esc(series.origin)+' · '+D.label(series.last):dateSource(ref)}</small></div></div>`:'<p class="dg-note">Chưa có mẫu giá gần đây đủ điều kiện cho nhóm này. Bạn vẫn có thể nhập giá người bán để tính chi phí chờ.</p>';
      if(series)out+='<p>Đang dùng tháng cuối của chuỗi bạn cung cấp. CSV áp dụng cho toàn địa bàn cũ. Chưa xác minh nguồn và chất lượng mẫu.</p>';
      if(ref){
        const broad=detail&&!ref.project;
        out+=`<p><b>${esc(refTitle)} · ${ref.project?'Căn hộ trong dự án':({land:'Đất thổ cư và đất nền dự án',house:'Nhà ở gồm cả biệt thự',apartment:'Căn hộ'}[f.kind])}</b> · ${src(ref)}</p>
        ${refTable(ref)}<p>${broad?'Chưa có bảng riêng cho '+esc(where)+'. Dùng số liệu toàn địa bàn cũ. ':''}Nguồn tổng hợp chưa lọc theo diện tích, số phòng và pháp lý. Không cộng gộp hai nguồn. Khoảng 50% mô tả tin rao, không phải khoảng tin cậy.</p>`;
        if(!series)out+='<p>Nhân khoảng 50% đơn giá giữa của '+esc(ref.name)+' với '+num(area)+' m² cho khoảng <b>'+money(ref.lo*area*1e6)+' – '+money(ref.hi*area*1e6)+'</b>.</p>';
        const caution=[];
        if(Math.abs(area/ref.area-1)>.25)caution.push('Diện tích cần mua lệch hơn 25% so với diện tích trung vị của nguồn');
        if((ref.hi-ref.lo)/ref.u>.6)caution.push('Đơn giá trong nhóm phân tán rộng');
        if(ref.sources.length>1&&Math.abs(ref.sources[1].u/ref.u-1)>.15)caution.push('Hai trung vị lệch hơn 15% so với Nhà Tốt');
        if(caution.length)out+='<p class="dg-note">'+caution.join('. ')+'. Cần đối chiếu thêm các tin cùng tuyến và diện tích trước khi định giá.</p>';
      }
      if(hist)out+=`<details><summary>So với nhóm tương tự trong tin cũ</summary><p>Tinix 10–12/2025 · ${esc(hist.part?where:name)} · ${num(hist.n)} tin từ ${num(area*.85)} đến ${num(area*1.15)} m²${f.beds?', từ '+f.beds+' phòng ngủ':''}. Không giới hạn giá. Trung vị ${unit(hist.u)}, tương đương ${money(hist.u*area*1e6)}. Đây là mốc lịch sử, không dùng để tính tăng trưởng với nguồn mới.</p></details>`;
      const audit=D.audit(A,base,f,ref?.project?detail:null,area,months);
      if(audit&&ref&&!series){
        const scope=f.kind==='apartment'?'dự án':'phường, xã';
        const report=(title,a)=>'<div class="dg-row"><span>'+title+'</span><div><b>Lệch trung vị '+num(100*a.mdae,1)+'%</b><small>'+num(a.hits)+'/'+num(audit.n)+' tin lệch tối đa 10%</small></div></div>';
        out+='<p><b>Thử lại trên tin tháng 12/2025 · '+esc(refTitle)+'</b></p>'+
          report('Trung vị '+(ref.project?'dự án':'địa bàn')+' × diện tích',audit)+
          (!ref.project&&audit.localN?report('Ưu tiên cùng '+scope+', diện tích tương tự',audit.matched):'')+
          '<small>Đối chiếu tin có diện tích ±15%'+(f.beds?', từ '+f.beds+' phòng ngủ':'')+' với mẫu Tinix 09–11/2025. '+
          (!ref.project&&audit.localN?'Có '+num(audit.localN)+' tin đủ mẫu cùng '+scope+'. Nhóm nhỏ ưu tiên diện tích tương tự, sau đó dùng toàn nhóm hoặc địa bàn. ':'')+
          'Kết quả này chưa đo được sai số giá giao dịch hay độ chính xác của bảng giá 2026.</small>';
      }
      node.innerHTML=out;
    }
    function offer(){
      const el=get('offer'),ask=get('ask');
      if(!area||!ask.value){el.innerHTML='';return}
      if(!ask.validity.valid){el.textContent='Kiểm tra giá rao đã nhập.';return}
      const p=+ask.value*1e9;
      const test=ref&&D.compare(p,area,ref.sources);
      const title=test?({1:'Cao hơn ít nhất 75% tin trong nhóm',0:'Nằm trong khoảng 50% tin ở giữa','-1':'Thấp hơn ít nhất 75% tin trong nhóm',null:'Hai nguồn xếp giá vào hai khoảng khác nhau'})[test.sign]:'Chưa có phân vị để đối chiếu';
      el.innerHTML=`<div class="dg-check"><b>${title}</b><p>${unit(p/area/1e6)} · ${budget(p)}.</p>
        ${test?'<p>'+ref.sources.map(x=>pct(test.unit/x.u-1)+' so với trung vị '+esc(x.name)).join(' · ')+'.</p>':''}
        ${series?'<p>'+pct(p/price-1)+' so với tháng cuối chuỗi bổ sung.</p>':''}
        <small>Giá rao cao hơn nhóm chưa đủ kết luận bị định giá quá cao. Cần đối chiếu loại đất, hẻm, mặt tiền, tình trạng nhà và pháp lý.</small></div>`;
    }
    function waiting(){
      const target=get('threshold'),ask=get('ask'),rent=get('rent'),rate=get('rate');
      const p=ask.value?+ask.value*1e9:price;
      if(!area||!p||!ask.validity.valid){target.textContent='Cần diện tích và giá tham chiếu hoặc giá người bán.';return}
      const duration=get('duration');
      if(!duration.validity.valid||!rent.value||!rate.value||!rent.validity.valid||!rate.validity.valid){
        target.textContent='Nhập thời gian chờ từ 1 đến 120 tháng, chi phí và lợi suất để tính ngưỡng hòa vốn.';return
      }
      const limit=D.breakEven(p,+duration.value,+rate.value,+rent.value*1e6);
      target.innerHTML='<p>Giá mua ngay '+money(p)+(ask.value?' theo người bán.':' theo giá tham chiếu.')+'</p>'+
        (limit>0?'<p>Ngưỡng hòa vốn khi chờ <b>'+money(limit)+'</b> ('+pct(limit/p-1)+'). Nếu mua dưới ngưỡng này, tổng chi phí chờ thấp hơn chi phí mua ngay theo giả định đã nhập.</p>':'<p>Chi phí chờ đã vượt khoản tiền có thể giữ lại.</p>')+
        '<small>Tiền được tích lũy với lợi suất hiệu dụng năm, trừ chi phí chờ cuối từng tháng. Chưa tính vay, thuế mua bán hoặc biến động thu nhập.</small>';
    }
    function ranking(){
      const node=get('list');
      if(!area){node.innerHTML='';return}
      const importedOnly=Array.from(imported.keys()).some(k=>k.endsWith('|'+f.kind));
      const list=[];
      for(const district of Object.keys(Neighborhood.view)){
        const r=D.snapshot(AskingSnapshot,district,f.kind,null,now);
        const s=imported.get(district+'|'+f.kind);
        if(importedOnly?!s:!r)continue;
        const u=s?s.y.at(-1):r.u;
        const amount=area*u*1e6;
        if(amount>f.cap)continue;
        const weak=!s&&(Math.abs(area/r.area-1)>.25||(r.hi-r.lo)/r.u>.6);
        list.push({district,amount,u,r,s,weak});
      }
      list.sort((a,b)=>a.amount-b.amount);
      const renderRow=x=>`<div class="dg-row">
        <div><b>${esc(A.label(x.district))}</b><small>${x.s?'CSV · '+D.label(x.s.last):link(x.r.url,dateSource(x.r))}</small></div>
        <div><b>${money(x.amount)}</b>${x.weak?'<small>Diện tích lệch hoặc giá phân tán</small>':''}<small>${unit(x.u)}</small></div></div>`;
      node.innerHTML=`<p>${list.length} địa bàn có mức tham chiếu cho ${num(area)} m² trong ${cash(f.cap)}. ${importedOnly?'Chỉ xét dữ liệu CSV đã nạp.':'Dùng trung vị giá rao toàn địa bàn, chưa lọc phòng ngủ. Giá có thể khác theo dự án hoặc vị trí.'}</p>
      <p>Sắp xếp theo tổng giá tham chiếu từ thấp đến cao.</p>`+
      list.slice(0,5).map(renderRow).join('')+(list.length>5?'<details><summary>Xem thêm '+(list.length-5)+' địa bàn</summary>'+list.slice(5).map(renderRow).join('')+'</details>':'');
    }
    function refresh(){
      const a=get('area');
      area=a.validity.valid?Number(a.value):0;
      hist=area?D.history(A,base,f,detail,area,months):null;
      series=manual||imported.get(d+'|'+f.kind)||null;
      price=area*(series?series.y.at(-1):ref?.u||0)*1e6;
      summarize();offer();waiting();ranking();
    }
    get('area').oninput=refresh;
    get('ask').oninput=()=>{offer();waiting()};
    get('duration').oninput=get('rate').oninput=get('rent').oninput=waiting;
    get('enter').onsubmit=e=>{
      e.preventDefault();
      try{
        const y=D.parseSeries(get('series').value);
        manual={y,last:get('end').value,origin:'Tự nhập'};
        refresh();
        get('status').textContent='Đã áp dụng chuỗi tự nhập cho '+where+'.';
      }catch(e){get('status').textContent=e.message+' Chưa áp dụng chuỗi mới.'}
    };
    get('upload').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try{
        if(file.size>2000000)throw Error('Tệp lớn hơn 2 MB.');
        const parsed=D.csv(await file.text(),Object.keys(Neighborhood.view),now);
        if(!root.isConnected||e.target.files[0]!==file)return;
        imported=parsed;manual=null;refresh();
        get('status').textContent='Đã nhập '+imported.size+' chuỗi cấp địa bàn. '+(!series?'Chưa có chuỗi cho nhóm đang xem.':'Đã cập nhật định giá.');
      }catch(e){get('status').textContent=e.message+' Chưa thay đổi dữ liệu.'}
    };
    get('clear').onclick=()=>{
      imported.clear();manual=null;get('series').value='';get('upload').value='';get('status').textContent='Đã trở về nguồn có sẵn.';refresh();
    };
    refresh();
  }
  return {render};
})();
