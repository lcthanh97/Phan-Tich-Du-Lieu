(() => {
  'use strict';
  const el = id => document.getElementById('xh-' + id);
  const titles = {A: 'Tăng đều, dễ đoán', B: 'Tăng nhưng giật cục', C: 'Khó đoán'};
  const keys = Object.keys(titles);
  const fmt = (x, digits = 0) => x.toLocaleString('vi-VN', {maximumFractionDigits: digits});
  const fixed = (x, d) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const signed = x => (x > 0 ? '+' : '') + fixed(x, 2) + '%';
  const rate = b => Math.expm1(b) * 100;
  const sum = values => values.reduce((a, b) => a + b, 0);
  const day = iso => iso.slice(8) + '/' + iso.slice(5, 7);

  function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  // Least squares on ln(index). The residual dispersion uses all observed periods.
  function fit(index) {
    const y = index.map(Math.log);
    const center = (y.length - 1) / 2;
    const meanLog = sum(y) / y.length;
    const slope = sum(y.map((v, i) => (i - center) * (v - meanLog))) /
      sum(y.map((_, i) => (i - center) ** 2));
    const fitted = y.map((_, i) => meanLog + slope * (i - center));
    const residuals = y.map((v, i) => v - fitted[i]);
    const offset = sum(residuals) / y.length;
    const sd = 100 * Math.sqrt(sum(residuals.map(r => (r - offset) ** 2)) / y.length);
    return {slope, sd, trend: fitted.map(Math.exp)};
  }

  function analyse(entries) {
    const rows = entries.map(({district, province, points}) => {
      const index = points.map(([, price]) => 100 * price / points[0][1]);
      const {slope, sd} = fit(index);
      return {
        name: /^\d+$/.test(district) ? 'Quận ' + district : district,
        region: province === 'Hồ Chí Minh' ? 'TP.HCM cũ' : province.replace(' - ', ' – '),
        n: sum(points.map(p => p[0])), index, points, slope, sd, speed: rate(slope),
      };
    }).sort((a, b) => b.slope - a.slope || b.n - a.n);
    const slope = median(rows.map(r => r.slope));
    const sd = median(rows.map(r => r.sd));
    const groups = {A: [], B: [], C: [], D: []};
    for (const row of rows) {
      const high = row.slope > slope;
      const key = row.sd > sd ? (high ? 'B' : 'C') : (high ? 'A' : 'D');
      groups[key].push(row);
    }
    const summaries = keys.map(key => {
      const items = groups[key];
      const stats = {key, items, n: sum(items.map(r => r.n))};
      if (items.length < 2) return stats;
      const index = items[0].index.map((_, i) => median(items.map(r => r.index[i])));
      const counts = index.map((_, i) => sum(items.map(r => r.points[i][0])));
      return {...stats, index, counts, trend: fit(index).trend, sd: median(items.map(r => r.sd))};
    });
    return {speed: rate(slope), sd, summaries, rest: groups.D};
  }

  function scales(model, showAreas) {
    const visible = model.summaries.filter(g => g.index);
    const values = visible.flatMap(g => [...g.index, ...g.trend,
      ...(showAreas ? g.items.flatMap(r => r.index) : [])]);
    const low = Math.min(100, ...values), high = Math.max(100, ...values);
    const rough = Math.max(1, (high - low) / 5);
    const order = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].find(s => s * order >= rough) * order;
    // A common log axis keeps typical moves legible beside extreme price ratios.
    const log = high / low >= 3;
    const transform = log ? Math.log : v => v;
    const margin = Math.max(log ? 0.01 : 0.5, (transform(high) - transform(low)) * 0.04);
    const bottom = transform(low) - margin;
    const top = transform(high) + margin;
    const ticks = [];
    if (log) {
      for (let power = Math.floor(Math.log10(low)); power <= Math.ceil(Math.log10(high)); power++) {
        for (const mult of [1, 1.5, 2, 3, 4, 5, 7]) {
          const t = mult * 10 ** power;
          if (transform(t) >= bottom && transform(t) <= top) ticks.push(t);
        }
      }
    } else {
      for (let i = Math.ceil((bottom - 100) / step); 100 + i * step <= top; i++) ticks.push(100 + i * step);
    }
    const speeds = visible.flatMap(g => g.items.slice(0, 5).map(row => row.speed));
    const min = Math.min(0, model.speed, ...speeds);
    const max = Math.max(0, model.speed, ...speeds);
    return {
      ticks, log, y: value => 100 * (top - transform(value)) / (top - bottom),
      bar: value => 100 * (value - min) / (max - min || 1),
    };
  }

  function bars(group, speed, scale, unit) {
    const {items} = group;
    const shown = items.slice(0, 5);
    const extra = items.length - shown.length;
    const zero = scale.bar(0);
    const above = items.filter(r => r.speed > 0).length;
    const first = items[0];
    return `<figure aria-label="Tốc độ theo xu hướng của nhóm ${group.key}">
      <div class="xh-st-top"><strong>Tốc độ theo xu hướng / ${unit}</strong>
        <span class="xh-st-marker">Trung vị ${signed(speed)}</span></div>
      <ol class="xh-st-bars" style="--xh-base:${zero}%;--xh-mid:${scale.bar(speed)}%">
        ${shown.map(row => {
          const x = scale.bar(row.speed);
          return `<li>
            <span class="xh-st-name">${row.name}<small>${row.region}</small></span>
            <span class="xh-st-track" aria-hidden="true"><i style="left:${Math.min(zero, x)}%;width:${Math.abs(x - zero)}%"></i></span>
            <span class="xh-st-number">${signed(row.speed)}<small>n = ${fmt(row.n)}</small></span>
          </li>`;
        }).join('')}
      </ol>
      ${extra ? `<p class="xh-st-more">và ${extra} khu khác</p>` : ''}
      <figcaption>
        <p><strong>Cách đọc</strong> · Thanh đi từ 0. Vạch đứt là tốc độ ứng với độ dốc trung vị của tất cả khu đủ mẫu.</p>
        <p><strong>Kết luận</strong> · ${above}/${items.length} khu có xu hướng tăng.
          ${first.name} (${first.region}) cao nhất nhóm, ${signed(first.speed)}/${unit}.</p>
      </figcaption>
    </figure>`;
  }

  function lineChart(group, scale, periods, showAreas, weekly) {
    const {key, items, index, trend} = group;
    const last = index.length - 1;
    const x = i => 100 * i / last;
    const path = (values, name) => {
      const points = values.map((v, i) => x(i).toFixed(4) + ' ' + scale.y(v).toFixed(4));
      return `<path class="xh-st-${name}" d="M${points.join(' L')}"/>`;
    };
    const axis = Array.from({length: Math.min(6, last) + 1}, (_, i) => Math.round(i * last / Math.min(6, last)));
    const end = index[last] - 100;
    const action = Math.abs(end) < 0.005 ? 'không đổi' : (end > 0 ? 'tăng ' : 'giảm ') + fixed(Math.abs(end), 2) + '%';
    const description = showAreas ? 'Đường mảnh là từng khu. ' : '';
    return `<figure aria-label="Diễn biến chỉ số giá nhóm ${key}">
      <div class="xh-st-top"><strong>Chỉ số giá rao${scale.log ? ' · trục log' : ''}</strong>
        <span class="xh-st-swatch">Trung vị nhóm</span><span class="xh-st-swatch">Xu hướng</span></div>
      <div class="xh-st-chart" role="slider" tabindex="0" aria-label="Chọn kỳ xem chỉ số nhóm ${key}"
           aria-valuemin="1" aria-valuemax="${last + 1}">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${scale.ticks.map(t => `<line class="xh-st-grid${t === 100 ? ' xh-st-start' : ''}" x1="0" x2="100" y1="${scale.y(t)}" y2="${scale.y(t)}"/>`).join('')}
          ${showAreas ? items.map(r => path(r.index, 'line')).join('') : ''}
          ${path(index, 'median')}${path(trend, 'fit')}
        </svg>
        ${scale.ticks.map(t => `<span class="xh-st-y" style="top:${scale.y(t)}%">${fmt(t, 1)}</span>`).join('')}
        ${axis.map(i => `<span class="xh-st-x" style="left:${x(i)}%">${weekly ? day(periods[i][0]) : 'T' + Number(periods[i][0].slice(5, 7))}</span>`).join('')}
        <span class="xh-st-cursor"></span><span class="xh-st-dot"></span>
      </div>
      <div class="xh-st-readout"></div>
      <figcaption>
        <p><strong>Cách đọc</strong> · ${description}Đường đậm là trung vị, đường đứt là xu hướng. Chạm hoặc dùng phím ← → để xem từng kỳ.</p>
        <p><strong>Kết luận</strong> · Trung vị nhóm ${key} ${action} so với kỳ đầu, kết thúc ở ${fixed(index[last], 2)} điểm.</p>
      </figcaption>
    </figure>`;
  }

  function bindCursor(block, group, scale, periods, weekly) {
    const chart = block.querySelector('.xh-st-chart');
    const last = periods.length - 1;
    let selected;
    function inspect(i) {
      i = Math.max(0, Math.min(i, last));
      if (i === selected) return;
      selected = i;
      const [start, end] = periods[i];
      const label = weekly ? day(start) + '–' + day(end) : start.slice(5, 7) + '/' + start.slice(0, 4);
      const value = fixed(group.index[i], 2);
      const left = (100 * i / last) + '%';
      chart.querySelector('.xh-st-cursor').style.left = left;
      const dot = chart.querySelector('.xh-st-dot');
      dot.style.left = left;
      dot.style.top = scale.y(group.index[i]) + '%';
      const output = block.querySelector('.xh-st-readout');
      output.innerHTML = `<span>${label}</span><b>Trung vị ${value}</b>
        <span>Xu hướng ${fixed(group.trend[i], 2)}</span><span>n = ${fmt(group.counts[i])}</span>`;
      chart.setAttribute('aria-valuenow', i + 1);
      chart.setAttribute('aria-valuetext', Array.from(output.children, node => node.textContent).join(', '));
    }
    function point(event) {
      const rect = chart.getBoundingClientRect();
      inspect(Math.round((event.clientX - rect.left) * last / rect.width));
    }
    chart.addEventListener('pointerdown', point);
    chart.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse') point(event);
    });
    chart.addEventListener('keydown', event => {
      const target = {ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: last}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      inspect(target);
    });
    inspect(last);
  }

  function table(group) {
    return `<details>
      <summary>Chi tiết ${group.items.length} khu vực nhóm ${group.key}</summary>
      <div class="xh-st-table" tabindex="0" role="region" aria-label="Số liệu từng khu nhóm ${group.key}">
        <table><thead><tr><th>Khu vực</th><th>Địa bàn cũ</th><th>Độ dốc b</th>
          <th>Tốc độ mỗi kỳ</th><th>Độ bất định</th><th>n toàn kỳ</th></tr></thead>
        <tbody>${group.items.map(r => `<tr><td>${r.name}</td><td>${r.region}</td>
          <td>${fixed(r.slope, 6)}</td><td>${signed(r.speed)}</td>
          <td>${fixed(r.sd, 2)}%</td><td>${fmt(r.n)}</td></tr>`).join('')}</tbody></table>
      </div></details>`;
  }

  function render(data) {
    const weekly = el('unit').value === 'week';
    const unit = weekly ? 'tuần' : 'tháng';
    const period = data[el('unit').value];
    const entries = period.series[el('kind').value];
    el('st-groups').replaceChildren();
    el('stability-output').hidden = entries.length === 0;
    if (!entries.length) return; // Shared filter status already explains the empty sample.
    const model = analyse(entries);
    const showAreas = el('st-individual').checked;
    const scale = scales(model, showAreas);
    el('st-reference').textContent = `Tốc độ tại ngưỡng trung vị ${signed(model.speed)}/${unit} · Độ bất định trung vị ${fixed(model.sd, 1)}%`;
    el('st-cutoffs').textContent = `Phân nhóm theo độ dốc và độ bất định của ${entries.length} khu. n là số tin sau khi gộp trùng.`;
    el('st-individual').parentElement.parentElement.hidden = !model.summaries.some(g => g.index);
    el('st-axis').textContent = scale.log ? 'Chung trục Y logarit · Kỳ đầu = 100. Khoảng cách bằng nhau biểu thị cùng tỷ lệ thay đổi.' : 'Chung trục Y tuyến tính · Kỳ đầu = 100.';
    const warnings = model.summaries.filter(g => !g.index).map(g => `${g.key} (${g.items.length} khu)`);
    const notes = [];
    if (warnings.length) notes.push('Không vẽ nhóm ' + warnings.join(', ') + ' vì cần ít nhất 2 khu mỗi nhóm. Hãy thử theo tháng hoặc đổi loại hình.');
    if (model.speed < 0) notes.push('Trung vị độ dốc âm. Nhóm trên trung vị có thể bao gồm khu giảm giá.');
    el('st-warning').hidden = !notes.length;
    el('st-warning').textContent = notes.join(' ');
    for (const group of model.summaries) {
      const {key, items, n} = group;
      const block = document.createElement('article');
      block.className = 'xh-card xh-st-block xh-st-' + key;
      block.innerHTML = `<div class="xh-st-header">
          <h3><span>${key}</span>${titles[key]}</h3>
          <small>${items.length} khu · n = ${fmt(n)} tin</small>
          ${group.index ? `<b>Độ bất định: ${fixed(group.sd, 1)}%</b>` : ''}
        </div>`;
      if (group.index) {
        block.insertAdjacentHTML('beforeend', `<div class="xh-st-pair">
          ${bars(group, model.speed, scale, unit)}
          ${lineChart(group, scale, period.periods, showAreas, weekly)}
        </div>${table(group)}`);
      } else {
        const row = items[0];
        const info = row ? `${row.name} (${row.region}) là khu duy nhất trong nhóm.` : 'Không có khu nào trong nhóm.';
        block.insertAdjacentHTML('beforeend', `<p class="xh-st-lacking">${info} Chưa đủ mẫu để vẽ.</p>`);
      }
      el('st-groups').append(block);
      if (group.index) bindCursor(block, group, scale, period.periods, weekly);
    }
    el('st-rest').textContent = `Còn lại ${model.rest.length} khu có độ dốc và độ bất định không vượt trung vị (n = ${fmt(sum(model.rest.map(r => r.n)))} tin), không vẽ.`;
  }

  el('trends').addEventListener('xh-growth-data', ({detail: data}) => {
    for (const id of ['kind', 'unit', 'st-individual']) {
      el(id).addEventListener('change', () => render(data));
    }
    render(data);
  }, {once: true});
})();
