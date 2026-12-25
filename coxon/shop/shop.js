(() => {
  'use strict';
  const data = window.GOKZ_CATALOGUE || window.COXON_CATALOGUE;
  if (!data || !Array.isArray(data.products)) return;
  const categories = data.categories || [];
  const products = data.products;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const image = (name) => '../assets/images/' + name;
  const categoryName = (id) => categories.find(c => c.id === id)?.name || 'Parts';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icons = {
    search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.5 4.5"/>',
    chat: '<path d="M20.8 11.7a8.5 8.5 0 0 1-8.8 8.4 9 9 0 0 1-4.1-1L3 20.5l1.3-4.6A8.4 8.4 0 0 1 3 11.7a8.9 8.9 0 0 1 17.8 0Z"/><path d="M8.4 7.5c.4-.3.9-.1 1.1.3l1 2.1-.7.8c.8 1.6 1.9 2.6 3.6 3.2l.8-.9 2 .9c.4.2.5.7.3 1.1-.5.9-1.7 1.2-2.7.9-3.7-1-6.1-3.5-6.5-6.1-.2-1 .1-1.9 1.1-2.3Z"/>',
    'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    'arrow-left': '<path d="M20 12H5m6-6-6 6 6 6"/>',
    'arrow-up': '<path d="M6 18 18 6M8 6h10v10"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    zoom: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.5 4.5M8 10.8h5.6m-2.8-2.8v5.6"/>'
  };
  const icon = (name) => '<span data-icon="' + name + '"></span>';
  function fillIcons(root = document) {
    $$('[data-icon]', root).forEach(el => {
      if (el.firstElementChild) return;
      const path = icons[el.dataset.icon];
      if (path) el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + path + '</svg>';
    });
  }

  // Only direct, valid WhatsApp Business links are accepted. No invented endpoint.
  function whatsappLink(raw) {
    if (!raw) return '';
    try {
      const u = new URL(raw);
      const host = u.hostname.toLowerCase();
      if (u.protocol === 'https:' && (host === 'wa.me' || host === 'whatsapp.com' || host.endsWith('.whatsapp.com'))) return u.href;
    } catch (_) {}
    return '';
  }

  const dialog = $('#enquiry-dialog');
  let lastFocus = null;
  function showEnquiry(product, trigger) {
    if (!dialog) return;
    lastFocus = trigger || document.activeElement;
    $('#enquiry-title', dialog).textContent = product ? product.name : 'Contact Gokz Automotive';
    $('.dialog-explanation', dialog).textContent = product
      ? "This product’s WhatsApp catalogue link hasn’t been added yet. You can copy the enquiry message for now."
      : "The Gokz Automotive WhatsApp Business link hasn’t been added yet. You can copy the enquiry message for now.";
    $('#enquiry-message', dialog).value = product
      ? 'Hi Gokz Automotive, I’d like more details about the ' + product.name + '. Please share availability, price and fitment options for my vehicle.'
      : 'Hi Gokz Automotive, I’d like help finding aftermarket parts for my vehicle.';
    $('.copy-status', dialog).textContent = '';
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open','');
  }
  function openGeneral(trigger) {
    const url = whatsappLink(data.whatsappUrl);
    if (url) window.location.assign(url); else showEnquiry(null, trigger);
  }
  if (dialog) {
    $('.close-dialog', dialog)?.addEventListener('click', () => dialog.close ? dialog.close() : dialog.removeAttribute('open'));
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
      }
    });
    dialog.addEventListener('close', () => lastFocus?.focus());
    $('.copy-enquiry',dialog)?.addEventListener('click', async () => {
      const textarea = $('#enquiry-message',dialog);
      const status = $('.copy-status',dialog);
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(textarea.value);
        else { textarea.select(); if (!document.execCommand('copy')) throw Error('Copy unavailable'); }
        status.textContent = 'Enquiry message copied.';
      } catch (_) {
        textarea.select();
        status.textContent = 'Select and copy the message.';
      }
    });
  }

  const query = new URLSearchParams(location.search);
  function returnQuery() {
    const p = new URLSearchParams();
    const category = query.get('category');
    const term = query.get('q');
    if (categories.some(c => c.id === category)) p.set('category', category);
    if (term) p.set('q',term);
    const sort = query.get('sort');
    if (['name-asc','name-desc'].includes(sort)) p.set('sort',sort);
    return p;
  }
  function catalogueURL(category = '') {
    const p = returnQuery();
    if (category) { p.set('category',category); p.delete('q'); }
    return './' + (p.toString() ? '?' + p.toString() : '') + '#catalogue';
  }
  function productURL(product, state) {
    const p = new URLSearchParams({id:product.id});
    if (state?.category && state.category !== 'all') p.set('category',state.category);
    if (state?.term) p.set('q',state.term);
    if (state?.sort && state.sort !== 'featured') p.set('sort',state.sort);
    return 'product.html?' + p.toString();
  }
  function enquiryMarkup(product, detail = false) {
    const url = whatsappLink(product.whatsappUrl);
    const classes = detail ? 'primary-button detail-cta' : 'enquiry-button';
    const contents = icon('chat') + '<span>Get more details</span>' + icon('arrow-up');
    const label = 'Get more details about ' + product.name + ' on WhatsApp';
    return url
      ? '<a class="' + classes + '" href="' + esc(url) + '" aria-label="' + esc(label) + '">' + contents + '</a>'
      : '<button type="button" class="' + classes + '" data-enquire="' + esc(product.id) + '" aria-label="' + esc(label) + '">' + contents + '</button>';
  }

  function productCard(product, index, state) {
    const url = esc(productURL(product,state));
    return '<article class="product-card grid-enter" style="--i:' + Math.min(index,8) + '">' +
      '<a class="product-photo" href="' + url + '" aria-label="View ' + esc(product.name) + '">' +
      '<img src="' + esc(image(product.image)) + '" alt="' + esc(product.name) + '" loading="' + (index < 4 ? 'eager' : 'lazy') + '" decoding="async" width="640" height="480">' +
      '<span class="photo-arrow">' + icon('arrow-up') + '</span></a>' +
      '<div class="card-info"><p class="card-category">' + esc(categoryName(product.category)) + '</p>' +
      '<h3><a href="' + url + '">' + esc(product.name) + '</a></h3><p class="card-caption">' + esc(product.caption) + '</p>' +
      enquiryMarkup(product) + '</div></article>';
  }

  function renderCatalogue() {
    const grid = $('#product-grid');
    if (!grid) return;
    const input = $('#search-input');
    const sort = $('#sort-select');
    const tabs = $('#filter-tabs');
    const rail = $('#category-rail');
    const clear = $('#clear-search');
    const choices = [{id:'all',name:'All parts'},...categories];
    const requested = query.get('category');
    const state = {
      category: choices.some(c => c.id === requested) ? requested : 'all',
      term: query.get('q') || '',
      sort: ['name-asc','name-desc'].includes(query.get('sort')) ? query.get('sort') : 'featured'
    };
    rail.innerHTML = categories.map(cat => '<button type="button" data-category="' + esc(cat.id) + '" aria-pressed="false"><img src="' + esc(image(cat.image)) + '" alt="" width="90" height="65" decoding="async"><span class="category-name">' + esc(cat.name) + '</span>' + icon('arrow-right') + '</button>').join('');
    tabs.innerHTML = choices.map(cat => '<button type="button" data-category="' + esc(cat.id) + '" aria-pressed="false">' + esc(cat.name) + '</button>').join('');
    input.value = state.term;
    sort.value = state.sort;
    fillIcons();

    function syncURL() {
      const p = new URLSearchParams();
      if (state.category !== 'all') p.set('category',state.category);
      if (state.term) p.set('q',state.term);
      if (state.sort !== 'featured') p.set('sort',state.sort);
      history.replaceState(null,'',location.pathname + (p.toString() ? '?' + p.toString() : '') + location.hash);
    }
    function render(updateUrl = true) {
      const terms = state.term.toLowerCase().trim().split(/\s+/).filter(Boolean);
      let found = products.filter(p => {
        if (state.category !== 'all' && p.category !== state.category) return false;
        const str = (p.name + ' ' + p.caption + ' ' + categoryName(p.category) + ' ' + p.description).toLowerCase();
        return terms.every(term => str.includes(term));
      });
      if (state.sort === 'name-asc') found.sort((a,b) => a.name.localeCompare(b.name));
      if (state.sort === 'name-desc') found.sort((a,b) => b.name.localeCompare(a.name));
      grid.innerHTML = found.map((p,i) => productCard(p,i,state)).join('');
      $('#results-count').textContent = found.length + (found.length === 1 ? ' item' : ' items');
      $('#empty-state').hidden = found.length > 0;
      clear.hidden = !state.term;
      $$('[data-category]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === state.category)));
      fillIcons(grid);
      if (updateUrl) syncURL();
    }

    function scrollCatalogue() {
      $('#catalogue').scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});
    }
    rail.addEventListener('click', e => {
      const button = e.target.closest('[data-category]');
      if (!button) return;
      state.category = button.dataset.category; state.term = ''; input.value = '';
      render(); scrollCatalogue();
    });
    tabs.addEventListener('click', e => {
      const button = e.target.closest('[data-category]');
      if (!button) return;
      state.category = button.dataset.category;
      render();
    });
    input.addEventListener('input',() => { state.term = input.value; state.category = 'all'; render(); });
    $('#search-form').addEventListener('submit',event => { event.preventDefault(); state.term = input.value; state.category = 'all'; render(); scrollCatalogue(); });
    clear.addEventListener('click',() => { input.value = ''; state.term = ''; render(); input.focus(); });
    sort.addEventListener('change',() => { state.sort = sort.value; render(); });
    $('#reset-filters').addEventListener('click',() => {
      state.category = 'all'; state.term = ''; state.sort = 'featured'; input.value = ''; sort.value = 'featured'; render();
    });
    render(false);
  }

  function renderDetail() {
    const mount = $('#detail-mount');
    if (!mount) return;
    const p = products.find(item => item.id === query.get('id'));
    if (!p) {
      mount.innerHTML = '<section class="section-shell empty-state"><h1>Product not found</h1><p>Explore the rest of the Gokz Automotive collection.</p><a class="primary-button" href="./">Back to catalogue</a></section>';
      return;
    }
    document.title = p.name + ' | Gokz Automotive';
    const src = esc(image(p.image));
    const category = esc(categoryName(p.category));
    const back = esc(catalogueURL());
    const detailRows = Object.entries({Category: categoryName(p.category),...(p.details || {})}).map(([label,value]) =>
      '<div class="spec-row"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>').join('');
    const sameCategory = products.filter(item => item.id !== p.id && item.category === p.category);
    const related = [...sameCategory,...products.filter(item => item.id !== p.id && item.category !== p.category)].slice(0,4);
    const state = {category:query.get('category'),term:query.get('q'),sort:query.get('sort')};
    mount.innerHTML =
      '<nav class="detail-crumb" aria-label="Breadcrumb"><a href="' + back + '">Catalogue</a><span aria-hidden="true">/</span><a href="' + esc(catalogueURL(p.category)) + '">' + category + '</a><span aria-hidden="true">/</span><span>' + esc(p.name) + '</span></nav>' +
      '<section class="detail-layout"><div class="detail-gallery"><button type="button" class="main-image" aria-label="Zoom product image" aria-pressed="false"><img src="' + src + '" alt="' + esc(p.name) + '" width="760" height="760" decoding="async"><span class="zoom-mark">' + icon('zoom') + '</span></button>' +
      '<div class="gallery-options" role="group" aria-label="Product image views"><button type="button" data-gallery-zoom="false" aria-label="Full product view" aria-pressed="true"><img src="' + src + '" alt=""></button><button class="zoom-thumb" type="button" data-gallery-zoom="true" aria-label="Close-up product view" aria-pressed="false"><img src="' + src + '" alt=""></button></div><p class="gallery-caption">Select the image to inspect the detail.</p></div>' +
      '<div class="detail-content"><p class="eyebrow">' + category + '</p><h1>' + esc(p.name) + '</h1><p class="detail-caption">' + esc(p.caption) + '</p><p class="detail-description">' + esc(p.description) + '</p><dl class="spec-list">' + detailRows + '</dl>' +
      enquiryMarkup(p,true) + '<p class="detail-help">Continue to WhatsApp for availability, fitment and pricing.</p><a class="detail-back" href="' + back + '">' + icon('arrow-left') + ' Back to catalogue</a></div></section>' +
      '<section class="related section-shell"><p class="eyebrow">EXPLORE MORE</p><h2>Related parts<span class="heading-dot">.</span></h2><div class="product-grid">' + related.map((item,i)=>productCard(item,i,state)).join('') + '</div></section>' +
      '<div class="mobile-cta">' + enquiryMarkup(p,true) + '</div>';
    $('.back-header').href = catalogueURL();
    const gallery = $('.main-image',mount);
    function zoom(isZoomed) {
      gallery.classList.toggle('zoomed',isZoomed);
      gallery.setAttribute('aria-pressed',String(isZoomed));
      gallery.setAttribute('aria-label',isZoomed?'Zoom out of product image':'Zoom product image');
      $$('[data-gallery-zoom]',mount).forEach(button => button.setAttribute('aria-pressed', String(button.dataset.galleryZoom === String(isZoomed))));
    }
    gallery.addEventListener('click',()=>zoom(!gallery.classList.contains('zoomed')));
    $$('[data-gallery-zoom]',mount).forEach(button=>button.addEventListener('click',()=>zoom(button.dataset.galleryZoom === 'true')));
    fillIcons(mount);
  }

  document.addEventListener('click',event => {
    const button = event.target.closest('[data-enquire],[data-whatsapp-general]');
    if (!button) return;
    if (button.hasAttribute('data-whatsapp-general')) { openGeneral(button); return; }
    const p = products.find(item => item.id === button.dataset.enquire);
    if (p) showEnquiry(p,button);
  });
  fillIcons();
  if (document.body.dataset.page === 'product') renderDetail(); else renderCatalogue();

  // Subtle top scroll progress bar
  const progressBar = document.getElementById('shop-progress-bar');
  if (progressBar) {
    const syncBar = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4) + ')';
    };
    window.addEventListener('scroll', syncBar, { passive: true });
    syncBar();
  }

  // Cursor-tracking studio spotlight sheen on every product card
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest('.product-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
    card.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
  }, { passive: true });
})();
