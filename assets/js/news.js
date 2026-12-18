(function () {
  'use strict';
  const containers = Array.from(document.querySelectorAll('[data-news-list]'));
  if (!containers.length) return;
  const siteRoot = new URL(document.body.dataset.root || './', document.baseURI);
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function localUrl(value, prefix, extension) {
    try {
      const url = new URL(value, siteRoot);
      if (url.origin !== siteRoot.origin || !url.pathname.startsWith(new URL(prefix, siteRoot).pathname) || !url.pathname.endsWith(extension)) return null;
      return url;
    } catch (_) { return null; }
  }
  function valid(record) {
    return record && record.status === 'published' && record.country === 'Portugal' &&
      typeof record.title === 'string' && typeof record.subtitle === 'string' && typeof record.excerpt === 'string' && typeof record.category === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(record.publishedAt || '') && Number.isFinite(record.order) &&
      localUrl(record.url, 'news/portugal/', '.html') && localUrl(record.image, 'imagens/', '.webp');
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function card(record, featured) {
    const target = localUrl(record.url, 'news/portugal/', '.html');
    const article = element('article', 'news-card' + (featured ? ' news-card--featured' : ''));
    const media = element('div', 'news-media');
    const placeholder = element('div', 'news-placeholder'); placeholder.setAttribute('aria-hidden', 'true');
    placeholder.append(element('span', '', 'ImigraEuropa'), element('strong', '', record.category));
    const image = element('img'); image.alt = 'Imagem sobre ' + record.category.toLowerCase() + ' em Portugal';
    image.loading = 'lazy'; image.decoding = 'async';
    image.addEventListener('load', () => { image.hidden = false; placeholder.hidden = true; });
    image.addEventListener('error', () => { image.hidden = true; placeholder.hidden = false; });
    image.src = localUrl(record.image, 'imagens/', '.webp').href;
    media.append(placeholder, image);
    const body = element('div', 'news-card-body');
    const meta = element('div', 'news-card-meta');
    const date = element('time', '', record.publishedAt.split('-').reverse().join('/')); date.dateTime = record.publishedAt;
    meta.append(element('span', '', record.category), date);
    const h = element('h3'); const title = element('a', '', record.title); title.href = target.href; h.append(title);
    const actions = element('div', 'news-card-actions');
    const read = element('a', 'news-card-read', 'Ler mais →'); read.href = target.href; read.setAttribute('aria-label', 'Ler mais: ' + record.title);
    const share = element('a', 'news-card-share', 'Compartilhar');
    const wa = new URL('https://wa.me/'); wa.searchParams.set('text', record.title + '\n' + target.href);
    share.href = wa.href; share.target = '_blank'; share.rel = 'noopener noreferrer';
    share.setAttribute('aria-label', 'Compartilhar no WhatsApp: ' + record.title);
    actions.append(read, share);
    body.append(meta, h, element('p', 'news-card-subtitle', record.subtitle), element('p', 'news-card-excerpt', record.excerpt), actions);
    article.append(media, body); return article;
  }
  fetch(new URL('assets/data/news.json', siteRoot).href).then(response => {
    if (!response.ok) throw new Error('Notícias indisponíveis');
    return response.json();
  }).then(data => {
    if (!data || !Array.isArray(data.items)) throw new Error('Formato inválido');
    const seen = new Set();
    const records = data.items.filter(valid).filter(record => {
      if (seen.has(record.url)) return false; seen.add(record.url); return true;
    }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.order - b.order);
    if (!records.length) return; // Preserve HTML fallback if the inventory is unusable.
    containers.forEach(container => {
      const limit = Number(container.dataset.newsLimit) || 0;
      const scope = container.closest('[data-news-scope]');
      const form = scope && scope.querySelector('[data-news-filters]');
      const query = form && form.querySelector('[data-news-query]');
      const category = form && form.querySelector('[data-news-category]');
      const count = scope && scope.querySelector('[data-news-count]');
      if (category) Array.from(new Set(records.map(r => r.category))).sort((a, b) => a.localeCompare(b, 'pt-BR')).forEach(value => {
        const option = element('option', '', value); option.value = value; category.append(option);
      });
      function render() {
        const words = normalize(query ? query.value : '').split(/\s+/).filter(Boolean);
        const matches = records.filter(record => (!category || !category.value || record.category === category.value) &&
          words.every(word => normalize([record.title, record.subtitle, record.excerpt, record.category].join(' ')).includes(word)));
        const selected = limit ? matches.slice(0, limit) : matches;
        const fragment = document.createDocumentFragment();
        selected.forEach((record, i) => fragment.append(card(record, i === 0 && !words.length && (!category || !category.value))));
        if (!selected.length) fragment.append(element('p', 'news-empty', 'Nenhuma notícia encontrada. Tente outro assunto ou tema.'));
        container.replaceChildren(fragment);
        if (count) count.textContent = matches.length + (matches.length === 1 ? ' notícia' : ' notícias');
      }
      if (form) {
        form.hidden = false;
        form.addEventListener('submit', event => { event.preventDefault(); render(); });
        query.addEventListener('input', render); category.addEventListener('change', render);
      }
      render();
    });
  }).catch(() => { /* Keep complete, linked static cards already present in HTML. */ });
})();
