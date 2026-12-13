const questionContent = (() => {
  function escapeHTML(value){
    return String(value == null ? '' : value).replace(/[&<>"]/g, char =>
      ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[char]));
  }

  function hasText(value){
    return typeof value === 'string' && Boolean(value.trim());
  }

  function fallback(question, label){
    return question.img
      ? `<img class="qimg" loading="lazy" src="${escapeHTML(question.img)}" alt="${escapeHTML(label)}">`
      : '<p role="status">這一題暫時無法顯示。</p>';
  }

  function tableHTML(table){
    const {caption, headers, rows} = table;
    if(!Array.isArray(headers) || !headers.length || !Array.isArray(rows) || !rows.length ||
       !rows.every(row => Array.isArray(row) && row.length === headers.length)) return null;
    return `<div class="qtablewrap"><table class="qtable">
      <caption>${escapeHTML(caption)}</caption>
      <thead><tr>${headers.map(cell => `<th scope="col">${escapeHTML(cell)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${escapeHTML(label)}</th>
        ${cells.map(cell => `<td>${escapeHTML(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  function block(data){
    if(!hasText(data.stem)) return null;
    let visual = '';
    if('svg' in data || 'figure_alt' in data){
      if(!hasText(data.svg) || !data.svg.startsWith('<svg ') || !hasText(data.figure_alt)) return null;
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data.svg);
      visual = `<img class="qimg qfigure" src="${src}" alt="${escapeHTML(data.figure_alt)}">`;
    }else if('table' in data){
      visual = data.table && tableHTML(data.table);
      if(visual == null) return null;
    }
    return `<p class="qstem">${escapeHTML(data.stem)}</p>${visual}`;
  }

  function render(question, label = question.id){
    const web = question.web;
    if(!web) return fallback(question, label);
    const body = block(web);
    if(body == null) return fallback(question, label);
    let passage = '';
    if(web.passage_id){
      const passageBody = web.passage && block(web.passage);
      if(!passageBody) return fallback(question, label);
      passage = `<section class="qpassage" aria-label="共用題幹">${passageBody}</section>`;
    }
    const choices = question.type === 'choice';
    const items = choices ? web.options : web.parts;
    if(!Array.isArray(items) || (choices && items.length !== 4) || !items.every(hasText)){
      return fallback(question, label);
    }
    const list = items.map((item, index) =>
      `<li>${choices ? '(' + 'ABCD'[index] + ') ' : ''}${escapeHTML(item)}</li>`).join('');
    return `<div class="qweb" data-fallback-src="${escapeHTML(question.img)}"
      data-fallback-label="${escapeHTML(label)}">${passage}${body}<ul class="qoptions">${list}</ul></div>`;
  }

  // 動態產生的題卡使用同一個捕捉階段監聽器。SVG 失敗時沿用原題圖。
  document.addEventListener('error', event => {
    const img = event.target;
    if(!img.matches?.('img.qfigure')) return;
    const card = img.closest('.qweb');
    if(card?.dataset.fallbackSrc){
      card.outerHTML = fallback({img:card.dataset.fallbackSrc}, card.dataset.fallbackLabel);
    }else{
      img.outerHTML = '<p role="status">附圖暫時無法顯示。</p>';
    }
  }, true);

  return render;
})();
