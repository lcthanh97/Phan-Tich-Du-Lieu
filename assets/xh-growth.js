(() => {
  'use strict';

  const el = id => document.getElementById('xh-' + id);
  const kinds = el('kind'), units = el('unit'), spans = el('span');
  const threshold = 2; // Percentage points, a descriptive convention.
  const fmt = (value, digits = 0) => value.toLocaleString('vi-VN', {maximumFractionDigits: digits});
  const sign = n => (n > 0 ? '+' : '') + fmt(n, 2);
  const pct = n => sign(n) + '%';
  const tone = n => n > 0 ? 'xh-up' : n < 0 ? 'xh-down' : '';
  const day = iso => iso.slice(8) + '/' + iso.slice(5, 7);
  const date = iso => day(iso) + '/' + iso.slice(0, 4);
  const month = iso => iso.slice(5, 7) + '/' + iso.slice(0, 4);
  const district = d => /^\d+$/.test(d) ? 'Quận ' + d : d;
  const province = p => p === 'Hồ Chí Minh' ? 'TP.HCM cũ' : p.replace(' - ', ' – ');
  const total = (points, [start, end]) =>
    points.slice(start, end + 1).reduce((sum, [n]) => sum + n, 0);
  const growth = (points, [a, b]) => 100 * (points[b][1] / points[a][1] - 1);
  const label = delta => delta > threshold ? ['fast', 'Bứt tốc']
    : delta < -threshold ? ['cool', 'Đang nguội'] : ['steady', 'Ổn định'];

  function rank(period, kind, metric) {
    const full = [0, period.periods.length - 1];
    return period.series[kind].map(({district: d, province: p, points}) => {
      const recent = growth(points, period.recent);
      const previous = growth(points, period.previous);
      return {
        name: district(d), region: province(p), points,
        full: growth(points, full), recent, previous, delta: recent - previous,
        n: total(points, full), recentN: total(points, period.recent),
        previousN: total(points, period.previous),
      };
    }).sort((a, b) => b[metric] - a[metric] || b.n - a.n || a.name.localeCompare(b.name, 'vi'));
  }

  function renderBars(rows, metric, windowText) {
    const top = rows.slice(0, 10);
    const values = top.map(row => row[metric]);
    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);
    const scale = 100 / (max - min || 1);
    const sample = metric === 'full' ? 'n' : 'recentN';
    el('chart-title').textContent = 'Top ' + top.length + ' khu vực theo mức tăng trưởng';
    el('chart-range').textContent = 'Đơn giá trung vị · ' + windowText;
    el('bars').style.setProperty('--xh-zero', (-min * scale) + '%');
    el('bars').innerHTML = top.map((r, i) => {
      const v = r[metric];
      const left = (Math.min(v, 0) - min) * scale;
      return `<li>
        <span class="xh-position">${i + 1}</span>
        <span class="xh-name">${r.name}<small>${r.region}</small></span>
        <span class="xh-track" aria-hidden="true"><i style="left:${left}%;width:${Math.abs(v) * scale}%"></i></span>
        <span class="xh-value ${tone(v)}">${pct(v)}<small>n = ${fmt(r[sample])}</small></span>
      </li>`;
    }).join('');
    const first = top[0];
    const rising = rows.filter(r => r[metric] > 0).length;
    el('conclusion').textContent = `${rising}/${rows.length} khu vực có đơn giá trung vị tăng. ` +
      `${first.name} (${first.region}) đứng đầu với ${pct(first[metric])} (n = ${fmt(first[sample])}).` +
      (kinds.value === 'all' ? ' Tỷ trọng từng loại hình có thể thay đổi giữa các kỳ.' : '');
  }

  function renderTable(rows, metric, labels) {
    el('table-title').textContent = 'Bảng xếp hạng · ' + rows.length + ' khu vực';
    for (const key of ['full', 'recent']) {
      const head = el(key + '-head');
      if (key === metric) head.setAttribute('aria-sort', 'descending');
      else head.removeAttribute('aria-sort');
    }
    el('rows').innerHTML = rows.map((r, i) => {
      const [style, tag] = label(r.delta);
      return `<tr>
        <td><button class="xh-place" type="button" aria-expanded="false" aria-controls="xh-detail-${i}">
          <span>${i + 1}. ${r.name}<small>${r.region}</small></span></button></td>
        <td data-xh-title="Toàn kỳ" class="${tone(r.full)}">${pct(r.full)}</td>
        <td data-xh-title="3 tháng gần nhất" class="${tone(r.recent)}">${pct(r.recent)}<small class="xh-count">n = ${fmt(r.recentN)}</small></td>
        <td data-xh-title="n toàn kỳ">${fmt(r.n)}</td>
        <td><span class="xh-tag xh-${style}">${tag}</span></td>
      </tr>
      <tr id="xh-detail-${i}" class="xh-detail" hidden><td colspan="5">
        <p>Giai đoạn trước <b>${pct(r.previous)}</b> (n = ${fmt(r.previousN)}) ·
          Gần nhất <b>${pct(r.recent)}</b> (n = ${fmt(r.recentN)}) ·
          Gia tốc <b>${sign(r.delta)} điểm %</b></p>
        <div class="xh-points">${r.points.map(([n, price], j) =>
          `<div>${labels[j]}<b>${fmt(price, 2)} tr/m²</b>n = ${fmt(n)}</div>`).join('')}</div>
      </td></tr>`;
    }).join('');
    el('rows').closest('.xh-scroll').scrollTop = 0;
  }

  function render(data) {
    const weekly = units.value === 'week';
    const unit = weekly ? 'tuần' : 'tháng';
    const period = data[units.value];
    const {periods, recent, previous} = period;
    const metric = spans.value;
    const labels = periods.map(([start, end]) => weekly ? day(start) + '–' + day(end) : month(start));
    const range = ([a, b]) => date(periods[a][0]) + ' – ' + date(periods[b][1]);
    const full = [0, periods.length - 1];
    const rows = rank(period, kinds.value, metric);
    const n = rows.reduce((a, r) => a + r.n, 0);
    el('scope').textContent = 'TP.HCM mở rộng · ' + range(full) + ' · ' + periods.length + ' ' + unit;
    el('status').classList.toggle('xh-empty', !rows.length);
    el('status').innerHTML = `<strong>${rows.length}/${data.districts} khu vực đủ mẫu</strong>
      <span>n = ${fmt(n)} tin toàn kỳ</span>
      <span>Đã ẩn ${data.districts - rows.length} khu thiếu mẫu (dưới ${data.minN} tin trong ít nhất một ${unit}).</span>`;
    el('results').hidden = !rows.length;
    el('windows').textContent = `Ba tháng gần nhất (${range(recent)}) so với ba tháng trước (${range(previous)}). ` +
      (weekly ? 'Chỉ lấy tuần trọn vẹn từ thứ Hai đến Chủ nhật trong mỗi khoảng. ' : '') +
      'Gia tốc bằng tăng trưởng ba tháng gần nhất trừ tăng trưởng ba tháng trước.';
    if (!rows.length) {
      el('bars').replaceChildren();
      el('rows').replaceChildren();
      el('status').append(weekly ? 'Hãy thử theo tháng hoặc đổi loại hình.' : 'Hãy thử đổi loại hình.');
      return;
    }
    renderBars(rows, metric, range(metric === 'full' ? full : recent));
    renderTable(rows, metric, labels);
  }

  el('rows').addEventListener('click', event => {
    const button = event.target.closest('.xh-place');
    if (!button) return;
    const detail = document.getElementById(button.getAttribute('aria-controls'));
    detail.hidden = !detail.hidden;
    button.setAttribute('aria-expanded', String(!detail.hidden));
  });
  const source = document.querySelector('script[src="assets/xh-growth-data.js"]');
  source.addEventListener('error', () => {
    el('scope').textContent = 'Không tải được assets/xh-growth-data.js. Hãy kiểm tra tệp dữ liệu xếp hạng.';
    el('status').hidden = true;
    for (const control of [kinds, units, spans]) control.disabled = true;
  });
  el('trends').addEventListener('xh-growth-data', ({detail: data}) => {
    el('source').textContent = `Tinix · ${date(data.first)} – ${date(data.last)} · ${fmt(data.total)} tin sau sàng lọc. ` +
      'Mỗi nhóm trùng nội dung, địa bàn, loại hình, diện tích và giá chỉ giữ lần đăng đầu tiên trong toàn kỳ.';
    el('labels').textContent = `Quy ước phân loại theo điểm phần trăm. Bứt tốc khi gia tốc trên +${threshold}, ` +
      `Đang nguội khi dưới −${threshold}, Ổn định trong khoảng từ −${threshold} đến +${threshold}.`;
    for (const control of [kinds, units, spans]) control.addEventListener('change', () => render(data));
    render(data);
  }, {once: true});
})();
