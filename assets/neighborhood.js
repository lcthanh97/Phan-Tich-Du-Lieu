const Neighborhood=(()=>{
  // Viewport hints only, never used as a property's position.
  const view={
    '1':[10.78,106.7],'3':[10.785,106.68],'4':[10.76,106.705],'5':[10.755,106.666],'6':[10.747,106.637],'7':[10.735,106.727],'8':[10.735,106.66],'10':[10.772,106.667],'11':[10.766,106.647],'12':[10.865,106.657],
    'Bà Rịa':[10.5,107.17],'Bàu Bàng':[11.25,106.63],'Bình Chánh':[10.69,106.59],'Bình Thạnh':[10.81,106.708],'Bình Tân':[10.77,106.6],'Bắc Tân Uyên':[11.15,106.86],'Bến Cát':[11.15,106.6],'Châu Đức':[10.65,107.25],'Côn Đảo':[8.683,106.61],'Cần Giờ':[10.41,106.96],'Củ Chi':[10.973,106.494],'Dĩ An':[10.906,106.77],'Dầu Tiếng':[11.28,106.36],'Gò Vấp':[10.84,106.666],'Hóc Môn':[10.89,106.59],'Long Đất':[10.48,107.26],'Nhà Bè':[10.675,106.74],'Phú Giáo':[11.298,106.8],'Phú Mỹ':[10.59,107.055],'Phú Nhuận':[10.8,106.68],'Thuận An':[10.93,106.71],'Thủ Dầu Một':[10.99,106.66],'Thủ Đức':[10.828,106.76],'Tân Bình':[10.805,106.65],'Tân Phú':[10.79,106.625],'Tân Uyên':[11.05,106.8],'Vũng Tàu':[10.35,107.085],'Xuyên Mộc':[10.54,107.4]
  };
  const news=[
    ["Hóc Môn","08/12/2026","Y tế","Dịch vụ khám chữa bệnh tại Bệnh viện Đa khoa khu vực Hóc Môn","Tuổi Trẻ","https://tuoitre.vn/benh-vien-da-khoa-khu-vuc-hoc-mon-se-tao-dung-niem-tin-thay-vi-dat-van-de-giu-chan-nguoi-benh-100261208094323683.htm"],
    ["Thủ Đức|Bình Thạnh","29/11/2026","Đô thị","Cây xanh trên trục Điện Biên Phủ – Võ Nguyên Giáp đến ngã tư Thủ Đức","Tuổi Trẻ","https://tuoitre.vn/tphcm-phu-xanh-rop-sac-hoa-duong-dien-bien-phu-vo-nguyen-giap-den-nga-tu-thu-duc-100261129235426808.htm"],
    ["Bình Chánh","19/11/2026","Giao thông","Tiến độ bàn giao mặt bằng để mở rộng Quốc lộ 1 qua Bình Chánh","Tuổi Trẻ","https://tuoitre.vn/du-an-mo-rong-quoc-lo-1-qua-binh-chanh-795-truong-hop-da-ban-giao-mat-bang-trong-100261119190044254.htm"],
    ["Dĩ An","26/10/2026","Dân cư","Áp lực phục vụ dân số đông của phường Dĩ An","Tuổi Trẻ","https://tuoitre.vn/phuong-di-an-dong-dan-nhat-tphcm-kien-nghi-duoc-tang-bien-che-100261026130808635.htm"],
    ["Củ Chi|Hóc Môn|12","01/10/2026","Giao thông","Kế hoạch triển khai dự án Quốc lộ 22 ở cửa ngõ Tây Bắc","Tuổi Trẻ","https://tuoitre.vn/tphcm-du-kien-khoi-cong-quoc-lo-22-nut-giao-go-cong-trong-quy-4-2026-100261001175436042.htm"],
    ["Nhà Bè|Cần Giờ","13/09/2026","Giao thông","Tiến độ dự án cầu Cần Giờ thay phà Bình Khánh","Tuổi Trẻ","https://tuoitre.vn/du-an-cau-can-gio-thay-pha-binh-khanh-do-masterise-lam-nha-dau-tu-tien-do-ra-sao-100260913110614374.htm"],
    ["Củ Chi","25/08/2026","Dân cư","Người dân đường 95, xã Củ Chi có thể gửi phản ánh qua mã QR","SGGP","https://www.sggp.org.vn/xa-cu-chi-ra-mat-tuyen-duong-40-nguoi-dan-phan-anh-qua-ma-qr-post868694.html"],
    ["Bình Tân","21/08/2026","Dân cư","Phường Bình Tân lấy ý kiến về địa giới và quy mô dân cư","Tuổi Trẻ","https://tuoitre.vn/phuong-binh-tan-tphcm-100-thong-nhat-chua-can-sap-nhap-voi-don-vi-giap-ranh-100260821181511666.htm"],
    ["Hóc Môn|Bình Chánh","27/07/2026","An ninh","Camera tại Bà Điểm, Hóc Môn và Vĩnh Lộc được sử dụng ra sao?","SGGP","https://www.sggp.org.vn/camera-giu-binh-yen-tu-co-so-post864161.html"],
    ["Dĩ An|Thủ Đức|Thuận An","10/07/2026","Giáo dục","Nhu cầu trường lớp ở Dĩ An, Đông Hòa, An Phú, Bình Hòa, Tam Bình và Linh Xuân","Tuổi Trẻ","https://tuoitre.vn/thieu-truong-lop-cac-phuong-dong-dan-tphcm-de-xuat-xay-dung-them-truong-100260710181520243.htm"],
    ["Nhà Bè","01/04/2026","Hạ tầng","Sáu dự án giao thông Nhà Bè đề nghị ưu tiên đầu tư","Tuổi Trẻ","https://tuoitre.vn/chi-tiet-6-du-an-giao-thong-nha-be-de-xuat-tp-hcm-uu-tien-xay-dung-20260401150236325.htm"],
    ["Bà Rịa|Vũng Tàu|Phú Mỹ","30/03/2026","Giao thông","Dự án metro kết nối Vũng Tàu, Bà Rịa và Phú Mỹ","Tuổi Trẻ","https://tuoitre.vn/tp-hcm-giao-nhiem-vu-chu-dau-tu-metro-vung-tau-ba-ria-phu-my-20260330141251815.htm"],
    ["7","03/02/2026","Hạ tầng","Mở rộng hẻm 672 Huỳnh Tấn Phát tại phường Tân Mỹ","Pháp Luật TP.HCM","https://tuoitre.vn/plo/phuong-tan-my-nang-cap-hem-tu-16m-len-4m-109894311.htm"],
    ["7","23/06/2025","Giao thông","Phản hồi về mặt đường quanh hầm chui Nguyễn Văn Linh","Người Lao Động","https://tuoitre.vn/nld/ban-giao-thong-phan-hoi-duong-hu-quanh-ham-chui-nguyen-van-linh-196250623124647956.htm"],
    ["Bến Cát|Tân Uyên|Bắc Tân Uyên","18/06/2025","Hạ tầng","Khởi công đoạn Vành đai 4 từ cầu Thủ Biên tới sông Sài Gòn","Người Lao Động","https://tuoitre.vn/nld/chinh-thuc-khoi-cong-duong-vanh-dai-4-tp-hcm-doan-qua-binh-duong-196250618144356793.htm"]
  ];

  const groups={s:['Trường học','#156f68'],m:['Chợ','#ae5910'],c:['UBND','#634ab0'],h:['Y tế','#b23e5b']};
  const rad=Math.PI/180;
  function distance([a,b],[c,d]){
    const q=Math.sin((c-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2;
    return 12742000*Math.asin(Math.sqrt(Math.min(1,q)));
  }
  const location=p=>[p[2],p[3]];
  function nearby(data,pos,r,A){
    const [x,y,u,v]=data.bounds;
    if(pos[0]-r/110000<x||pos[0]+r/110000>u||pos[1]-r/108000<y||pos[1]+r/108000>v)return null;
    const list=[];
    for(const p of data.points){
      if(!groups[p[0]]||Math.abs(pos[0]-p[2])>.03||Math.abs(pos[1]-p[3])>.03)continue;
      const meters=distance(pos,location(p));
      if(meters<=r)list.push({p,meters,key:A.norm(p[1]).replace(/[^a-z0-9]/g,'')});
    }
    const kept=[];
    for(const a of list.sort((a,b)=>a.meters-b.meters)){
      if(!kept.some(b=>a.p[0]===b.p[0]&&a.key===b.key&&distance(location(a.p),location(b.p))<120))kept.push(a);
    }
    return kept;
  }
  const osm=p=>'https://www.openstreetmap.org/'+(p[4][0]==='n'?'node/':'way/')+p[4].slice(1);
  function articles(root,d,place,A,link,esc){
    const label=A.label(d),subject=[place,label].filter(Boolean).join(' · ');
    const sources=news.filter(a=>a[0].split('|').includes(d));
    if(/^\d+$/.test(d)||['Củ Chi','Thủ Đức','Bình Chánh','Bình Tân','Hóc Môn','Bình Thạnh','Cần Giờ','Phú Nhuận','Nhà Bè','Tân Phú','Tân Bình','Gò Vấp'].includes(d)){
      sources.push(['','10/05/2025','Dân cư · TP.HCM trước mở rộng','Tra dân số và diện tích theo đề án 102 phường, xã năm 2025','Thanh Niên','https://thanhnien.vn/tphcm-tong-hop-dan-so-dien-tich-va-tru-so-lam-viec-102-phuong-xa-moi-185250510110014626.htm']);
    }
    const key=[place?'"'+place+'"':'','"'+label+'"','TP.HCM'].filter(Boolean).join(' ');
    const official='https://tphcm.chinhphu.vn/danh-sach-chinh-thuc-168-phuong-xa-cua-tphcm-sau-sap-xep-101250617000144317.htm';
    const search=(q,name)=>link('https://news.google.com/search?q='+encodeURIComponent(key+' '+q+' when:180d')+'&hl=vi&gl=VN&ceid=VN:vi',name);
    root.innerHTML='<h4>Đọc thêm về '+esc(label)+'</h4>'+
      (sources.length?'<p>Bài chọn lọc theo địa bàn cũ. Một sự việc riêng lẻ không phản ánh mức độ an toàn của cả khu vực.</p>':'')+
      sources.map(([,day,topic,title,publisher,url])=>'<div class="news-row"><small>'+esc(topic)+' · '+esc(publisher)+' · '+day+'</small>'+link(url,title)+'</div>').join('')+
      '<p>'+link(official+'#:~:text='+encodeURIComponent(label),'Đối chiếu tên phường, xã sau sắp xếp năm 2025 · Cổng Thông tin Chính phủ')+'</p>'+
      '<p>Tìm trên Google Tin tức trong 180 ngày qua cho <b>'+esc(subject)+'</b></p><div class="look-links">'+[search('','Tất cả tin'),search('dân số OR dân cư','Dân cư'),search('an ninh trật tự','An ninh'),search('giao thông','Giao thông'),search('trường học','Giáo dục')].join('')+'</div><div id="near-news"></div>';
  }
  let loading;
  function leaflet(){
    if(window.L)return Promise.resolve(window.L);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const url='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';
      const css=document.createElement('link'),js=document.createElement('script');
      css.rel='stylesheet';css.href=url+'leaflet.css';js.src=url+'leaflet.js';
      js.onload=()=>resolve(window.L);js.onerror=()=>{loading=null;reject()};
      document.head.append(css,js);
    });
    return loading;
  }
  let previousMap;
  function render(root,{d,place,A,data,esc,link,num}){
    previousMap?.remove();previousMap=null;
    const center=view[d],get=id=>root.querySelector('#near-'+id);
    const tag=p=>p[0]==='a'?'Số nhà':p[0]==='r'?'Đoạn đường':groups[p[0]]?.[0]||'Mốc';
    let selected,map,layer;
    const bounds=data.bounds;
    let index;
    const matches=(query,limit)=>{
      const word=A.roadKey(query.replace(/^(\d[\w\/. -]*)\s+đường\s+/i,'$1 '));
      if(word.length<2)return [];
      index??=data.points.filter(p=>Math.abs(p[2]-center[0])<.36&&Math.abs(p[3]-center[1])<.36)
        .map(p=>({p,key:A.roadKey(p[1]),dist:distance(center,location(p))}));
      return index.filter(v=>v.p[0]==='a'?v.key===word:v.key.includes(word)).sort((a,b)=>Number(b.key===word)-Number(a.key===word)||a.dist-b.dist).slice(0,limit).map(a=>a.p);
    };
    root.innerHTML='<div class="buy-info-top"><h4>Tiện ích quanh điểm chọn</h4><label>Bán kính <select id="near-radius"><option value="500">500 m</option><option selected value="1000">1 km</option><option value="2000">2 km</option><option value="3000">3 km</option></select></label></div>'+
      '<p>Tin rao thiếu tọa độ chính xác. Chọn mốc gần nhà, dán vĩ độ và kinh độ hoặc bấm lên bản đồ. Mốc có thể nằm ngoài '+esc(A.label(d))+' hoặc trùng tên, hãy kiểm tra vị trí.</p>'+
      '<form id="near-form"><input id="near-input" aria-label="Địa chỉ, đường, dự án, mốc hoặc tọa độ" placeholder="Số nhà và đường, mốc hoặc tọa độ" maxlength="150" value="'+esc(place)+'"><button>Tìm điểm</button><button type="button" id="near-open">Mở bản đồ</button></form>'+
      '<div id="near-hits"></div><div id="near-map" hidden></div><p id="near-status" role="status"></p><div id="near-answer" aria-live="polite"></div>'+
      '<small>'+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors · ODbL')+' · '+link(bounds[0]<10?'https://download.geofabrik.de/asia/vietnam.html':'https://download.bbbike.org/osm/bbbike/Saigon/','Bản trích xuất '+data.date)+' · Chỉ đếm địa điểm có tên. Trường gồm cả mầm non. Y tế gồm bệnh viện và phòng khám. Tên UBND có thể theo địa giới cũ. Bản đồ nền cần internet.</small>';
    function display(pos,name,topic=''){
      selected={pos,name,topic};
      const more=document.getElementById('near-news');
      if(more)more.innerHTML=topic?link('https://news.google.com/search?q='+encodeURIComponent('"'+topic+'" TP.HCM when:180d')+'&hl=vi&gl=VN&ceid=VN:vi','Tìm bài gần đây về '+topic):'';
      const r=+get('radius').value,items=nearby(data,pos,r,A);
      if(map){
        layer.clearLayers();
        window.L.circle(pos,{radius:r,color:'#126e74',weight:1,fillOpacity:.06}).addTo(layer);
        window.L.circleMarker(pos,{radius:7,fillColor:'#102d48',fillOpacity:1,color:'white'}).addTo(layer);
        map.fitBounds(window.L.latLng(pos).toBounds(2*r),{padding:[8,8],animate:false});
      }
      const head='<p><b>'+esc(name)+'</b> · '+link('https://www.openstreetmap.org/?mlat='+pos[0]+'&mlon='+pos[1]+'#map=17/'+pos.join('/'),pos.join(', '))+'</p>';
      if(!items){
        get('answer').innerHTML=head+'<p>Phạm vi này vượt ranh giới bản trích xuất. Chọn bán kính nhỏ hơn hoặc đổi điểm.</p>';return;
      }
      const fmt=m=>m<1000?num(Math.round(m))+' m':num(m/1000,2)+' km';
      const cards=[],details=[];
      for(const [k,[title,color]] of Object.entries(groups)){
        const sub=items.filter(v=>v.p[0]===k);
        cards.push('<div style="border-color:'+color+'">'+title+'<b>'+sub.length+'</b><small>'+(sub.length?'Gần nhất '+fmt(sub[0].meters):'Chưa ghi nhận')+'</small></div>');
        if(!sub.length)continue;
        details.push('<details><summary>'+title+' · '+sub.length+'</summary>'+sub.map(({p,meters})=>{
          if(map)window.L.circleMarker(location(p),{radius:5,weight:1,color:'white',fillColor:color,fillOpacity:1}).bindTooltip(esc(p[1])+' · '+fmt(meters)).addTo(layer);
          return '<div class="near-item">'+link(osm(p),p[1])+'<span>'+fmt(meters)+'</span></div>';
        }).join('')+'</details>');
      }
      get('answer').innerHTML=head+'<div class="near-cards">'+cards.join('')+'</div><p>Trong '+fmt(r)+' theo đường chim bay. Khoảng cách tính tới điểm hoặc tâm khung bao trên bản đồ. Dữ liệu có thể thiếu hoặc trùng, số 0 chỉ nghĩa là chưa ghi nhận.</p>'+details.join('');
    }
    function suggest(){
      const query=get('input').value.trim();
      const coords=query.match(/^(\d{1,2}\.\d+)[,\s]+(\d{3}\.\d+)$/);
      if(coords){
        get('hits').replaceChildren();display([+coords[1],+coords[2]],'Tọa độ đã nhập');return;
      }
      const points=query?matches(query,7):data.points.filter(p=>p[0]==='m'&&distance(center,location(p))<6000)
        .sort((a,b)=>distance(center,location(a))-distance(center,location(b))).slice(0,3);
      get('hits').innerHTML=points.length?'<p>'+(query?'Chọn đúng mốc để bắt đầu tính':'Một số chợ quanh trung tâm bản đồ để thử')+'</p>'+points.map((p,i)=>'<button type="button" data-p="'+i+'">'+esc(p[1])+'<small>'+tag(p)+' · '+location(p).join(', ')+'</small></button>').join(''):'<p>Chưa khớp tên mốc. Thử bỏ số nhà, nhập tọa độ dạng 10.7765, 106.7009 hoặc mở bản đồ.</p>';
      get('hits').querySelectorAll('button').forEach(b=>b.onclick=()=>{
        const p=points[+b.dataset.p];get('hits').replaceChildren();get('input').value=p[1];display(location(p),p[1],p[0]==='a'?'':p[1]);
      });
    }
    get('form').onsubmit=e=>{e.preventDefault();suggest()};
    get('input').oninput=()=>{selected=null;layer?.clearLayers();get('answer').replaceChildren();get('hits').replaceChildren();document.getElementById('near-news')?.replaceChildren()};
    get('radius').onchange=()=>{if(selected)display(selected.pos,selected.name,selected.topic)};
    get('open').onclick=async()=>{
      get('open').disabled=true;
      get('status').textContent='Đang tải bản đồ…';
      try{
        const L=await leaflet();
        if(!root.isConnected)return;
        get('map').hidden=false;
        map=previousMap=L.map(get('map'),{scrollWheelZoom:false}).setView(selected?.pos||center,13);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).on('tileerror',()=>{get('status').textContent='Một số ô bản đồ chưa tải được. Bạn vẫn có thể tìm theo tên hoặc tọa độ.'}).addTo(map);
        layer=L.layerGroup().addTo(map);
        map.on('click',({latlng})=>{
          const pos=[+latlng.lat.toFixed(6),+latlng.lng.toFixed(6)];
          get('hits').replaceChildren();get('input').value=pos.join(', ');display(pos,'Điểm trên bản đồ');
        });
        get('status').textContent='Bấm vào vị trí cần khảo sát. Điểm này chỉ dùng để tính tiện ích.';
        get('open').hidden=true;
        if(selected)display(selected.pos,selected.name,selected.topic);
      }catch{get('open').disabled=false;get('status').textContent='Không tải được bản đồ. Tra theo mốc hoặc tọa độ vẫn hoạt động ngoại tuyến.'}
    };
    if(place||data.bounds[0]<10)suggest();
  }
  return {render,articles,nearby,view,distance,news};
})();
if(typeof module!=='undefined')module.exports=Neighborhood;
