'use strict';

const $ = (selector) => document.querySelector(selector);
const main = $('#main');
const popup = $('#popup');
const movie = (id) => movies.find((m) => m.id === Number(id));
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const symbols = {
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  video: '<rect x="2" y="4" width="20" height="15" rx="3"/><path d="M8 22h8M10 9l5 3-5 3z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  history: '<path d="M3 11a9 9 0 1 1 2 7M3 5v6h5m4-4v5l3 2"/>',
  star: '<path fill="currentColor" d="m12 2 3 6.4 7 1-5 4.9 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-4.9 7-1z"/>',
  play: '<path fill="currentColor" d="M6 4a1 1 0 0 1 1.5-.9l13 8a1 1 0 0 1 0 1.8l-13 8A1 1 0 0 1 6 20z"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  home: '<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  rank: '<path d="M3 20V10h6v10zm6 0V4h6v16zm6 0v-7h6v7z"/>',
  list: '<path d="M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-4z"/>',
  heart: '<path d="M12 21 3.8 12C-1 6.2 6.5-.5 12 6c5.5-6.5 13 .2 8.2 6z"/>',
  eye: '<path d="M2 12Q12-4 22 12 12 28 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pen: '<path d="m4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  shuffle: '<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/>',
  spark:
    '<path fill="currentColor" stroke="none" d="M10 2Q11 11 20 12Q11 13 10 22Q9 13 0 12Q9 11 10 2M19 0Q20 4 24 5Q20 6 19 10Q18 6 14 5Q18 4 19 0"/>',
};
const icon = (name) =>
  `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`;
const action = (act, label, glyph, cls = 'btn', id = '') =>
  `<button type="button" class="${cls}" data-act="${act}" data-id="${id}">${glyph ? icon(glyph) : ''}${label}</button>`;
const round = (act, label, glyph) =>
  `<button class="icon round" data-act="${act}" aria-label="${label}">${icon(glyph)}</button>`;
// Shared navigation and storage
const tabs = {
  home: ['首页', 'home'],
  catalog: ['电影库', 'grid'],
  rank: ['排行榜', 'rank'],
  list: ['我的片单', 'list'],
};
$('nav').innerHTML = Object.entries(tabs)
  .map(
    ([key, [label, glyph]]) =>
      `<a href="#${key}">${icon(glyph)}${key === 'list' ? '<span class="desktop-only">我的片单</span><span class="mobile-only">片单</span>' : label}</a>`,
  )
  .join('');
$('nav').insertAdjacentHTML(
  'beforeend',
  '<a class="mobile-only" href="#profile">' + icon('person') + '我的</a>',
);
$('.search').insertAdjacentHTML('afterbegin', icon('search'));
$('.history').innerHTML = icon('history');

const featured = [5, 1, 9, 13];
const order = [
  1, 9, 2, 16, 8, 4, 5, 21, 13, 23, 15, 14, 3, 24, 19, 20, 7, 18, 17, 10, 6, 12, 11, 22,
].map(movie);
const collections = [
  { title: '梦境与现实', cover: 8, ids: [8, 18, 14, 5, 1, 3] },
  { title: '色彩的冒险', cover: 16, ids: [16, 4, 9, 15, 17, 13] },
  { title: '生活的微光', cover: 21, ids: [21, 24, 20, 22, 12, 18] },
];
const genres = ['全部', ...new Set(order.flatMap((m) => m.genres))];
const hotGenres = ['全部', '科幻', '剧情', '动画', '动作', '喜剧'];
let slide = 0,
  hot = '全部',
  page,
  params,
  toastTimer;
function notify(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2300);
}

// Only read legacy keys on the first visit. Leave the original records intact.
const storageKey = 'movieapp_library_v2';
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
const array = (value) => (Array.isArray(value) ? value : []);
const ids = (value) => [...new Set(array(value).filter((id) => Number.isInteger(id) && movie(id)))];
function restore() {
  const saved = read(storageKey) || {};
  const legacy = array(read('movieapp_favorites'))
    .map((m) => m?.id)
    .reverse();
  const data = {
    favorite: ids(saved.favorite ?? legacy),
    want: ids(saved.want),
    seen: ids(saved.seen),
    history: ids(saved.history),
    notes: {},
    progress: {},
    queries: array(saved.queries ?? read('movieapp_searchHistory'))
      .filter((t) => typeof t === 'string')
      .slice(0, 10),
    name: typeof saved.name === 'string' ? saved.name.slice(0, 20) : '电影爱好者',
  };
  for (const { id } of movies) {
    const note = saved.notes?.[id];
    if (
      typeof note?.text === 'string' &&
      Number.isInteger(note.score) &&
      note.score >= 0 &&
      note.score <= 5
    )
      data.notes[id] = {
        score: note.score,
        text: note.text.slice(0, 500),
        updated: Number(note.updated) || 0,
      };
    const progress = saved.progress?.[id];
    if (Number.isFinite(progress?.time) && progress.time > 0) data.progress[id] = progress;
  }
  return data;
}
let data = restore();
function save(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    notify('存储不可用，本次更改仅在当前页面生效');
    return;
  }
  if (message) notify(message);
}
const prepend = (items, item) => [item, ...items.filter((v) => v !== item)];
const has = (key, id) => data[key].includes(id);
// Home, film cards and editorial shelves
const score = (m) => `<span class="score">${icon('star')}${m.rating.toFixed(1)}</span>`;
const duration = (m) =>
  `${Math.floor(m.minutes / 60)}小时${m.minutes % 60 ? (m.minutes % 60) + '分钟' : ''}`;
const metadata = (m) =>
  `<div class="meta">${score(m)}<span>${m.year}</span><span>${m.genres.join(' / ')}</span><span>${duration(m)}</span></div>`;
const wantButton = (m) =>
  action(
    'want',
    has('want', m.id) ? '已想看' : '想看',
    has('want', m.id) ? 'check' : 'plus',
    'btn want',
    m.id,
  );
const previewButton = (m) => action('trailer', '观看预告', 'play', 'btn primary', m.id);
function card(m) {
  const status = has('seen', m.id) ? '看过' : has('want', m.id) ? '想看' : '';
  return `<button class="card" data-act="film" data-id="${m.id}">
    <span class="poster"><img loading="lazy" src="${m.poster}" alt="">${score(m)}${status ? `<small>${status}</small>` : ''}</span>
    <strong>${m.title}</strong><span>${m.year} · ${m.genres.slice(0, 2).join(' / ')}</span></button>`;
}
function grid(items) {
  return `<div class="grid">${items.map(card).join('')}</div>`;
}
function chips(key, options, active) {
  return `<div class="chips">${options.map((value) => `<button data-act="${key}" data-id="${value}" aria-pressed="${active === value}">${value}</button>`).join('')}</div>`;
}
function heroCaption(m) {
  return `<div class="eyebrow">${icon('spark')}今日精选</div>
        <h1><button data-act="film" data-id="${m.id}">${m.title}</button></h1>
        <div class="english" lang="en">${m.en}</div>
        ${metadata(m)}
        <p>${m.desc}</p>
        <div class="actions">${previewButton(m)}${wantButton(m)}<button data-act="film" data-id="${m.id}" class="mobile-only film-link">详情${icon('next')}</button></div>`;
}
function hero() {
  const m = movie(featured[slide]);
  return `<img class="scene scene-${m.id}" src="assets/stills/${m.id}.jpg" fetchpriority="high" alt="">
    <div class="wrap stage">
      <div class="caption" aria-live="polite">${heroCaption(m)}
      </div>
      <div class="slider" role="group" aria-label="切换精选电影">
        ${round('prev', '上一部', 'prev')}
        ${featured.map((id, i) => `<button class="thumb" data-act="slide" data-id="${i}" aria-label="${movie(id).title}" aria-pressed="${slide === i}"><img class="scene-${id}" src="assets/stills/${id}.jpg" draggable="false" alt=""><span>${movie(id).title}</span></button>`).join('')}
        ${round('next', '下一部', 'next')}
      </div>
    </div>`;
}
function picks() {
  const featuredNow = filteredHot();
  const preference = [...new Set([...data.favorite, ...data.want, ...data.seen])].map(movie);
  const weight = (m) =>
    preference.reduce(
      (n, item) =>
        n +
        Number(m.director === item.director) * 2 +
        m.genres.filter((g) => item.genres.includes(g)).length,
      0,
    );
  return order
    .filter((m) => !preference.includes(m) && !featuredNow.includes(m))
    .sort((a, b) => weight(b) - weight(a) || b.rating - a.rating)
    .slice(0, 6);
}
const filteredHot = () => order.filter((m) => hot === '全部' || m.genres.includes(hot)).slice(0, 6);
function home() {
  return `<section id="hero" aria-label="今日精选" aria-roledescription="轮播">${hero()}</section>${shelves()}`;
}
function shelves(rec = picks()) {
  return `<div class="wrap shelves">
      <section><div class="section-head"><h2>热门电影</h2>${chips('hot', hotGenres, hot)}
        <a class="more" href="#catalog?genre=${hot}">查看全部${icon('next')}</a></div>
        ${grid(filteredHot())}</section>
      <section><div class="section-head"><h2>主题片单</h2></div>
        <div class="collections">${collections.map((c, i) => `<a href="#catalog?collection=${i}"><img loading="lazy" src="assets/stills/${c.cover}.jpg" alt=""><span>${c.title}<small>${c.ids.length} 部电影</small></span>${icon('arrow')}</a>`).join('')}</div></section>
      ${rec.length ? `<section><div class="section-head"><h2>${data.favorite.length + data.want.length + data.seen.length ? '猜你喜欢' : '高分佳作'}</h2><a class="more" href="#rank">排行榜${icon('next')}</a></div>${grid(rec)}</section>` : ''}
    </div>`;
}

// Catalog, charts and personal lists
const sorters = {
  默认顺序: null,
  评分最高: (a, b) => b.rating - a.rating,
  最新上映: (a, b) => b.year - a.year,
  最早上映: (a, b) => a.year - b.year,
  时长最短: (a, b) => a.minutes - b.minutes,
};
function dropdown(key, options) {
  return `<select aria-label="${key === 'sort' ? '排序' : '地区'}" data-param="${key}">${options.map((v) => `<option ${params.get(key) === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
}
function normalize(str) {
  return str.toLowerCase().replace(/[\s·:：.\-/]/g, '');
}
function searchMovies(q) {
  const term = normalize(q);
  if (!term) return [];
  return order.filter((m) =>
    [m.title, m.en, m.director, m.cast, m.region, m.year, m.tags, ...m.genres].some((s) =>
      normalize(String(s)).includes(term),
    ),
  );
}
function empty(text, href = '#catalog', label = '去电影库') {
  return `<div class="empty">${icon('list')}<h2>${text}</h2><a href="${href}" class="btn primary">${label}</a></div>`;
}
function row(m, i, review = false) {
  const note = data.notes[m.id];
  return `<button class="row" data-act="film" data-id="${m.id}">
    ${i ? `<b class="position">${String(i).padStart(2, '0')}</b>` : ''}
    <img src="${m.poster}" alt="" loading="lazy"><span class="row-info"><strong>${m.title}</strong>
    <span>${m.year} · ${m.genres.slice(0, 2).join(' / ')}<span class="desktop-only">${m.genres.length > 2 ? ' / ' + m.genres.slice(2).join(' / ') : ''} · ${m.minutes} 分钟</span></span>
    ${review ? `<span class="note">${note.score ? '★ ' + note.score + ' / 5　' : ''}${esc(note.text)}</span>` : `<span>${m.director}</span>`}</span>${score(m)}${icon('next')}</button>`;
}
const lists = { want: '想看', seen: '看过', favorite: '收藏', notes: '我的短评', history: '浏览历史' };
const getList = (key) =>
  key === 'notes'
    ? Object.keys(data.notes)
        .map(Number)
        .sort((a, b) => data.notes[b].updated - data.notes[a].updated)
    : data[key];
function library() {
  const key = Object.hasOwn(lists, params.get('tab')) ? params.get('tab') : 'want';
  const items = getList(key).map(movie);
  return `<div class="wrap page"><div class="title"><h1>我的片单</h1>${action('profile', '个人中心', 'pen', 'text-btn desktop-only')}</div>
    <div class="list-tabs">${Object.entries(lists)
      .map(
        ([id, label]) =>
          `<a href="#list?tab=${id}" ${id === key ? 'aria-current="page"' : ''}>${label} <small>${getList(id).length}</small></a>`,
      )
      .join('')}</div>
    ${items.length && key === 'history' ? action('clearHistory', '清空浏览历史', '', 'text-btn clear') : ''}
    ${items.length ? (key === 'notes' ? items.map((m) => row(m, 0, true)).join('') : grid(items)) : empty('这里还没有' + (key === 'notes' ? '短评' : key === 'history' ? '浏览记录' : lists[key] + '的电影'))}
    </div>`;
}
function catalog() {
  const ranked = page === 'rank';
  const q = params.get('q')?.slice(0, 80);
  const theme = collections.find((_, i) => params.get('collection') === String(i));
  const genre = params.get('genre') || '全部';
  const region = params.get('region') || '全部地区';
  const heading = ranked ? '电影排行榜' : q ? `“${esc(q)}” 的搜索结果` : theme?.title || '电影库';
  const base = theme ? theme.ids.map(movie) : q ? searchMovies(q) : order;
  const items = base.filter(
    (m) =>
      (genre === '全部' || m.genres.includes(genre)) && (region === '全部地区' || m.region === region),
  );
  const sort = ranked ? '评分最高' : params.get('sort');
  if (Object.hasOwn(sorters, sort) && sorters[sort]) items.sort(sorters[sort]);
  const regions = ['全部地区', ...new Set(base.map((m) => m.region))];
  return `<div class="wrap page ${ranked ? 'ranked' : ''}">
    ${q || theme ? '<a class="text-btn back" href="#catalog">← 全部电影</a>' : ''}
    <div class="title"><h1>${heading}</h1>${!ranked && items.length ? action('random', '随机选片', 'shuffle', 'btn compact primary') : ''}</div>
    ${chips(
      'genre',
      genres.filter((g) => g === '全部' || base.some((m) => m.genres.includes(g))),
      genre,
    )}
    <div class="toolbar"><span>${items.length} 部电影${ranked ? ' · 按片库评分排序' : ''}</span>${dropdown('region', regions)}${ranked ? '' : dropdown('sort', Object.keys(sorters))}</div>
    ${!items.length ? empty('没有找到符合条件的电影', '#' + page, '重置筛选') : ranked ? items.map((m, i) => row(m, i + 1)).join('') : grid(items)}
    </div>`;
}
// Hash navigation supports direct links and browser history.
function updateNav() {
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === '#' + page) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}
function render() {
  const [route, query] = location.hash.slice(1).split('?');
  params = new URLSearchParams(query);
  const validScreen =
    Object.hasOwn(screens, route) && (!filmPages.includes(route) || movie(params.get('id')));
  page = Object.hasOwn(tabs, route) || validScreen ? route : 'home';
  document.body.dataset.page = page;
  document.body.classList.toggle('subpage', validScreen && page !== 'profile');
  document.body.classList.toggle('home', page === 'home');
  if (!validScreen) document.title = `${tabs[page][0]} · 电影时光`;
  updateNav();
  main.innerHTML = validScreen
    ? renderScreen()
    : page === 'home'
      ? home()
      : page === 'list'
        ? library()
        : catalog();
}
function filter(key, value) {
  params.set(key, value);
  history.replaceState(history.state, '', `#${page}?${params}`);
  const offset = $('.chips')?.scrollLeft || 0;
  render();
  if ($('.chips')) $('.chips').scrollLeft = offset;
  document
    .querySelector(key === 'genre' ? '.chips [aria-pressed=true]' : `[data-param="${key}"]`)
    ?.focus({ preventScroll: true });
}
function onScroll() {
  $('#header').classList.toggle('dark', scrollY > 30);
  document.body.classList.toggle('past-cover', scrollY > 110);
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('popstate', () => activatePage());
compact.addEventListener('change', () => {
  if (compact.matches && popup.open) {
    const { type, id, q } = stack.at(-1);
    navigate(type + (id ? '?id=' + id : q ? '?q=' + encodeURIComponent(q) : ''));
  }
});
document.addEventListener('change', (e) => {
  const key = e.target.dataset.param;
  if (key) filter(key, e.target.value);
});

// Modal views share one native dialog, retaining the previous view on back.
let stack = [],
  opener,
  dirty = false,
  fileURL;
function disposeVideo() {
  const video = $('video');
  if (video && fileURL) {
    saveProgress(video);
    video.onpause = video.onended = video.onerror = video.onloadedmetadata = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(fileURL);
    fileURL = null;
  }
}
function closePopup() {
  if (!popup.open) return;
  disposeVideo();
  document.body.append($('#toast'));
  popup.close();
  stack = [];
  if (dirty) {
    const scroll = $('.chips')?.scrollLeft;
    render();
    if (scroll) $('.chips').scrollLeft = scroll;
    dirty = false;
  }
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  else if (opener?.dataset.act) {
    const target = [...document.querySelectorAll('[data-act]')].find(
      (el) => el.dataset.act === opener.dataset.act && el.dataset.id === opener.dataset.id,
    );
    (target || main).focus({ preventScroll: true });
  }
}
function back() {
  if (stack.length <= 1) return closePopup();
  stack.pop();
  drawPopup();
}
function openView(type, id) {
  if (compact.matches || Object.hasOwn(screens, page)) return navigate(type + (id ? '?id=' + id : ''));
  if (!popup.open) opener = document.activeElement;
  else {
    const prev = stack.at(-1);
    prev.scroll = popup.scrollTop;
    if (prev.type === 'film')
      prev.draft = { text: $('textarea').value, score: Number($('.stars').dataset.score) };
  }
  if (type === 'film') {
    data.history = prepend(data.history, id);
    dirty = true;
    save();
  }
  stack.push({ type, id });
  drawPopup();
}
function drawPopup() {
  disposeVideo();
  const current = stack.at(-1);
  const { type, id } = current;
  const views = {
    film: detail,
    search: searchView,
    trailer: trailerView,
    profile: profileView,
    player: playerView,
  };
  popup.className = 'view-' + type;
  const toast = $('#toast');
  popup.innerHTML = `<div class="modal-controls">${stack.length > 1 ? round('back', '返回', 'prev') : ''}${round('close', '关闭', 'close')}</div>${views[type](movie(id))}`;
  popup.append(toast);
  if (!popup.open) popup.showModal();
  popup.scrollTop = current.scroll || 0;
  if (type === 'search') {
    $('#query').value = current.q || '';
    results();
    $('#query').focus();
  } else
    (popup.querySelector('[data-act="back"]') || popup.querySelector('[data-act="close"]')).focus({
      preventScroll: true,
    });
}
function detail(m) {
  const note = stack.at(-1).draft || data.notes[m.id] || { score: 0, text: '' };
  const related = order
    .filter((n) => n.id !== m.id && n.genres.some((g) => m.genres.includes(g)))
    .slice(0, 3);
  return `<div class="detail-main"><img src="${m.poster}" alt="">
    <div><h2 id="dialog-title">${m.title}</h2><div class="subtitle">${m.en}</div>
    ${metadata(m)}<div class="actions">${previewButton(m)}${action('player', '本地播放', '', 'btn', m.id)}</div></div></div>
    <div class="flags">${flags(m)}</div>
    <p class="synopsis">${m.desc}</p>
    <dl><dt>导演</dt><dd>${m.director}</dd><dt>主演</dt><dd>${m.cast}</dd><dt>地区</dt><dd>${m.region}</dd></dl>
    <form id="review" data-id="${m.id}">
      <div class="review-top"><h3>我的短评</h3><div class="stars" data-score="${note.score}">${stars(note.score)}</div></div>
      <textarea aria-label="短评内容" maxlength="500" placeholder="记下看完这部电影的感受…">${esc(note.text)}</textarea>
      <div class="actions">${data.notes[m.id] ? action('removeNote', '删除短评', '', 'text-btn', m.id) : ''}<button class="btn compact primary" type="submit">保存短评</button></div>
    </form>
    ${related.length ? `<h3>相似电影</h3>${grid(related)}` : ''}`;
}
function flags(m) {
  return [
    ['want', '想看', 'list'],
    ['seen', '看过', 'eye'],
    ['favorite', '收藏', 'heart'],
  ]
    .map(
      ([key, label, glyph]) =>
        `<button data-act="${key}" data-id="${m.id}" aria-pressed="${has(key, m.id)}">${icon(glyph)}${label}</button>`,
    )
    .join('');
}
function toggle(key, id) {
  const on = !has(key, id);
  data[key] = on ? prepend(data[key], id) : data[key].filter((n) => n !== id);
  if (on && key === 'seen') data.want = data.want.filter((n) => n !== id);
  save(on ? '已标记为' + lists[key] : '已取消' + lists[key]);
  if (popup.open || page === 'film') {
    dirty = popup.open;
    $('.flags').innerHTML = flags(movie(id));
    $(`.flags [data-act="${key}"]`).focus({ preventScroll: true });
  } else {
    const btn = $('.want');
    btn.outerHTML = wantButton(movie(id));
    $('.want').focus({ preventScroll: true });
    $('.shelves').outerHTML = shelves();
  }
}
function stars(value) {
  return [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<button type="button" data-act="rate" data-id="${n}" aria-label="${n} 星" aria-pressed="${n === value}" class="${n <= value ? 'gold' : ''}">${icon('star')}</button>`,
    )
    .join('');
}
function profileView() {
  const time = data.seen.reduce((minutes, id) => minutes + movie(id).minutes, 0);
  return `<h2 id="dialog-title">个人中心</h2>
    <form id="profile"><img src="assets/avatar.svg" alt="" width="58" height="58">
    <input maxlength="20" aria-label="昵称" required value="${esc(data.name)}"><button class="btn primary compact">保存</button></form>
    <p>你看过 ${data.seen.length} 部电影，累计 ${Math.floor(time / 60)} 小时 ${time % 60} 分钟。</p>
    ${Object.entries(lists)
      .map(
        ([key, label]) =>
          `<a class="menu" href="#list?tab=${key}">${label}<span>${getList(key).length}</span>${icon('next')}</a>`,
      )
      .join('')}
    <p>记录仅保存在当前浏览器中。清除浏览器数据前，可以导出一份记录。</p>
    ${action('export', '导出观影记录', '', 'btn compact')}`;
}

function searchView() {
  return `<h2 id="dialog-title">搜索电影</h2><form id="find">
    ${icon('search')}<input id="query" type="search" placeholder="电影、演员、导演、年份…" aria-label="搜索关键词" maxlength="80" autocomplete="off">
    <button type="submit">搜索</button></form><div id="results"></div>`;
}
function results() {
  if (page === 'search') return updateSearch();
  const q = $('#query').value.trim();
  stack.at(-1).q = q;
  const items = searchMovies(q);
  const tags = (words) => words.map((word) => action('query', esc(word), '', 'tag', esc(word))).join('');
  $('#results').innerHTML = q
    ? `<div class="result-heading" role="status">${items.length ? `找到 ${items.length} 部电影` : '没有匹配的电影，试试其他关键词'}</div>
    ${items
      .slice(0, 5)
      .map((m) => row(m))
      .join('')}${items.length > 5 ? action('allResults', '查看全部结果', '', 'text-btn') : ''}`
    : `${data.queries.length ? `<div class="section-head"><h3>最近搜索</h3>${action('clearSearch', '清空', '', 'text-btn')}</div><div class="tags">${tags(data.queries)}</div>` : ''}
    <h3>热门搜索</h3><div class="tags">${tags(['星际穿越', '诺兰', '沙丘', '动画', '日本', '瑞恩·高斯林'])}</div>`;
}
function rememberQuery() {
  const q = $('#query')?.value.trim();
  if (q) {
    data.queries = prepend(data.queries, q).slice(0, 10);
    save();
  }
  return q;
}
function submitSearch() {
  const q = rememberQuery();
  if (page === 'search') {
    $('#query').blur();
    window.scrollTo(0, 0);
    return;
  }
  navigate('catalog' + (q ? '?q=' + encodeURIComponent(q) : ''));
}
// Remote trailers are requested only when the viewer opens one.
function trailerView(m) {
  const url = `https://www.youtube.com/watch?v=${m.trailer}`;
  const search = 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(m.title + ' 官方预告');
  const background = `assets/stills/${m.id}.jpg`;
  return `<h2 id="dialog-title">${m.title} · 预告片</h2>
    ${
      /^https?:$/.test(location.protocol)
        ? `<iframe title="${m.title}预告片" src="https://www.youtube-nocookie.com/embed/${m.trailer}?autoplay=1&rel=0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`
        : `<a class="still" href="${url}" target="_blank" rel="noopener"><img src="${background}" alt=""><span class="btn primary">${icon('play')}在 YouTube 播放 ↗</span></a>`
    }
    <div class="links"><a target="_blank" rel="noopener" href="${url}">YouTube 预告 ↗</a><a target="_blank" rel="noopener" href="${search}">在哔哩哔哩搜索 ↗</a></div>`;
}
function playerView(m) {
  return `<h2 id="dialog-title">${m.title} · 本地播放</h2>
    <video data-id="${m.id}" controls playsinline hidden></video>
    <p id="hint">选择这部电影的本地视频文件。文件不会上传，再次选择同一文件可继续播放。</p>
    <label class="btn primary">${icon('play')}选择视频文件<input id="file" type="file" accept="video/*"></label>`;
}
function saveProgress(video) {
  if (!fileURL || !video.dataset.file || !video.duration) return;
  const id = video.dataset.id;
  if (video.ended || video.currentTime < 1) delete data.progress[id];
  else data.progress[id] = { file: video.dataset.file, time: video.currentTime };
  save();
}
function loadVideo(file) {
  if (!file) return;
  disposeVideo();
  const v = $('video');
  const progress = data.progress[v.dataset.id];
  v.dataset.file = [file.name, file.size, file.lastModified].join('|');
  v.onloadedmetadata = () => {
    if (progress?.file === v.dataset.file && progress.time < v.duration) v.currentTime = progress.time;
    v.play().catch(() => {});
  };
  v.onerror = () => {
    $('#hint').textContent = '浏览器无法播放该视频，请换用兼容的 MP4 或 WebM 文件。';
  };
  v.onpause = v.onended = () => saveProgress(v);
  $('#hint').textContent = file.name;
  fileURL = URL.createObjectURL(file);
  v.src = fileURL;
  v.hidden = false;
  $('#file').value = '';
}
window.addEventListener('pagehide', () => {
  if (fileURL) saveProgress($('video'));
});
function exportData() {
  const info = (list) => list.map((id) => movie(id).title);
  const report = {
    昵称: data.name,
    想看: info(data.want),
    看过: info(data.seen),
    收藏: info(data.favorite),
    短评: Object.entries(data.notes).map(([id, n]) => ({
      电影: movie(id).title,
      五星评分: n.score || null,
      短评: n.text,
    })),
    浏览历史: info(data.history),
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
  );
  a.download = '电影时光-观影记录.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function confirmAction(button, message, label) {
  if (!compact.matches && !document.body.classList.contains('subpage')) return confirm(message);
  if (button.dataset.armed) return true;
  const original = button.textContent;
  button.dataset.armed = 'true';
  button.textContent = label;
  setTimeout(() => {
    delete button.dataset.armed;
    button.textContent = original;
  }, 3500);
  return false;
}

// Pointer, touch and keyboard interaction
function showSlide(index, focus) {
  const next = (index + featured.length) % featured.length;
  const scene = $('#hero .scene');
  if (!scene || next === slide) return;
  const direction = Math.sign(index - slide);
  slide = next;
  const m = movie(featured[slide]);
  scene.className = `scene scene-${m.id}`;
  scene.src = `assets/stills/${m.id}.jpg`;
  const caption = $('#hero .caption');
  caption.innerHTML = heroCaption(m);
  document.querySelectorAll('.slider .thumb').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === slide));
  });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const frames = [
      { opacity: 0.5, translate: `${direction * 16}px 0` },
      { opacity: 1, translate: '0 0' },
    ];
    for (const el of [scene, caption]) el.animate(frames, { duration: 260, easing: 'ease-out' });
  }
  if (focus) $(focus)?.focus({ preventScroll: true });
}
main.addEventListener('keydown', (e) => {
  if (!e.target.closest('.thumb') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  showSlide(slide + (e.key === 'ArrowRight' ? 1 : -1), '.thumb[aria-pressed=true]');
});
let touch;
main.addEventListener('touchcancel', () => {
  touch = null;
});

main.addEventListener(
  'touchstart',
  (e) => {
    touch = e.target.closest('#hero') && e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
main.addEventListener('touchend', (e) => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    if (e.cancelable) e.preventDefault();
    showSlide(slide + (dx < 0 ? 1 : -1));
  }
  touch = null;
});
popup.addEventListener('cancel', (e) => {
  e.preventDefault();
  back();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'query') results();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'file') loadVideo(e.target.files[0]);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  if (form.id === 'find') return submitSearch();
  if (form.id === 'profile') {
    const name = form.querySelector('input').value.trim();
    if (!name) return notify('请输入昵称');
    data.name = name;
    save('昵称已更新');
    return popup.open ? closePopup() : pageBackToParent();
  }
  const id = Number(form.dataset.id);
  const text = $('textarea').value.trim();
  const score = Number($('.stars').dataset.score);
  if (!score && !text) return notify('请先评分或写下短评');
  filmDrafts.delete(id);
  data.notes[id] = { text, score, updated: Date.now() };
  data.seen = prepend(data.seen, id);
  data.want = data.want.filter((n) => n !== id);
  save('已保存短评，标记为看过');
  if (!popup.open) {
    form.dataset.saved = 'true';
    return pageBackToParent();
  }
  delete stack.at(-1).draft;
  dirty = true;
  stack.at(-1).scroll = popup.scrollTop;
  drawPopup();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !popup.open && document.body.classList.contains('subpage'))
    return pageBackToParent();
  if (e.target.matches('textarea,input,select')) return;
  if (e.key === '/' && !popup.open && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    openView('search');
  }
});
document.addEventListener('click', (e) => {
  if (e.target === popup) {
    const r = popup.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      closePopup();
    return;
  }
  const link = e.target.closest('a[href^="#"]');
  if (link) {
    if (link.classList.contains('skip')) {
      e.preventDefault();
      main.focus();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(link.hash.slice(1));
    return;
  }
  const button = e.target.closest('[data-act]');
  if (!button) return;
  const { act, id: value } = button.dataset;
  const id = Number(value);
  switch (act) {
    case 'pageBack':
      pageBackToParent();
      break;
    case 'review':
    case 'settings':
      openView(act, id);
      break;
    case 'close':
      closePopup();
      break;
    case 'back':
      back();
      break;
    case 'prev':
    case 'next':
      showSlide(slide + (act === 'prev' ? -1 : 1), `[data-act="${act}"]`);
      break;
    case 'slide':
      showSlide(id, '.thumb[aria-pressed=true]');
      break;
    case 'hot': {
      hot = value;
      const offset = $('.chips').scrollLeft;
      $('.shelves').outerHTML = shelves();
      $('.chips').scrollLeft = offset;
      $('.chips [aria-pressed=true]').focus({ preventScroll: true });
      break;
    }
    case 'genre':
      filter(act, value);
      break;
    case 'random': {
      const cards = main.querySelectorAll('.card');
      if (cards.length) cards[Math.floor(Math.random() * cards.length)].click();
      break;
    }
    case 'history':
      navigate('list?tab=history');
      break;
    case 'film':
      rememberQuery();
      openView('film', id);
      break;
    case 'profile':
    case 'search':
    case 'trailer':
    case 'player':
      openView(act, id);
      break;
    case 'want':
    case 'seen':
    case 'favorite':
      toggle(act, id);
      break;
    case 'query':
      $('#query').value = value;
      results();
      if (page === 'search' && value) submitSearch();
      else $('#query').focus();
      break;
    case 'clearSearch':
      data.queries = [];
      save();
      results();
      $('#query').focus();
      break;
    case 'clearHistory':
      if (confirmAction(button, '清空全部浏览历史？片单和短评将保留。', '确认清空浏览历史')) {
        data.history = [];
        save();
        render();
      }
      break;
    case 'rate': {
      const bar = $('.stars');
      bar.dataset.score = Number(bar.dataset.score) === id ? 0 : id;
      bar.innerHTML = stars(Number(bar.dataset.score));
      bar.children[id - 1].focus({ preventScroll: true });
      break;
    }
    case 'removeNote':
      e.preventDefault();
      if (confirmAction(button, '删除这条短评和评分？看过记录将保留。', '确认删除短评')) {
        delete data.notes[id];
        filmDrafts.delete(id);
        save('短评已删除');
        if (!popup.open) {
          $('#review').dataset.saved = 'true';
          return pageBackToParent();
        }
        delete stack.at(-1).draft;
        dirty = true;
        drawPopup();
      }
      break;
    case 'allResults':
      submitSearch();
      break;
    case 'export':
      exportData();
      break;
    case 'top':
      window.scrollTo(0, 0);
      break;
  }
});
activatePage();
