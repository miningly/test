// Phone destinations are regular document pages with independent browser history.
const compact = matchMedia('(max-width: 780px), (pointer:coarse) and (max-width: 1024px)');
const screens = {
  profile: ['我的', personalPage],
  settings: ['编辑资料', settingsPage],
  search: ['搜索电影', searchPage],
  film: ['电影详情', filmPage],
  review: ['写短评', reviewPage],
  player: ['本地播放', mediaPage],
  trailer: ['观看预告', mediaPage],
};
const filmPages = ['film', 'review', 'player', 'trailer'];
const pageBack = () => round('pageBack', '返回', 'prev');
const topBar = (title, right = '') =>
  `<div class="screen-bar">${pageBack()}<strong>${title}</strong>${right || '<span></span>'}</div>`;
const filmDrafts = new Map();
const viewPositions = new Map();
let activeEntry;
let serial = 0;
const newEntry = () => Date.now() + '-' + ++serial;
history.scrollRestoration = 'manual';

function rememberView() {
  if (!activeEntry) return;
  if (page === 'review' && $('#review') && !$('#review').dataset.saved) {
    filmDrafts.set(Number($('#review').dataset.id), {
      score: Number($('.stars').dataset.score),
      text: $('textarea').value,
    });
  }
  viewPositions.set(activeEntry, {
    y: scrollY,
    chips: main.querySelector('.chips')?.scrollLeft,
    tabs: main.querySelector('.list-tabs')?.scrollLeft,
    slide,
    hot,
  });
  if (viewPositions.size > 100) viewPositions.delete(viewPositions.keys().next().value);
}
function activatePage(focusSearch = false) {
  closePopup();
  rememberView();
  disposeVideo();
  if (!history.state?.entry) history.replaceState({ entry: newEntry() }, '');
  activeEntry = history.state.entry;
  const saved = viewPositions.get(activeEntry);
  if (saved) {
    slide = saved.slide;
    hot = saved.hot;
  }
  render();
  if (page === 'film') {
    data.history = prepend(data.history, Number(params.get('id')));
    save();
  }
  if (saved?.chips) main.querySelector('.chips')?.scrollTo(saved.chips, 0);
  else
    main
      .querySelector('.chips [aria-pressed=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (saved?.tabs) main.querySelector('.list-tabs')?.scrollTo(saved.tabs, 0);
  else
    main
      .querySelector('.list-tabs [aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.scrollTo(0, saved?.y || 0);
  (focusSearch && page === 'search' ? $('#query') : main).focus({ preventScroll: true });
  onScroll();
}
function navigate(path) {
  closePopup();
  if (location.hash === '#' + path) {
    window.scrollTo(0, 0);
    return;
  }
  history.pushState({ entry: newEntry(), from: activeEntry }, '', '#' + path);
  activatePage(path === 'search');
}
function pageBackToParent() {
  if (history.state?.from) return history.back();
  const id = params.get('id');
  const fallback =
    page === 'settings'
      ? 'profile'
      : filmPages.includes(page) && page !== 'film'
        ? `film?id=${id}`
        : 'home';
  history.replaceState({ entry: newEntry() }, '', '#' + fallback);
  activatePage();
}
function renderScreen() {
  const m = movie(params.get('id'));
  const [title, template] = screens[page];
  document.title = `${page === 'film' ? m.title : title} · 电影时光`;
  return `<div class="screen phone-${page}">${template(m)}</div>`;
}

function profileShelf(items) {
  if (items.length >= 3) return grid(items);
  return `<div class="profile-shelf">${items
    .map(
      (m) => `
    <button data-act="film" data-id="${m.id}">
      <img src="assets/stills/${m.id}.jpg" alt="">
      <strong>${m.title}</strong><small>${m.year} · ${m.genres.slice(0, 2).join(' / ')}</small>
    </button>`,
    )
    .join('')}</div>`;
}
function personalPage() {
  const time = data.seen.reduce((n, id) => n + movie(id).minutes, 0);
  const recent = data.history.slice(0, 3).map(movie);
  const saved = data.want.slice(0, 3).map(movie);
  const stats = { want: '想看', seen: '看过', favorite: '收藏', notes: '短评' };
  const menuItem = (key, title, glyph) =>
    `<a class="profile-link" href="#list?tab=${key}">${icon(glyph)}${title}<small>${getList(key).length}</small>${icon('next')}</a>`;
  return `<div class="personal-cover">
    <div class="profile-heading"><h1>我的</h1>${action('settings', '编辑资料', 'pen', 'edit-profile')}</div>
    <div class="identity"><img src="assets/avatar.svg" alt=""><div><h2>${esc(data.name)}</h2>
    <p>${icon('history')}累计观影 ${Math.floor(time / 60)} 小时 ${time % 60} 分钟</p></div></div>
    <div class="stats">${Object.entries(stats)
      .map(([key, label]) => `<a href="#list?tab=${key}"><b>${getList(key).length}</b>${label}</a>`)
      .join('')}</div></div>
    <div class="inset profile-body">
      <section><div class="section-head"><h2>${saved.length ? '我的想看' : recent.length ? '最近浏览' : '选一部想看的电影'}</h2>
      <a class="more" href="${saved.length ? '#list?tab=want' : recent.length ? '#list?tab=history' : '#catalog'}">${saved.length || recent.length ? '查看全部' : '去片库'}${icon('next')}</a></div>
      ${profileShelf(saved.length ? saved : recent.length ? recent : order.slice(0, 3))}</section>
      <section class="profile-menu">
        ${menuItem('history', '浏览历史', 'history')}
        ${menuItem('notes', '我的短评', 'pen')}
        <button class="profile-link" data-act="export">${icon('download')}导出观影记录<small>JSON</small>${icon('next')}</button>
      </section>
      <p class="private-label">观影记录仅保存在当前浏览器</p>
    </div>`;
}
function settingsPage() {
  return `${topBar('编辑资料')}<form id="profile" class="inset">
    <img src="assets/avatar.svg" width="86" height="86" alt="">
    <label for="nickname">昵称</label><input id="nickname" aria-label="昵称" maxlength="20" value="${esc(data.name)}" required>
    <button class="btn primary" type="submit">保存修改</button></form>`;
}
function searchPage() {
  const q = params.get('q')?.slice(0, 80) || '';
  return `<div class="search-head">${pageBack()}<form id="find" role="search">${icon('search')}
    <input id="query" name="q" type="search" value="${esc(q)}" maxlength="80" aria-label="搜索关键词" enterkeyhint="search" autocomplete="off" placeholder="片名、演员、导演…">
    <button type="submit">搜索</button></form></div>
    <div id="results" class="inset">${searchBody(q)}</div>`;
}
function searchBody(q) {
  const tags = (words) =>
    `<div class="tags">${words.map((word) => action('query', esc(word), '', 'tag', esc(word))).join('')}</div>`;
  if (!q)
    return `
    ${data.queries.length ? `<section><div class="section-head"><h2>最近搜索</h2>${action('clearSearch', '清空', '', 'text-btn')}</div>${tags(data.queries)}</section>` : ''}
    <section><h2>推荐搜索</h2>${tags(['星际穿越', '诺兰', '沙丘', '动画', '新海诚', '悬疑'])}</section>
    <section><div class="section-head"><h2>热门电影</h2><a class="more" href="#catalog">全部电影${icon('next')}</a></div>
    ${order
      .slice(0, 6)
      .map((m, i) => row(m, i + 1))
      .join('')}</section>`;
  const matches = searchMovies(q);
  if (!matches.length)
    return `<div class="empty">${icon('search')}<h2>没有找到「${esc(q)}」</h2><p>换个片名、演员或导演试试</p>${action('query', '重新搜索', '', 'btn primary')}</div>`;
  const genre = params.get('genre') || '全部';
  const items = matches.filter((m) => genre === '全部' || m.genres.includes(genre));
  const sort = params.get('sort');
  if (Object.hasOwn(sorters, sort) && sorters[sort]) items.sort(sorters[sort]);
  const options = ['全部', ...new Set(matches.flatMap((m) => m.genres))];
  return `<div class="toolbar"><h2 role="status">找到 ${items.length} 部电影</h2>${dropdown('sort', Object.keys(sorters))}</div>
    ${matches.length > 1 ? chips('genre', options, genre) : ''}
    ${items.length ? items.map((m) => row(m)).join('') : action('genre', '清除筛选', '', 'btn', '全部')}`;
}
function updateSearch() {
  const q = $('#query').value.trim();
  params = new URLSearchParams(q ? { q } : {});
  history.replaceState(history.state, '', '#search' + (q ? '?' + params : ''));
  $('#results').innerHTML = searchBody(q);
  window.scrollTo(0, 0);
}
function filmPage(m) {
  const note = data.notes[m.id];
  const people = (role, names) =>
    names
      .split(' / ')
      .map(
        (name) =>
          `<a href="#search?q=${encodeURIComponent(name)}"><small>${role}</small>${name}${icon('next')}</a>`,
      )
      .join('');
  const related = order
    .filter(
      (n) => n.id !== m.id && (n.director === m.director || n.genres.some((g) => m.genres.includes(g))),
    )
    .sort((a, b) => Number(b.director === m.director) - Number(a.director === m.director))
    .slice(0, 3);
  return `<article>
    ${topBar(m.title, round('search', '搜索电影', 'search'))}
    <div class="film-banner"><img src="assets/stills/${m.id}.jpg" alt=""></div>
    <div class="inset">
      <div class="film-id"><img src="${m.poster}" alt="${m.title}海报">
        <div><h1>${m.title}</h1><p lang="en">${m.en}</p>
          <div class="spec">${m.year} · ${m.region} · ${m.minutes} 分钟</div>
          <div class="film-genres">${score(m)}<span>${m.genres.join(' / ')}</span></div>
        </div></div>
      <div class="film-buttons">${previewButton(m)}${action('player', '本地播放', 'video', 'btn', m.id)}</div>
      <div class="flags">${flags(m)}</div>
      <section><h2>剧情简介</h2><p>${m.story}</p>
        <div class="insight"><h3>${icon('spark')}观影看点</h3><p>${m.highlight}</p></div>
      </section>
      <section class="credits"><h2>演职人员</h2>${people('导演', m.director)}${people(m.genres.includes('动画') ? '配音' : '主演', m.cast)}</section>
      <section class="opinion"><div class="section-head"><h2>我的短评</h2>${action('review', note ? '编辑' : '写短评', 'pen', 'text-btn', m.id)}</div>
        ${note ? `<p>${note.score ? `<b>${'★'.repeat(note.score)}${'☆'.repeat(5 - note.score)}</b>` : ''}${esc(note.text)}</p>` : `<button data-act="review" data-id="${m.id}">看过这部电影？给它打个分${icon('next')}</button>`}
      </section>
      <section><h2>相似电影</h2>${grid(related)}</section>
    </div></article>`;
}
function reviewPage(m) {
  const note = filmDrafts.get(m.id) || data.notes[m.id] || { score: 0, text: '' };
  return `${topBar(data.notes[m.id] ? '编辑短评' : '写短评')}<div class="inset">
    <div class="review-movie"><img src="${m.poster}" alt=""><div><h1>${m.title}</h1><p>${m.year} · ${m.genres.join(' / ')}</p></div></div>
    <form id="review" data-id="${m.id}">
      <div class="review-top"><h2>我的评分</h2><div class="stars" data-score="${note.score}">${stars(note.score)}</div></div>
      <textarea maxlength="500" aria-label="短评内容" placeholder="哪个瞬间让你印象最深？">${esc(note.text)}</textarea>
      <p>保存后会标记为看过</p>
      <div class="actions">${data.notes[m.id] ? action('removeNote', '删除短评', '', 'text-btn', m.id) : ''}<button type="submit" class="btn primary">保存短评</button></div>
    </form></div>`;
}
function mediaPage(m) {
  const trailer = page === 'trailer';
  return `${topBar(trailer ? '预告片' : '本地播放')}<div class="inset media-screen">
    ${trailer ? trailerView(m) : playerView(m)}
    ${trailer ? '' : `<img class="local-still" src="assets/stills/${m.id}.jpg" alt="">`}
    <div class="media-info"><h1>${m.title}</h1>${metadata(m)}<p>${m.story}</p></div>
  </div>`;
}
