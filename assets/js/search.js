(function () {
  'use strict';
  const form = document.querySelector('#search-form');
  if (!form) return;
  const query = form.querySelector('#search-query');
  const country = form.querySelector('#search-country');
  const category = form.querySelector('#search-category');
  const output = document.querySelector('#search-results');
  const count = document.querySelector('#search-count');
  const error = document.querySelector('#search-error');
  const more = document.createElement('button');
  more.type = 'button'; more.className = 'btn'; more.hidden = true;
  output.after(more);
  const pageSize = 20;
  let records = [], found = [], shown = 0, loaded = false, timer;
  const normalize = value => String(value || '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  function option(select, value) {
    if (!value || Array.from(select.options).some(o => o.value === value)) return;
    const o = document.createElement('option'); o.value = value; o.textContent = value; select.append(o);
  }
  function syncUrl() {
    const url = new URL(location.href);
    [['q', query.value.trim()], ['country', country.value], ['category', category.value]].forEach(([key, value]) => {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    });
    try { history.replaceState(null, '', url.pathname + url.search + url.hash); } catch (_) { /* Optional on local previews. */ }
  }
  function appendPage() {
    found.slice(shown, shown + pageSize).forEach(({ record: r }) => {
      const article = document.createElement('article'); article.className = 'card';
      const h = document.createElement('h2'); const a = document.createElement('a');
      a.href = r.url; a.textContent = r.title; h.append(a);
      const p = document.createElement('p'); p.textContent = r.description;
      const meta = document.createElement('p'); meta.className = 'muted';
      meta.textContent = [r.country, r.category].filter(Boolean).join(' · ');
      article.append(h, p, meta); output.append(article);
    });
    shown = Math.min(shown + pageSize, found.length);
    more.hidden = shown >= found.length;
    more.textContent = 'Mostrar mais resultados (' + shown + ' de ' + found.length + ')';
  }
  function render(updateUrl) {
    if (!loaded) return;
    const term = normalize(query.value), words = term.split(' ').filter(Boolean);
    found = records.filter(r => (!country.value || r.country === country.value) &&
      (!category.value || r.category === category.value)).map(r => {
      const title = normalize(r.title), keys = normalize((r.keywords || []).join(' '));
      const text = normalize([r.title, r.description, r.category, keys].join(' '));
      if (!words.every(word => text.includes(word))) return null;
      let score = 0;
      if (term) {
        if (title === term) score += 100;
        if (title.startsWith(term)) score += 40;
        if (title.includes(term)) score += 20;
        words.forEach(word => { if (title.includes(word)) score += 5; if (keys.includes(word)) score += 2; });
      }
      return { record: r, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.record.title.localeCompare(b.record.title, 'pt-BR'));
    output.replaceChildren(); shown = 0;
    count.textContent = found.length + ' resultado' + (found.length === 1 ? '' : 's');
    if (!found.length) {
      const p = document.createElement('p');
      p.textContent = 'Nenhum resultado encontrado. Tente outras palavras ou ajuste os filtros.';
      output.append(p); more.hidden = true;
    } else appendPage();
    if (updateUrl) syncUrl();
  }
  fetch('assets/data/search-index.json').then(response => {
    if (!response.ok) throw new Error('Índice indisponível');
    return response.json();
  }).then(data => {
    if (!Array.isArray(data)) throw new Error('Índice inválido');
    records = data.filter(r => {
      if (!r || r.status !== 'published' || typeof r.url !== 'string' || typeof r.title !== 'string') return false;
      try { const url = new URL(r.url, location.href); return url.origin === location.origin && /^https?:$/.test(url.protocol); }
      catch (_) { return false; }
    });
    Array.from(new Set(records.map(r => r.country).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')).forEach(v => option(country, v));
    Array.from(new Set(records.map(r => r.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')).forEach(v => option(category, v));
    const initial = new URLSearchParams(location.search);
    if (initial.has('q')) query.value = initial.get('q');
    [country, category].forEach(select => {
      const value = initial.get(select === country ? 'country' : 'category');
      if (value && Array.from(select.options).some(o => o.value === value)) select.value = value;
    });
    loaded = true; error.textContent = ''; render(false);
  }).catch(() => {
    count.textContent = ''; more.hidden = true;
    error.textContent = 'Não foi possível carregar a pesquisa. Atualize a página ou navegue pelo menu de categorias.';
  });
  form.addEventListener('submit', event => { event.preventDefault(); clearTimeout(timer); render(true); });
  query.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => render(true), 180); });
  [country, category].forEach(select => select.addEventListener('change', () => { clearTimeout(timer); render(true); }));
  more.addEventListener('click', appendPage);
})();
