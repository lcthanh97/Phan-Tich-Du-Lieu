(() => {
  const form = document.getElementById('budget-form');
  const field = (name) => document.getElementById(`budget-${name}`);
  const setText = (name, text) => { field(name).textContent = text; };
  const status = field('status');
  const estimate = field('estimate');
  const region = field('region');
  const locality = field('locality');
  const kind = field('kind');
  const area = field('area');
  const length = field('length');
  const width = field('width');
  const floors = field('floors');
  const unitFloor = field('unit-floor');

  function showStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state;
    estimate.hidden = state !== 'estimate';
  }

  if (typeof BUDGET_DATA === 'undefined') {
    form.querySelectorAll('input, select, button').forEach((control) => { control.disabled = true; });
    showStatus('Thiếu tệp dữ liệu. Mở index.html cùng thư mục assets của dự án.', 'unavailable');
    return;
  }

  const { regions, areaEdges, minListings } = BUDGET_DATA;
  const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
  const wholeNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
  const formatDate = (iso) => iso.split('-').reverse().join('/');
  setText('source-size', `Mẫu gồm ${wholeNumber.format(BUDGET_DATA.count)} tin từ ${formatDate(BUDGET_DATA.startDate)} đến ${formatDate(BUDGET_DATA.endDate)}. Các tin có giá từ 100 triệu đồng, có dấu hiệu rao bán hoặc chuyển nhượng trong tiêu đề và đã qua sàng lọc. Mỗi nhóm so sánh cần ít nhất ${minListings} tin.`);

  function formatMoney(low, high = low) {
    const scale = high >= 1000 ? 1000 : 1;
    const unit = scale === 1000 ? 'tỷ đồng' : 'triệu đồng';
    const formatter = scale === 1000 ? number : wholeNumber;
    const lower = formatter.format(low / scale);
    const upper = formatter.format(high / scale);
    return `${lower === upper ? lower : `${lower} – ${upper}`} ${unit}`;
  }

  function updateLocalities() {
    const addresses = Object.entries(regions[region.value].localities);
    const saigonIndex = addresses.findIndex(([key]) => key === 'sai-gon');
    if (saigonIndex >= 0) addresses.unshift(addresses.splice(saigonIndex, 1)[0]);
    const options = addresses.map(([key, label]) => new Option(label, key));
    if (options.length > 1) options.unshift(new Option('Tất cả địa bàn trong cụm', '*'));
    locality.replaceChildren(...options);
    updateLocalityHint();
  }

  function updateLocalityHint() {
    setText('locality-hint', locality.value === 'sai-gon'
      ? 'Dùng mẫu Bến Nghé cũ, phần có thể xác định từ dữ liệu.'
      : 'Tên quận, huyện và thành phố cũ theo dữ liệu tin đăng.');
  }

  function updateKind() {
    const apartment = kind.value === 'apartment';
    field('floor-field').hidden = apartment;
    floors.disabled = apartment;
    field('unit-floor-field').hidden = !apartment;
    unitFloor.disabled = !apartment;
    setText('area-label', apartment ? 'Diện tích căn hộ (m²)' : 'Diện tích đất (m²)');
  }

  function comparisonScopes(selected) {
    if (selected === 'sai-gon') return [selected, '1', '*'];
    if (selected === '*' || selected === 'Cần Giờ' || region.value === 'con-dao') return [selected];
    return [selected, '*'];
  }

  function findComparables(band, bedrooms, requestedFloors) {
    const filters = [[bedrooms, requestedFloors]];
    if (bedrooms && requestedFloors) filters.push([0, requestedFloors], [bedrooms, 0]);
    if (bedrooms || requestedFloors) filters.push([0, 0]);
    const cluster = regions[region.value];

    for (const scope of comparisonScopes(locality.value)) {
      for (const [usedBedrooms, usedFloors] of filters) {
        const key = `${scope}|${kind.value}|${band}|${usedBedrooms}|${usedFloors}`;
        const statistics = cluster.cells[key];
        if (statistics) return { scope, statistics, usedBedrooms, usedFloors };
      }
    }
    return null;
  }

  function showEstimate(event) {
    event.preventDefault();
    const dimensionsArea = length.valueAsNumber * width.valueAsNumber;
    const explicitArea = area.valueAsNumber;
    const useDimensions = !Number.isFinite(explicitArea);
    const effectiveArea = useDimensions ? dimensionsArea : explicitArea;
    const band = areaEdges.findIndex((edge, index) => index > 0 && (
      effectiveArea < edge || (index === areaEdges.length - 1 && effectiveArea === edge)
    )) - 1;

    if (!Number.isFinite(effectiveArea) || effectiveArea < areaEdges[0] || band < 0) {
      const message = Number.isFinite(effectiveArea)
        ? 'Diện tích tính từ kích thước phải nằm trong khoảng 10–2.000 m².'
        : 'Hãy nhập diện tích hoặc điền đủ chiều dài và chiều rộng.';
      showStatus(message, 'unavailable');
      const control = length.value && !width.value ? width : area;
      control.focus();
      return;
    }

    updateEstimate(effectiveArea, band, useDimensions);
    if (window.matchMedia('(max-width: 850px)').matches) {
      status.closest('.budget-result').scrollIntoView({ block: 'start' });
    }
  }

  function updateEstimate(effectiveArea, band, useDimensions) {
    const bedrooms = Number(field('bedrooms').value);
    const requestedFloors = floors.disabled ? 0 : Number(floors.value);
    const match = findComparables(band, bedrooms, requestedFloors);
    if (!match) {
      showStatus(`Chưa đủ ${minListings} tin tương đồng trong dải diện tích này. Bạn có thể chọn địa bàn khác để tham khảo.`, 'unavailable');
      return;
    }

    const { scope, statistics, usedBedrooms, usedFloors } = match;
    const [count, low, middle, high] = statistics;
    const reserve = Number(field('reserve').value);
    const factor = 1 + reserve / 100;
    const cluster = regions[region.value];
    const scopeLabel = scope === '*' ? cluster.label : cluster.localities[scope];
    const upperBand = areaEdges[band + 1];
    const upperLabel = band + 1 === areaEdges.length - 1 ? '' : 'dưới ';
    const filtersApplied = [];
    if (usedBedrooms) filtersApplied.push(usedBedrooms === 5 ? 'từ 5 phòng ngủ' : `${usedBedrooms} phòng ngủ`);
    if (usedFloors) filtersApplied.push(usedFloors === 5 ? 'từ 5 tầng' : `${usedFloors} tầng`);

    setText('total', formatMoney(low * effectiveArea * factor, high * effectiveArea * factor));
    setText('reserve-note', reserve ? `Đã cộng ${number.format(reserve)}% dự phòng.` : 'Dự phòng hiện là 0%.');
    setText('list-price', formatMoney(low * effectiveArea, high * effectiveArea));
    setText('median', formatMoney(middle * effectiveArea));
    setText('used-area', `${number.format(effectiveArea)} m²${useDimensions ? ' (dài × rộng)' : ''}`);
    setText('unit-price', `${number.format(middle)} triệu đồng/m²`);
    setText('scope', scopeLabel);
    setText('count', `${wholeNumber.format(count)} tin · ${areaEdges[band]}–${upperLabel}${wholeNumber.format(upperBand)} m²`);
    const medianPosition = high > low ? (middle - low) / (high - low) : 0.5;
    estimate.style.setProperty('--median-position', `${medianPosition * 100}%`);

    const notes = [];
    if (scope !== locality.value) notes.push(`Mở rộng tới ${scopeLabel} vì địa bàn đã chọn ít tin tương đồng.`);
    const relaxed = [];
    if (bedrooms && !usedBedrooms) relaxed.push('số phòng ngủ');
    if (requestedFloors && !usedFloors) relaxed.push('số tầng nhà');
    if (relaxed.length) notes.push(`Mẫu quá ít để lọc theo ${relaxed.join(' và ')}.`);
    if (scope === 'sai-gon') notes.push('Số liệu lấy từ phần Bến Nghé cũ có trong nguồn.');
    if (!unitFloor.disabled && unitFloor.value !== '') notes.push(`Đã ghi chú tầng ${unitFloor.value}. Khoảng giá được tính từ các thuộc tính có dữ liệu đối chiếu.`);
    setText('adjustments', notes.join(' '));
    field('adjustments').hidden = notes.length === 0;
    const basis = filtersApplied.length ? ` · ${filtersApplied.join(' · ')}` : '';
    showStatus(`Theo nhóm tin rao bán năm 2025${basis}`, 'estimate');
  }

  Object.entries(regions).forEach(([key, cluster]) => region.add(new Option(cluster.label, key)));
  updateLocalities();
  updateKind();
  status.dataset.state = 'empty';
  region.addEventListener('change', updateLocalities);
  locality.addEventListener('change', updateLocalityHint);
  kind.addEventListener('change', updateKind);
  form.addEventListener('submit', showEstimate);
  form.addEventListener('input', () => {
    if (status.dataset.state === 'empty') return;
    showStatus('Thông tin đã thay đổi. Chọn Tính ngân sách để cập nhật kết quả.', 'empty');
  });
  field('example').addEventListener('click', () => {
    region.value = 'east';
    updateLocalities();
    kind.value = 'apartment';
    updateKind();
    area.value = '70';
    length.value = width.value = unitFloor.value = '';
    floors.value = field('reserve').value = '0';
    field('bedrooms').value = '2';
    form.requestSubmit();
  });
})();
