(() => {
  'use strict';

  const root = document.getElementById('xh-trends');
  const el = id => document.getElementById('xh-op-' + id);
  const kind = document.getElementById('xh-kind');
  const unit = document.getElementById('xh-unit');
  const factors = ['Động lực giá', 'Giá so với lân cận', 'Mật độ tiện ích', 'Chỉ báo ngập', 'Thanh khoản'];
  const presets = {home: [15, 30, 35, 20, 15], invest: [40, 30, 15, 15, 30]};
  const fmt = (v, digits = 0) => v.toLocaleString('vi-VN', {maximumFractionDigits: digits});
  const point = v => v.toLocaleString('vi-VN', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const pct = n => fmt(n, 2) + '%';
  const name = d => /^\d+$/.test(d) ? 'Quận ' + d : d;
  const region = p => p === 'Hồ Chí Minh' ? 'TP.HCM cũ' : p.replace(' - ', ' – ');
  const sum = items => items.reduce((a, b) => a + b, 0);
  const median = items => {
    const sorted = [...items].sort((a, b) => a - b);
    const i = Math.floor(items.length / 2);
    return items.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
  };
  const sales = new Map();
  let data, context, rows, picked, filterKey;
  let mode = 'home';
  let weights = [...presets[mode]];

  // A fixed base for each indicator keeps its score stable when the user changes weights.
  function percentile(value, base, reverse) {
    if (value === null || base.length < 2) return null;
    const below = base.filter(v => v < value).length;
    const tied = base.filter(v => v === value).length;
    const p = 100 * (below + (tied - 1) / 2) / (base.length - 1);
    return reverse ? 100 - p : p;
  }

  function indicators(period, entries) {
    const index = new Map(entries.map(e => [e.district, e]));
    const [start, end] = period.recent;
    const list = entries.map(e => {
      const d = e.district;
      const geo = context.geo[d];
      const neighbors = geo.neighbors.map(key => index.get(key)).filter(Boolean);
      const final = e.points.at(-1)[1];
      const price = neighbors.length ? median(neighbors.map(r => r.points.at(-1)[1])) : null;
      const [named, matched] = context.flood[unit.value][kind.value][d] || [0, 0];
      const places = sum(Object.values(geo.counts));
      const sale = sales.get(filterKey)?.get(d);
      const raw = [
        100 * (e.points[end][1] / e.points[start][1] - 1),
        price === null ? null : 100 * (1 - final / price),
        places > 0 ? places / geo.area : null,
        named >= data.minN && matched > 0 ? 100 * matched / named : null,
        sale ? 100 * sale.sold / sale.offered : null,
      ];
      return {
        d, title: name(d), region: region(e.province), n: sum(e.points.map(p => p[0])),
        geo, neighbors, price, final, raw, sale, places, named, matched,
        recentN: sum(e.points.slice(start, end + 1).map(p => p[0])),
        lastN: e.points.at(-1)[0],
      };
    });
    const bases = factors.map((_, i) => list.map(r => r.raw[i]).filter(v => v !== null));
    for (const r of list) {
      r.points = r.raw.map((v, i) => i === 4 ? v : percentile(v, bases[i], i === 3));
      r.missing = [
        'Động lực giá', 'Không có khu giáp ranh đủ mẫu', 'Thiếu điểm tiện ích',
        !context.flood[unit.value][kind.value][r.d] ? 'Ngoài danh mục ngập' :
          r.named < data.minN ? 'Thiếu tin có tên đường' : 'Chưa khớp đường cảnh báo ngập',
        'Thiếu số liệu bán trong 90 ngày',
      ].map((reason, i) => i < 4 && r.raw[i] !== null && bases[i].length < 2
        ? factors[i] + ' cần ít nhất hai khu để so sánh' : reason);
    }
    return list;
  }

  function detail(r, w, total) {
    const {d, geo, raw, points} = r;
    const c = geo.counts;
    const flood = FLOOD.entries.filter(item => item[0] === d);
    const descriptions = [
      pct(raw[0]) + ' trong 3 tháng cuối · n = ' + fmt(r.recentN),
      r.price === null ? r.missing[1] :
        `${fmt(r.final, 2)} triệu/m² (n = ${fmt(r.lastN)}) so với ${fmt(r.price, 2)} triệu/m² của ${r.neighbors.length} khu giáp ranh. ` +
          (Math.abs(raw[1]) < 0.005 ? 'Gần bằng nhau.' : (raw[1] > 0 ? 'Thấp hơn ' : 'Cao hơn ') + pct(Math.abs(raw[1])) + '.'),
      `${fmt(r.places)} điểm trên ${fmt(geo.area, 2)} km² · ${fmt(raw[2] || 0, 3)} điểm/km². ` +
        `${c.s} trường, ${c.m} chợ, ${c.c} UBND và ${c.h} cơ sở y tế.`,
      raw[3] === null ? r.missing[3] + '. Chưa thể kết luận an toàn.' :
        `${fmt(r.matched)}/${fmt(r.named)} tin có tên đường trùng danh mục (${pct(raw[3])}). ` +
        `Tin có tên đường chiếm ${pct(100 * r.named / r.n)} mẫu. Không xác định ngập tại từng căn.`,
      r.sale ? `${fmt(r.sale.sold)}/${fmt(r.sale.offered)} tài sản bán trong 90 ngày (${pct(raw[4])}) · CSV tự nhập.` :
        'Không có kết quả bán được xác minh. Đã loại khỏi công thức.',
    ];
    const more = [
      '',
      r.neighbors.length ? `<details><summary>Giá khu giáp ranh ở kỳ cuối</summary><ul>${r.neighbors.map(n =>
        `<li>${name(n.district)} · ${region(n.province)} · ${fmt(n.points.at(-1)[1], 2)} triệu/m² (n = ${fmt(n.points.at(-1)[0])})</li>`).join('')}</ul></details>` : '',
      '',
      flood.length ? `<details><summary>${flood.length} mục cảnh báo tại địa bàn</summary><ul>${flood.map(item => {
        const [source, date, link] = FLOOD.sources[item[4]];
        return `<li>${item[2].split('|').join(', ')} · ${item[1]} · <a href="${link}" target="_blank" rel="noopener">${source} (${date})</a></li>`;
      }).join('')}</ul></details>` : '',
      '',
    ];
    const formula = points.map((p, i) => w[i] ? point(p) + ' × ' + w[i] : null).filter(Boolean);
    el('detail').innerHTML = `<div class="xh-op-title">
        <div><h3>${r.title}</h3><small>${r.region} · n = ${fmt(r.n)}</small></div>
        <div class="xh-op-score">${point(r.score)}<span> / 100</span></div>
      </div>
      ${factors.map((label, i) => `<div class="xh-op-factor">
        <div><strong>${label}</strong><b>${w[i] ? point(points[i]) + ' × ' + pct(100 * w[i] / total) : 'Không tính'}</b></div>
        ${w[i] ? `<div class="xh-op-track"><i style="width:${points[i]}%"></i></div>` : ''}
        <p>${descriptions[i]}</p>${more[i]}</div>`).join('')}
      <div class="xh-op-math">(${formula.join(' + ')}) / ${total} ≈ <strong>${point(r.score)}</strong><br>Điểm hiển thị được làm tròn sau khi tính.</div>`;
  }

  function render() {
    const hasSales = sales.has(filterKey);
    const w = weights.map((v, i) => i === 4 && !hasSales ? 0 : v);
    const total = sum(w);
    const active = w.filter(Boolean).length;
    for (const id of Object.keys(presets)) el(id).setAttribute('aria-pressed', String(mode === id));
    factors.forEach((_, i) => {
      const control = el('weight-' + i);
      control.disabled = i === 4 && !hasSales;
      control.value = w[i];
      el('out-' + i).textContent = control.disabled ? 'Thiếu dữ liệu' : `${w[i]} · ${pct(total ? 100 * w[i] / total : 0)}`;
    });
    el('formula').textContent = total
      ? `Điểm = tổng (điểm thành phần × trọng số) / ${total}. Tỷ lệ % là trọng số sau khi chuẩn hóa.`
      : 'Tổng trọng số bằng 0. Hãy tăng ít nhất một trọng số.';
    el('note').textContent = (hasSales ? 'Có dữ liệu thanh khoản tự nhập. ' : 'Chưa có kết quả bán để tính thanh khoản. ') +
      'Chỉ báo ngập dựa trên tên đường trùng danh mục, không đo xác suất ngập. Giá rao 2025 kết hợp tiện ích và danh mục ngập cập nhật năm 2026.';
    const ranked = [], excluded = [];
    for (const r of rows) {
      const missing = r.missing.filter((_, i) => w[i] && r.points[i] === null);
      if (missing.length) excluded.push({r, missing});
      else if (total) {
        r.score = sum(r.points.map((p, i) => w[i] ? p * w[i] : 0)) / total;
        ranked.push(r);
      }
    }
    ranked.sort((a, b) => b.score - a.score || b.n - a.n || a.title.localeCompare(b.title, 'vi'));
    el('coverage').textContent = `Xếp hạng ${ranked.length}/${rows.length} khu đủ mẫu giá · ${active}/5 tiêu chí đang tính.`;
    el('subset').textContent = excluded.length ? `Có ${excluded.length} khu thiếu dữ liệu cho tiêu chí đang bật.` : '';
    el('total').textContent = ranked.length + ' khu';
    el('missing').hidden = !excluded.length;
    el('missing-title').textContent = `Vì sao ${excluded.length} khu chưa được chấm điểm?`;
    el('unrated').innerHTML = excluded.map(({r, missing}) =>
      `<p><b>${r.title}</b> · ${r.region} · n = ${fmt(r.n)}<br>${missing.join(' · ')}</p>`).join('');
    const selected = ranked.find(r => r.d === picked) || ranked[0];
    picked = selected?.d;
    el('list').innerHTML = ranked.map((r, i) =>
      `<button type="button" class="xh-op-row" data-xh-id="${r.d}" aria-controls="xh-op-detail" aria-pressed="${r === selected}">
        <span>${i+1}</span><span>${r.title}<small>${r.region} · n = ${fmt(r.n)}</small></span><b>${point(r.score)}</b></button>`).join('');
    if (!selected) {
      el('list').innerHTML = '<p class="xh-op-hint">Chưa có thứ hạng.</p>';
      el('detail').innerHTML = '<h3>Chưa thể tính điểm</h3><p>' + (!total ? 'Hãy tăng trọng số hoặc bấm Đặt lại.' :
        !rows.length ? 'Hãy đổi loại hình hoặc chuyển sang tháng.' :
          'Không đủ dữ liệu chung. Hãy kiểm tra danh sách khu thiếu dữ liệu hoặc đặt tiêu chí bị thiếu về 0.') + '</p>';
      return;
    }
    detail(selected, w, total);
    el('list').onclick = event => {
      const button = event.target.closest('.xh-op-row');
      if (!button) return;
      picked = button.dataset.xhId;
      for (const item of el('list').querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === button));
      detail(ranked.find(r => r.d === picked), w, total);
      if (window.matchMedia('(max-width: 1060px)').matches) {
        el('detail').focus({preventScroll: true});
        el('detail').scrollIntoView({block: 'start'});
      }
    };
  }

  const header = 'district,kind,from,to,offered,sold90';
  function loadFilter() {
    const period = data[unit.value];
    const entries = period.series[kind.value];
    filterKey = [kind.value, period.periods[0][0], period.periods.at(-1)[1]].join(',');
    rows = indicators(period, entries);
    el('feedback').textContent = sales.has(filterKey) ? `Đã nhập ${sales.get(filterKey).size} khu cho bộ lọc này.` : '';
    el('clear').disabled = !sales.has(filterKey);
    el('download').disabled = !entries.length;
    el('list').scrollTop = 0;
    picked = null;
    render();
  }

  function parseSales(raw) {
    const lines = raw.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
    const separator = lines[0].includes(';') ? ';' : ',';
    const fields = line => line.split(separator).map(s => s.trim());
    if (fields(lines.shift()).join(',') !== header) throw new Error('Sai tiêu đề. Hãy tải mẫu theo bộ lọc.');
    const map = new Map(), seen = new Set();
    lines.forEach((line, i) => {
      if (!line.trim()) return;
      const [district, type, from, to, offered, sold, ...extra] = fields(line);
      const row = rows.find(r => r.title === district);
      const error = message => { throw new Error('Dòng ' + (i + 2) + ' · ' + message); };
      if (!row || extra.length || sold === undefined || [type, from, to].join(',') !== filterKey) error('Sai địa bàn, số cột, loại hình hoặc thời gian.');
      if (seen.has(row.d)) error('Địa bàn lặp lại.');
      seen.add(row.d);
      if (!offered && !sold) return;
      if (![offered, sold].every(s => /^\d+$/.test(s) && Number.isSafeInteger(+s)) ||
          +offered < data.minN || +sold > +offered) error('Cần hai số nguyên không âm, offered ≥ 30 và sold90 ≤ offered.');
      map.set(row.d, {offered: +offered, sold: +sold});
    });
    if (!map.size) throw new Error('Chưa có dòng nào chứa kết quả bán.');
    return map;
  }

  function init() {
    if (!context || !data) return;
    if (data.first !== context.first || data.last !== context.last || data.total !== context.total ||
        context.checked !== FLOOD.checked || context.osm !== PLACES.date) {
      el('coverage').textContent = 'Các bộ dữ liệu không cùng phiên bản. Cần tạo lại dữ liệu cơ hội.';
      return;
    }
    el('dates').textContent = `Nguồn giá Tinix từ ${data.first} đến ${data.last}. Tiện ích OSM ngày ${context.osm}. Danh mục ngập cập nhật ${context.checked}. Đây là các nguồn khác thời điểm, không mô tả đầy đủ điều kiện của năm rao bán.`;
    el('weights').innerHTML = factors.map((label, i) =>
      `<label class="xh-op-control"><span class="xh-op-metric">${label}<output id="xh-op-out-${i}" for="xh-op-weight-${i}"></output></span>
        <input type="range" min="0" max="100" step="1" id="xh-op-weight-${i}" aria-label="${label}"></label>`).join('');
    factors.forEach((_, i) => {
      el('weight-' + i).addEventListener('input', event => {
        weights[i] = Number(event.target.value);
        render();
      });
    });
    function applyPreset(key) {
      mode = key;
      weights = [...presets[key]];
      picked = null;
      el('list').scrollTop = 0;
      render();
    }
    for (const key of Object.keys(presets)) el(key).onclick = () => applyPreset(key);
    el('reset').onclick = () => applyPreset(mode);
    el('open').onclick = () => {
      el('import').open = true;
      el('import').scrollIntoView({block: 'start'});
      el('download').focus({preventScroll: true});
    };
    el('download').onclick = () => {
      const csv = [header, ...rows.map(r => [r.title, filterKey, '', ''].join(','))].join('\r\n');
      const url = URL.createObjectURL(new Blob(['\uFEFF', csv], {type:'text/csv;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'thanh-khoan-' + filterKey.replaceAll(',', '-') + '.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    el('file').onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      const selectedKey = filterKey;
      event.target.value = '';
      try {
        if (file.size > 1000000) throw new Error('Tệp quá lớn. Chỉ nhập bảng tổng hợp dưới 1 MB.');
        const text = await file.text();
        if (filterKey !== selectedKey) throw new Error('Bộ lọc đã thay đổi. Hãy chọn lại tệp.');
        const result = parseSales(text);
        sales.set(filterKey, result);
        loadFilter();
      } catch (error) {
        el('feedback').textContent = error.message + ' Chưa thay đổi dữ liệu.';
      }
    };
    el('clear').onclick = () => {
      sales.delete(filterKey);
      loadFilter();
      el('feedback').textContent = 'Đã bỏ dữ liệu nhập cho bộ lọc này.';
    };
    for (const input of [kind, unit]) input.addEventListener('change', loadFilter);
    loadFilter();
  }

  root.addEventListener('xh-opportunity-data', e => { context = e.detail; init(); }, {once:true});
  root.addEventListener('xh-growth-data', e => { data = e.detail; init(); }, {once:true});
  for (const src of ['xh-growth-data', 'xh-opportunity-data']) {
    document.querySelector('script[src="assets/' + src + '.js"]').addEventListener('error', () => {
      el('coverage').textContent = 'Không đọc được dữ liệu. Kiểm tra assets/' + src + '.js.';
    });
  }
})();
