// These functions share the trusted renderer scope and the single graph record.
function setupReadingLayout() {
  const layout = el('div', undefined, 'reading-layout');
  layout.id = 'reading-layout';
  const navigation = document.querySelector('.map-section');
  byId('graph').setAttribute('preserveAspectRatio', 'xMidYMin meet');
  const center = el('section', undefined, 'center-panel');
  center.id = 'center-panel';
  center.setAttribute('aria-label', 'Analysis and details');
  const overview = document.querySelector('.intro');
  overview.id = 'reading-overview';
  center.append(overview, panel, document.querySelector('.below'));
  const viewer = el('aside', undefined, 'figure-viewer');
  viewer.id = 'figure-viewer';
  viewer.setAttribute('aria-label', 'Original Figure viewer');
  viewer.append(el('h2', 'Figure Viewer'), el('p', text(
    'Point to a Figure reference to preview the original source image.',
    'Figure 참조에 마우스를 올리면 원문 이미지를 볼 수 있습니다.'), 'empty-hint'));
  appendFigureSelector(viewer);
  const divider = index => {
    const item = el('div', undefined, 'divider' + (index ? ' figure-divider' : ''));
    item.setAttribute('role', 'separator');
    item.setAttribute('tabindex', '0');
    item.setAttribute('aria-label', index ? 'Resize Figure panel' : 'Resize map panel');
    item.setAttribute('aria-orientation', 'vertical');
    let dragging = false;
    const resize = clientX => {
      if (innerWidth <= 1100) return;
      const bounds = layout.getBoundingClientRect();
      const columns = [navigation.getBoundingClientRect().width,
        center.getBoundingClientRect().width, viewer.getBoundingClientRect().width
      ];
      const x = clientX - bounds.left;
      if (index === 0) {
        const available = bounds.width - columns[2] - 12;
        columns[0] = Math.max(200, Math.min(available - 340, x));
        columns[1] = available - columns[0];
      } else {
        const available = bounds.width - columns[0] - 12;
        columns[1] = Math.max(340, Math.min(available - 220, x - columns[0] - 6));
        columns[2] = available - columns[1];
      }
      layout.style.gridTemplateColumns = `${columns[0]}fr 6px ${columns[1]}fr 6px ${columns[2]}fr`;
    };
    item.addEventListener('pointerdown', event => {
      dragging = true;
      item.setPointerCapture(event.pointerId);
    });
    item.addEventListener('pointermove', event => {
      if (dragging) resize(event.clientX);
    });
    item.addEventListener('pointerup', () => {
      dragging = false;
    });
    item.addEventListener('pointercancel', () => {
      dragging = false;
    });
    item.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      resize(item.getBoundingClientRect().left + (event.key === 'ArrowRight' ? 20 : -20));
    });
    return item;
  };
  document.querySelector('main').append(layout);
  layout.append(navigation, divider(0), center, divider(1), viewer);
  window.addEventListener('resize', () => {
    if (innerWidth <= 1100) layout.style.gridTemplateColumns = '';
  });
}

function figureReference(id, label) {
  const ref = referenceRegistry.get(id);
  if (!ref) return el('span', text('Unresolved Figure reference', '연결되지 않은 Figure 참조'));
  const button = el('button', label || ref.label, 'figure-ref');
  button.dataset.referenceId = id;
  button.addEventListener('pointerenter', () => showFigure(id, false));
  button.addEventListener('focus', () => showFigure(id, false));
  button.addEventListener('click', () => showFigure(id, true));
  return button;
}

function figureReferences(ids) {
  const wrap = el('div', undefined, 'figure-refs');
  [...new Set(ids)].forEach(id => wrap.append(figureReference(id)));
  return wrap;
}

function richBlocks(parent, blocks) {
  for (const block of blocks) {
    const section = el('section', undefined, 'rich-block');
    section.append(el('h4', block.heading));
    const paragraph = el('p');
    for (const segment of block.segments) {
      paragraph.append(segment.reference_id ? figureReference(segment.reference_id) :
        document.createTextNode(segment.text));
    }
    section.append(paragraph);
    parent.append(section);
  }
}

function structuredTable(table) {
  const wrap = el('div', undefined, 'table-scroll');
  const result = el('table');
  result.dataset.tableRole = table.role;
  const caption = el('caption', table.title);
  const head = el('thead');
  const header = el('tr');
  table.columns.forEach(column => header.append(el('th', column.label)));
  header.append(el('th', text('Type / reference', '유형 / 참조')));
  head.append(header);
  const body = el('tbody');
  for (const row of table.rows) {
    const tr = el('tr');
    tr.dataset.quantityKind = row.quantity_kind;
    row.values.forEach((value, index) => tr.append(el('td', value, table.columns[index].align)));
    const source = el('td', row.quantity_kind);
    source.append(figureReferences(row.reference_ids));
    tr.append(source);
    body.append(tr);
  }
  result.append(caption, head, body);
  wrap.append(result);
  return wrap;
}

function structuredSources(locations) {
  const wrap = el('section', undefined, 'source-section');
  wrap.append(el('h3', 'Source Locations'));
  const table = el('table');
  const header = el('tr');
  ['Document', 'Section / locator', 'Figure / Table', 'PDF / printed page', 'Verification'].forEach(
    label => header.append(el('th', label)));
  const head = el('thead');
  head.append(header);
  const body = el('tbody');
  const unique = new Map(locations.map(location => [JSON.stringify(location), location]));
  for (const location of unique.values()) {
    const row = el('tr');
    row.append(el('td', location.document.toUpperCase() + ' · ' + location.source_id));
    row.append(el('td', [location.section, location.locator].filter(Boolean).join(' · ')));
    const references = el('td', location.figure_table || '—');
    references.append(figureReferences(location.reference_ids || []));
    row.append(references);
    row.append(el('td', `PDF ${location.pdf_page || 'Not reported'} / ${location.printed_page || 'Not reported'}`));
    row.append(el('td', trStatus(location.status) + (location.note ? ' · ' + location.note : '')));
    body.append(row);
  }
  table.append(head, body);
  const scroll = el('div', undefined, 'table-scroll');
  scroll.append(table);
  wrap.append(scroll);
  return wrap;
}

function trStatus(status) {
  return tr(status);
}

function renderNode(id) {
  const node = nodes.get(id);
  if (!node) return;
  select(id, `${id} · ${node.title}`);
  const presentation = node.presentation;
  const work = el('section', undefined, 'author-work');
  work.append(el('h3', presentation.legacy_unclassified ?
    text('Preserved legacy content', '기존 분석 내용 — 출처 구분 검토 필요') : "Author's Work"));
  if (presentation.legacy_unclassified) work.append(el('p', text(
    'Existing wording is preserved. Provenance was not inferred during migration.',
    '기존 문장을 보존했습니다. 마이그레이션에서 저자와 분석자의 서술을 임의 분류하지 않았습니다.'), 'provenance-note'));
  const detail = el('dl');
  const preserved = el('details');
  preserved.append(el('summary', text('Preserved narrative details', '원래 서술 상세 보기')));
  const preservedList = el('dl');
  const roles = new Set(presentation.tables.map(table => table.role));
  const covered = {
    sample_and_conditions: ['experimental_conditions', 'calculation_inputs', 'simulation_conditions'],
    independent_variables: ['independent_variables'],
    measured_observables: ['measured_observables', 'simulation_conditions'],
    derived_quantities: ['derived_quantities', 'calculation_outputs']
  };
  for (const [key, value] of Object.entries(node.detail)) {
    const parent = covered[key]?.some(role => roles.has(role)) ? preservedList : detail;
    const block = el('div');
    block.append(el('dt', tr(key)));
    const content = el('dd');
    const appendValue = (target, path, raw) => {
      const spans = (node.reference_spans || []).filter(span => span.field === path).sort((a, b) => a.start - b.start);
      let cursor = 0;
      for (const span of spans) {
        target.append(document.createTextNode(Array.from(raw).slice(cursor, span.start).join('')), figureReference(span.reference_id, Array.from(raw).slice(span.start, span.end).join('')));
        cursor = span.end;
      }
      target.append(document.createTextNode(Array.from(raw).slice(cursor).join('')));
    };
    if (Array.isArray(value)) {
      const list = el('ul');
      value.forEach((item, index) => {
        const li = el('li');
        appendValue(li, key + '.' + index, item);
        list.append(li);
      });
      content.append(list);
    } else appendValue(content, key, key === 'claim_kind' ? tr(value) : value);
    block.append(content);
    parent.append(block);
  }
  work.append(detail, figureReferences(node.figure_reference_ids));
  presentation.tables.filter(table => table.section === 'author_work').forEach(table => work.append(structuredTable(table)));
  if (preservedList.children.length) {
    preserved.append(preservedList);
    work.append(preserved);
  }
  panel.append(work);
  if (presentation.author_interpretation.length) {
    const interpretation = el('section', undefined, 'author-interpretation');
    interpretation.append(el('h3', "Author's Interpretation"));
    richBlocks(interpretation, presentation.author_interpretation);
    panel.append(interpretation);
  }
  const assessment = el('section', undefined, 'assessment');
  assessment.append(el('h3', 'Analytical Assessment'));
  assessment.append(el('p', text('Evidence classification', '근거 분류') + ' · ' + tr(node.evidence_classification)));
  richBlocks(assessment, presentation.analytical_assessment);
  if (presentation.author_limitations.length) {
    assessment.append(el('h4', "Author-reported limitations"));
    richBlocks(assessment, presentation.author_limitations);
  }
  if (presentation.analyst_limitations.length) {
    assessment.append(el('h4', 'Analyst-identified limitations'));
    richBlocks(assessment, presentation.analyst_limitations);
  }
  if (node.limitations) assessment.append(el('p', node.limitations));
  presentation.tables.filter(table => table.section === 'analytical_assessment').forEach(table => assessment.append(structuredTable(table)));
  const connected = data.edges.filter(edge => edge.source === id || edge.target === id);
  assessment.append(el('h4', text('Evidence and Argument connections', '근거 및 Argument 연결')),
    links(connected.map(edge => edge.source === id ? edge.target : edge.source)));
  if (!connected.length) assessment.append(el('p', text('No supporting relation was established.', '확인된 근거 관계가 없습니다.')));
  connected.forEach(edge => assessment.append(connection(edge)));
  const related = data.critical_thinking.filter(issue => issue.related_nodes.includes(id));
  if (related.length) {
    assessment.append(el('h4', 'Related Critical Thinking'));
    related.forEach(issue => {
      const button = el('button', issue.id + ' · ' + issue.title, 'jump');
      button.addEventListener('click', () => renderCriticalThinking(issue));
      assessment.append(button);
    });
  }
  panel.append(assessment);
  const rowLocations = presentation.tables.flatMap(table => table.rows.flatMap(row => row.source_locations));
  panel.append(structuredSources([...node.source_locations,
    ...connected.flatMap(edge => edge.evidence_locations), ...rowLocations
  ]));
}

function renderEdge(id) {
  const edge = edges.get(id);
  select(id, `${edge.source} → ${edge.target}`);
  const assessment = el('section', undefined, 'assessment');
  assessment.append(el('h3', 'Evidence Assessment'), evidenceDimensions(edge),
    el('p', edge.explanation), el('p', tr(edge.evidence_classification)),
    el('p', edge.limitations), figureReferences(edge.figure_reference_ids), links([edge.source, edge.target]));
  assessment.append(el('h4', 'Warrant'), el('p', edge.warrant));
  for (const [heading, values] of [
      ['Assumptions', edge.assumptions],
      ['Alternative explanations', edge.alternative_explanations]
    ]) {
    assessment.append(el('h4', heading));
    const list = el('ul');
    (values.length ? values : [text('Not independently assessed.', '독립적으로 평가하지 않았습니다.')]).forEach(value => list.append(el('li', value)));
    assessment.append(list);
  }
  assessment.append(el('h4', 'Sufficiency rationale'), el('p', edge.sufficiency_reason),
    el('p', text('Analyst assessment', '분석자의 평가') + ' · ' + edge.assessment_status + ' · ' + edge.assessment_note, 'provenance-note'));
  panel.append(assessment, structuredSources(edge.evidence_locations));
}

function renderCriticalThinking(issue) {
  select(issue.id, `${issue.id} · ${issue.title}`);
  const section = el('section', undefined, 'assessment');
  section.append(el('h3', 'Analytical Assessment'), el('p', tr(issue.issue_type)), el('p', issue.summary));
  for (const [key, heading] of [
      ['detailed_explanation', 'Detailed explanation'],
      ['alternative_interpretations', 'Alternative interpretations'],
      ['why_it_matters', 'Why it matters'],
      ['verification_method', 'Possible verification method']
    ]) {
    section.append(el('h4', heading), el('p', issue[key]));
  }
  section.append(links(issue.related_nodes), figureReferences(issue.figure_reference_ids));
  panel.append(section, structuredSources(issue.source_locations));
}

function figureCanvas(figure, panelIds, panelMode) {
  const stage = el('div', undefined, 'figure-stage');
  const transformed = el('div', undefined, 'figure-transform');
  stage.append(transformed);
  const chosen = figure.panels.filter(item => panelIds.includes(item.id));
  if (panelMode && chosen.length && chosen.every(item => item.extraction_status === 'verified')) {
    for (const item of chosen) {
      transformed.append(el('small', figure.label + item.id));
      const crop = el('div', undefined, 'panel-crop');
      const box = paddedPanelBounds(item.bbox, figure.image);
      crop.style.aspectRatio = (box.width * figure.image.width) / (box.height * figure.image.height);
      const image = el('img');
      image.src = figure.image.data_uri;
      image.alt = `${figure.label} panel ${item.id}`;
      image.style.width = (100 / box.width) + '%';
      image.style.left = (-box.x / box.width * 100) + '%';
      image.style.top = (-box.y / box.height * 100) + '%';
      crop.append(image);
      transformed.append(crop);
    }
  } else {
    const original = el('div', undefined, 'figure-original');
    const image = el('img');
    image.src = figure.image.data_uri;
    image.alt = figure.label + ' — original source image';
    original.append(image);
    for (const item of chosen.filter(item => item.extraction_status === 'verified')) {
      const highlight = el('div', item.id, 'panel-overlay');
      const b = item.bbox;
      Object.assign(highlight.style, {
        left: b.x * 100 + '%',
        top: b.y * 100 + '%',
        width: b.width * 100 + '%',
        height: b.height * 100 + '%'
      });
      original.append(highlight);
    }
    transformed.append(original);
  }
  let scale = 1,
    offsetX = 0,
    offsetY = 0,
    drag = null;
  const fit = () => {
    const width = transformed.scrollWidth,
      height = transformed.scrollHeight;
    if (!stage.clientWidth || !height) return;
    scale = Math.min(1, (stage.clientWidth - 16) / width, (stage.clientHeight - 16) / height);
    offsetX = Math.max(0, (stage.clientWidth - width * scale) / 2);
    offsetY = 8;
    update();
  };
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(stage);
  transformed.querySelectorAll('img').forEach(image => image.addEventListener('load', fit, {
    once: true
  }));
  const update = () => {
    transformed.style.transform = `translate(${offsetX}px,${offsetY}px) scale(${scale})`;
  };
  stage.addEventListener('wheel', event => {
    event.preventDefault();
    const bounds = stage.getBoundingClientRect();
    const x = event.clientX - bounds.left,
      y = event.clientY - bounds.top;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
    const next = Math.max(.05, Math.min(12, scale * Math.exp(-Math.max(-300, Math.min(300, delta)) * .002)));
    offsetX = x - (x - offsetX) * next / scale;
    offsetY = y - (y - offsetY) * next / scale;
    scale = next;
    update();
  }, {
    passive: false
  });
  stage.setAttribute('aria-label', 'Original image: wheel to zoom, drag to pan');
  stage.addEventListener('pointerdown', event => {
    drag = {
      x: event.clientX,
      y: event.clientY,
      offsetX,
      offsetY
    };
    stage.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  stage.addEventListener('pointermove', event => {
    if (!drag) return;
    offsetX = drag.offsetX + event.clientX - drag.x;
    offsetY = drag.offsetY + event.clientY - drag.y;
    update();
  });
  stage.addEventListener('pointerup', () => {
    drag = null;
  });
  stage.addEventListener('pointercancel', () => {
    drag = null;
  });
  return {
    element: stage,
    zoom: factor => {
      scale = Math.max(.05, Math.min(12, scale * factor));
      update();
    },
    reset: fit
  };
}

function showFigure(id, pin, force = false) {
  if (figurePinned && !pin && !force) return;
  const ref = referenceRegistry.get(id);
  const figure = ref && figureRegistry.get(ref.figure_id);
  if (!figure) return;
  activeFigureReference = id;
  if (pin) figurePinned = true;
  const viewer = byId('figure-viewer');
  viewer.classList.add('open');
  viewer.replaceChildren(el('h2', ref.label));
  appendFigureSelector(viewer, id);
  viewer.append(el('p', `${figure.document.toUpperCase()} · PDF ${figure.pdf_page} · printed ${figure.printed_page || 'Not reported'} · ${tr(figure.extraction_status)}`, 'figure-meta'));
  const toolbar = el('div', undefined, 'figure-toolbar');
  const button = (label, action) => {
    const item = el('button', label);
    item.addEventListener('click', action);
    toolbar.append(item);
    return item;
  };
  let canvas;
  button(figurePinned ? text('Unpin', '고정 해제') : text('Pin', '고정'), () => {
    figurePinned = !figurePinned;
    showFigure(id, false, true);
  });
  button(text('Enlarge', '확대 화면'), () => enlargeFigure(figure, ref)).disabled = !figure.image.data_uri;
  button('+', () => canvas?.zoom(1.25));
  button('−', () => canvas?.zoom(.8));
  button(text('Fit', '맞춤'), () => canvas?.reset());
  if (ref.panel_ids.length) button(figurePanelMode ? text('Full Figure', '전체 Figure') : text('Selected panels', '선택 패널'), () => {
    figurePanelMode = !figurePanelMode;
    showFigure(id, false, true);
  });
  button(text('Close', '닫기'), () => {
    viewer.classList.remove('open');
    figurePinned = false;
    viewer.replaceChildren(el('h2', 'Figure Viewer'), el('p', text('Select a Figure reference.', 'Figure 참조를 선택하세요.')));
  });
  viewer.append(toolbar);
  if (figure.image.data_uri) {
    canvas = figureCanvas(figure, ref.panel_ids, figurePanelMode);
    viewer.append(canvas.element);
  } else viewer.append(el('p', text('Original image unavailable.', '원문 이미지를 추출하지 못했습니다.') + ' ' + figure.note));
  if (ref.panel_ids.some(panelId => figure.panels.find(item => item.id === panelId)?.extraction_status !== 'verified')) {
    viewer.append(el('p', text('Panel bounds are unverified. Showing the whole original Figure.',
      '패널 경계를 검증하지 못해 원문 Figure 전체를 표시합니다.'), 'provenance-note'));
  }
  const caption = el('details', undefined, 'caption');
  caption.append(el('summary', text('Original caption', '원문 캡션')), el('p', figure.caption));
  viewer.append(caption, el('p', figure.note, 'figure-meta'));
}

function enlargeFigure(figure, ref) {
  let dialog = byId('figure-modal');
  if (!dialog) {
    dialog = el('dialog', undefined, 'figure-modal');
    dialog.id = 'figure-modal';
    document.body.append(dialog);
  }
  dialog.replaceChildren(el('h2', ref.label));
  const canvas = figureCanvas(figure, ref.panel_ids, figurePanelMode);
  const tools = el('div', undefined, 'figure-toolbar');
  for (const [label, action] of [
      ['+', () => canvas.zoom(1.25)],
      ['−', () => canvas.zoom(.8)],
      [text('Fit', '맞춤'), () => canvas.reset()],
      [text('Close enlargement', '확대 닫기'), () => dialog.close()]
    ]) {
    const button = el('button', label);
    button.addEventListener('click', action);
    tools.append(button);
  }
  dialog.append(tools, canvas.element);
  dialog.showModal();
}

function appendFigureSelector(viewer, selected) {
  const select = el('select', undefined, 'figure-selector');
  select.setAttribute('aria-label', 'Original Figure registry');
  const placeholder = el('option', text('Browse original Figures / Tables', 'Original Figures / Tables'));
  placeholder.value = '';
  select.append(placeholder);
  for (const figure of figureRegistry.values()) {
    const ref = [...referenceRegistry.values()].find(item => item.figure_id === figure.id && !item.panel_ids.length);
    if (!ref) continue;
    const option = el('option', figure.label + ' · ' + figure.document.toUpperCase());
    option.value = ref.id;
    option.selected = selected === ref.id;
    select.append(option);
  }
  select.addEventListener('change', () => {
    if (select.value) showFigure(select.value, true);
  });
  viewer.append(select);
}

function paddedPanelBounds(bounds, image) {
  // Preserve axis labels and legends around an inspected panel. Full Figure remains available.
  const px = Math.max(0.015, 12 / image.width);
  const py = Math.max(0.015, 12 / image.height);
  const x = Math.max(0, bounds.x - px),
    y = Math.max(0, bounds.y - py);
  return {
    x,
    y,
    width: Math.min(1, bounds.x + bounds.width + px) - x,
    height: Math.min(1, bounds.y + bounds.height + py) - y
  };
}

function evidenceDimensions(edge) {
  const table = el('table', undefined, 'evidence-dimensions');
  const body = el('tbody');
  for (const [label, value] of [
      ['Evidence origin', edge.evidence_origin],
      ['Evidence type', edge.evidence_type],
      ['Logical relation', edge.logical_relation],
      ['Directness', edge.directness],
      ['Evidence sufficiency', edge.evidence_sufficiency]
    ]) {
    const row = el('tr');
    row.append(el('th', label), el('td', dimensionLabel(value)));
    body.append(row);
  }
  table.append(body);
  return table;
}

function dimensionLabel(value) {
  return ({
    experiment: 'Experiment',
    calculation: 'Calculation',
    simulation: 'Simulation',
    literature: 'Literature',
    observation: 'Observation',
    measurement: 'Measurement',
    fitting: 'Fitting',
    prediction: 'Prediction',
    model_estimate: 'Model-dependent estimate',
    direct: 'Direct',
    indirect: 'Indirect',
    supports: 'Supports',
    limits: 'Limits',
    refutes: 'Refutes',
    depends_on: 'Depends on',
    sufficient: 'Sufficient',
    partial: 'Partial',
    insufficient: 'Insufficient',
    not_assessed: 'Not assessed',
    not_applicable: 'Not applicable'
  })[value] || value;
}

function edgeDimensionSummary(edge) {
  return `${dimensionLabel(edge.evidence_origin)} / ${dimensionLabel(edge.evidence_type)} / ${dimensionLabel(edge.logical_relation)} / ${dimensionLabel(edge.directness)} / ${dimensionLabel(edge.evidence_sufficiency)}`;
}
