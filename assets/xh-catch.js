(() => {
  'use strict';
  const el = key => document.getElementById('xh-cp-' + key);
  const kinds = document.getElementById('xh-kind');
  const units = document.getElementById('xh-unit');
  const a = el('a'), b = el('b');
  const count = entry => entry.points.reduce((total, [n]) => total + n, 0);
  const fmt = (n, digits = 0) => n.toLocaleString('vi-VN', {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  });
  const price = n => fmt(n, 2);
  const pct = n => price(n) + '%';
  const day = iso => iso.slice(8) + '/' + iso.slice(5, 7);
  const name = d => /^\d+$/.test(d) ? 'Quận ' + d : d;
  const region = p => p === 'Hồ Chí Minh' ? 'TP.HCM cũ' : p.replace(' - ', ' – ');
  const label = entry => name(entry.district) + ' · ' + region(entry.province);
  const x = (i, last) => 100 * i / last;
  const sideKeys = ['a', 'b'];

  // Choose a readable linear scale. Include parity when close to the observed values.
  function axis(values, isRatio) {
    let low = Math.min(...values), high = Math.max(...values);
    const spread = Math.max(high - low, high * 0.05);
    if (isRatio && low - spread * 0.35 <= 100 && high + spread * 0.35 >= 100) {
      low = Math.min(100, low);
      high = Math.max(100, high);
    }
    const rough = (high - low + spread * 0.25) / 5;
    const unit = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].find(v => v * unit >= rough) * unit;
    const start = Math.max(0, Math.floor((low - spread * 0.12) / step));
    const end = Math.ceil((high + spread * 0.12) / step);
    const ticks = Array.from({length: end - start + 1}, (_, i) => (start + i) * step);
    const y = n => (end - n / step) * 100 / (end - start);
    return {ticks, y, parity: isRatio && y(100) >= 0 && y(100) <= 100};
  }

  function draw(plot, series, periods, weekly, isRatio) {
    const last = periods.length - 1;
    const {ticks, y, parity} = axis(series.flatMap(s => s.values), isRatio);
    if (isRatio) {
      el('equality').classList.toggle('xh-cp-outside', !parity);
      el('equality').textContent = parity ? '100% = hai khu bằng giá' : 'Mốc bằng giá 100% ngoài thang hiển thị';
    }
    const steps = Math.min(weekly ? 4 : 6, last);
    const marks = Array.from({length: steps + 1}, (_, i) => Math.round(i * last / steps));
    const path = values => values.map((v, i) => x(i, last) + ' ' + y(v)).join(' L');
    plot.setAttribute('aria-valuemax', last + 1);
    plot.innerHTML = `
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${ticks.map(t => `<line x1="0" x2="100" y1="${y(t)}" y2="${y(t)}"/>`).join('')}
        ${parity ? `<line class="xh-cp-equal" x1="0" x2="100" y1="${y(100)}" y2="${y(100)}"/>` : ''}
        ${series.map(s => `<path class="xh-cp-key-${s.key}" d="M${path(s.values)}"/>`).join('')}
      </svg>
      ${ticks.map(t => `<span class="xh-cp-y" style="top:${y(t)}%">${t.toLocaleString('vi-VN', {maximumFractionDigits: 4})}${isRatio ? '%' : ''}</span>`).join('')}
      ${marks.map(i => `<span class="xh-cp-x" style="left:${x(i,last)}%">${weekly ? day(periods[i][0]) : 'T' + Number(periods[i][0].slice(5, 7))}</span>`).join('')}
      ${weekly ? '' : series.map(s => s.values.map((v, i) =>
        `<span class="xh-cp-dot xh-cp-key-${s.key}" style="left:${x(i,last)}%;top:${y(v)}%"></span>`).join('')).join('')}
      <span class="xh-cp-hair"></span>
      ${series.map(s => `<span class="xh-cp-dot xh-cp-hit xh-cp-key-${s.key}"></span>`).join('')}`;
    const hair = plot.querySelector('.xh-cp-hair');
    const dots = plot.querySelectorAll('.xh-cp-hit');
    return (i, description) => {
      const left = x(i, last) + '%';
      hair.style.left = left;
      dots.forEach((dot, j) => {
        dot.style.left = left;
        dot.style.top = y(series[j].values[i]) + '%';
      });
      plot.setAttribute('aria-valuenow', i + 1);
      plot.setAttribute('aria-valuetext', description);
    };
  }

  function conclusions(points) {
    const first = points[0], last = points[points.length - 1];
    const start = Math.abs(first.pa - first.pb), end = Math.abs(last.pa - last.pb);
    const absStart = price(start), absEnd = price(end);
    el('absolute').textContent = absStart === absEnd
      ? `Chênh lệch đơn giá ở hai đầu kỳ đều khoảng ${absEnd} triệu đồng/m².`
      : `Chênh lệch tuyệt đối giữa hai khu thay đổi từ ${absStart} ${end > start ? 'lên' : 'xuống'} ${absEnd} triệu đồng/m².`;
    const from = pct(first.ratio), to = pct(last.ratio);
    const gap0 = Math.abs(first.ratio - 100), gap1 = Math.abs(last.ratio - 100);
    const direction = price(gap0) === price(gap1) ? 'gần như không đổi' : gap1 < gap0 ? 'thu hẹp' : 'nới rộng';
    const change = from === to ? `Tỷ lệ B/A ở hai đầu kỳ đều khoảng ${to}.`
      : `Tỷ lệ B/A từ ${from} ${last.ratio > first.ratio ? 'lên' : 'xuống'} ${to}.`;
    const crossed = points.some(p => p.ratio < 100) && points.some(p => p.ratio > 100);
    el('relative').textContent = `${change} Khoảng cách tương đối so với A ${direction}.` +
      (crossed ? ' Hai khu đã đổi thứ tự giá trong kỳ.' : '');
  }

  function compare(left, right, periods, weekly) {
    const points = periods.map(([start, end], i) => {
      const [na, pa] = left.points[i], [nb, pb] = right.points[i];
      const time = weekly ? day(start) + '–' + day(end) : start.slice(5, 7) + '/' + start.slice(0, 4);
      return {na, nb, pa, pb, time, ratio: pb / pa * 100};
    });
    el('key-a').textContent = 'A · ' + label(left);
    el('key-b').textContent = 'B · ' + label(right);
    el('table-title').textContent = `Đơn giá (triệu đồng/m²) và số tin theo ${weekly ? 'tuần' : 'tháng'}`;
    el('rows').innerHTML = points.map(p => `<tr>
      <td>${p.time}</td><td>${price(p.pa)}</td><td>${fmt(p.na)}</td>
      <td>${price(p.pb)}</td><td>${fmt(p.nb)}</td><td>${pct(p.ratio)}</td>
    </tr>`).join('');
    conclusions(points);
    const pricePlot = el('price'), ratioPlot = el('ratio');
    const setPrice = draw(pricePlot, sideKeys.map(key => ({key, values: points.map(p => p['p' + key])})), periods, weekly, false);
    const setRatio = draw(ratioPlot, [{key: 'r', values: points.map(p => p.ratio)}], periods, weekly, true);
    const last = points.length - 1;
    let current;
    function inspect(i) {
      i = Math.max(0, Math.min(i, last));
      if (i === current) return;
      if (current !== undefined) el('rows').rows[current].removeAttribute('aria-current');
      current = i;
      const {time, na, nb, pa, pb, ratio} = points[i];
      el('rows').rows[i].setAttribute('aria-current', 'true');
      el('prices').innerHTML = `<strong>${time}</strong>
        <span><b class="xh-cp-key-a">A · ${price(pa)}</b> (n = ${fmt(na)})</span>
        <span><b class="xh-cp-key-b">B · ${price(pb)}</b> (n = ${fmt(nb)})</span>`;
      el('ratios').innerHTML = `<strong>${time}</strong><b class="xh-cp-key-r">B/A · ${pct(ratio)}</b>
        <span>n A = ${fmt(na)} · n B = ${fmt(nb)}</span>`;
      setPrice(i, el('prices').textContent.trim());
      setRatio(i, el('ratios').textContent.trim());
    }
    for (const plot of [pricePlot, ratioPlot]) {
      const pick = event => {
        const rect = plot.getBoundingClientRect();
        inspect(Math.round(last * (event.clientX - rect.left) / rect.width));
      };
      plot.onpointerdown = pick;
      plot.onpointermove = event => {
        if (event.pointerType === 'mouse' || event.buttons) pick(event);
      };
      plot.onkeydown = event => {
        const pos = {ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last}[event.key];
        if (pos === undefined) return;
        event.preventDefault();
        inspect(pos);
      };
    }
    inspect(last);
  }

  document.getElementById('xh-trends').addEventListener('xh-growth-data', ({detail: data}) => {
    let entries, period;
    const selected = {a: 'Thủ Đức', b: 'Dĩ An'};
    function refresh() {
      const left = entries.get(a.value), right = entries.get(b.value);
      for (const [input, other] of [[a, b], [b, a]]) {
        for (const option of input.options) option.disabled = !option.value || option.value === other.value;
      }
      el('na').textContent = left ? 'n = ' + fmt(count(left)) : '';
      el('nb').textContent = right ? 'n = ' + fmt(count(right)) : '';
      const valid = left && right && left !== right;
      el('swap').disabled = !valid;
      el('content').hidden = !valid;
      el('warning').hidden = !!valid;
      if (!valid) {
        el('rows').replaceChildren();
        el('warning').textContent = entries.size < 2
          ? 'Cần hai khu đủ mẫu để so sánh. Hãy đổi loại hình hoặc kỳ thống kê.'
          : 'Khu đã chọn không đủ mẫu với bộ lọc này. Hãy chọn lại ' +
            (!left && !right ? 'hai khu.' : left ? 'khu B.' : 'khu A.');
        return;
      }
      compare(left, right, period.periods, units.value === 'week');
    }
    function loadSeries() {
      period = data[units.value];
      const eligible = period.series[kinds.value].filter(entry =>
        entry.points.length === period.periods.length &&
        entry.points.every(([n, v]) => n >= data.minN && Number.isFinite(v) && v > 0));
      entries = new Map(eligible.map(e => [e.district, e]));
      const sorted = [...eligible].sort((l, r) => name(l.district).localeCompare(name(r.district), 'vi', {numeric: true}));
      for (const key of sideKeys) {
        const input = el(key);
        input.replaceChildren(new Option('Chọn khu ' + key.toUpperCase(), ''),
          ...sorted.map(e => new Option(label(e), e.district)));
        input.disabled = entries.size < 2;
        input.value = entries.has(selected[key]) ? selected[key] : '';
      }
      refresh();
    }
    for (const key of sideKeys) {
      el(key).addEventListener('change', () => {
        selected[key] = el(key).value;
        refresh();
      });
    }
    el('swap').addEventListener('click', () => {
      [selected.a, selected.b] = [b.value, a.value];
      a.value = selected.a;
      b.value = selected.b;
      refresh();
    });
    for (const filter of [kinds, units]) filter.addEventListener('change', loadSeries);
    loadSeries();
  }, {once: true});
})();
