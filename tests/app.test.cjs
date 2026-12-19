const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const url = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
let browser;
before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
});
after(async () => {
  await browser?.close();
});

async function start(t, width, height) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: width < 800 });
  const errors = [];
  p.setDefaultTimeout(4000);
  p.on('pageerror', (err) => errors.push(err.message));
  p.on('requestfailed', (r) => {
    if (r.url().startsWith('file:')) errors.push([r.url(), r.failure(), r.resourceType()]);
  });
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  await p.goto(url);
  return p;
}
async function fits(p) {
  const overflow = await p.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('dialog[open]')].map(
      (el) => el.scrollWidth - el.clientWidth,
    ),
  );
  assert.ok(
    overflow.every((diff) => diff <= 1),
    `Horizontal overflow ${overflow} at ${p.url()}`,
  );
}
async function snap(p, name) {
  if (process.env.SCREEN_DIR)
    await p.screenshot({ path: path.join(process.env.SCREEN_DIR, name + '.png') });
}
test('Desktop discovery and local records', async (t) => {
  const width = 1366;
  const p = await start(t, width, 850);
  const click = (selector) => p.locator(selector).first().click();
  const act = (name) => click(`[data-act="${name}"]`);
  await fits(p);
  await snap(p, `home${width}`);
  await click('.thumb[data-id="1"]');
  assert.equal(await p.textContent('h1'), '沙丘2');
  await snap(p, `dune${width}`);
  await act('want');
  await act('trailer');
  assert.match(await p.getAttribute('dialog .still', 'href'), /Way9Dexny3w/);
  await click('dialog [data-act="close"]');
  await click('nav a[href="#list"]');
  await click('.card[data-id="1"]');
  const modal = (name) => click(`dialog [data-act="${name}"]`);
  await fits(p);
  await modal('favorite');
  await click('[data-act="rate"][data-id="4"]');
  await p.fill('textarea', '很喜欢 <img src=x> 这部电影');
  await modal('player');
  await modal('back');
  assert.equal(await p.inputValue('textarea'), '很喜欢 <img src=x> 这部电影');
  await click('#review .primary');
  assert.equal(await p.getAttribute('dialog [data-act="seen"]', 'aria-pressed'), 'true');
  await modal('close');
  await p.reload();
  assert.equal(await p.locator('.card').count(), 0);
  await click('a[href="#list?tab=notes"]');
  await p.waitForSelector('.note');
  assert.match(await p.textContent('.note'), /4 \/ 5.*<img src=x>/);
  assert.equal(await p.locator('.note img').count(), 0);
  await click('a[href="#list?tab=favorite"]');
  await click('.card[data-id="1"]');
  await modal('close');
  await act('search');
  await p.fill('#query', '诺兰');
  assert.equal(await p.locator('#results .row').count(), 3);
  await fits(p);
  await snap(p, `search${width}`);
  await click('#results .row');
  await fits(p);
  await snap(p, `detail${width}`);
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#query'), '诺兰');
  await p.press('#query', 'Enter');
  await p.waitForSelector('.toolbar');
  assert.equal(await p.locator('.card').count(), 3);
  await p.selectOption('[data-param="sort"]', { label: '评分最高' });
  assert.equal(await p.locator('.card strong').first().textContent(), '星际穿越');
  await click('[data-act="genre"][data-id="历史"]');
  assert.equal(await p.locator('.card').count(), 1);
  await act('random');
  assert.equal(await p.textContent('#dialog-title'), '奥本海默');
  await modal('close');
  await act('history');
  await p.waitForSelector('.list-tabs');
  assert.equal(await p.locator('.card strong').first().textContent(), '奥本海默');
  await act('profile');
  assert.match(await p.textContent('dialog p'), /2 小时 46 分钟/);
  const download = p.waitForEvent('download');
  await act('export');
  assert.match((await download).suggestedFilename(), /json$/);
  await modal('close');
  await click('nav a[href="#home"]');
  await click('[data-act="hot"][data-id="科幻"]');
  await click('.more');
  await p.waitForSelector('.toolbar');
  assert.equal(await p.locator('.card').count(), 6);
});
test('Legacy data, clean search and no-result states', async (t) => {
  const p = await start(t, 360, 740);
  await p.evaluate(() => {
    localStorage.setItem('movieapp_favorites', JSON.stringify([{ id: 5 }, null, { id: 666 }]));
    localStorage.setItem('movieapp_searchHistory', JSON.stringify(['<svg onload=alert(1)>']));
  });
  await p.goto(url + '#list?tab=favorite');
  await p.locator('.brand img').evaluate((img) => img.decode());
  await p.reload();
  assert.equal(await p.locator('.card strong').textContent(), '星际穿越');
  await p.keyboard.press('/');
  assert.equal(await p.locator('#results .tag').first().textContent(), '<svg onload=alert(1)>');
  await p.fill('#query', 'zzzz');
  await p.press('#query', 'Enter');
  await p.waitForSelector('.empty');
  await fits(p);
  await p.click('.empty button');
  await p.click('#results .more');
  await p.waitForSelector('.card');
  assert.equal(await p.locator('.card').count(), 24);
  await p.evaluate(() =>
    Promise.all(
      [...document.images].map((img) => {
        img.loading = 'eager';
        return img.decode();
      }),
    ),
  );
});
test('Layouts and navigation across breakpoints', async (t) => {
  const p = await start(t, 320, 740);
  for (const width of [320, 375, 430, 600, 720, 768, 800, 960, 1024, 1280, 1600]) {
    await p.setViewportSize({ width, height: 800 });
    for (const page of ['home', 'catalog', 'rank', 'list']) {
      await p.goto(url + '#' + page);
      await p.waitForSelector(`nav a[href="#${page}"][aria-current]`);
      await fits(p);
      if ([375, 800].includes(width)) await snap(p, `${page}-${width}`);
    }
  }
});

test('Local video resumes for the same file, without sending it over the network', async (t) => {
  const p = await start(t, 1024, 768);
  const network = [];
  p.on('request', (req) => {
    if (/^https?:/.test(req.url())) network.push(req.url());
  });
  await p.click('h1 button');
  await p.click('[data-act="player"]');
  // Produce a tiny test video entirely in the isolated test browser.
  await p.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 90;
    const context = canvas.getContext('2d');
    const stream = canvas.captureStream(15);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise((resolve) => (recorder.onstop = resolve));
    recorder.start();
    const timer = setInterval(() => context.fillRect(0, 0, 160, 90), 66);
    await new Promise((resolve) => setTimeout(resolve, 2600));
    clearInterval(timer);
    recorder.stop();
    await done;
    stream.getTracks().forEach((track) => track.stop());
    window.sampleVideo = new File(chunks, 'sample.webm', { type: 'video/webm' });
  });
  const select = () =>
    p.locator('#file').evaluate((input) => {
      const transfer = new DataTransfer();
      transfer.items.add(window.sampleVideo);
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  await select();
  await p.waitForFunction(() => document.querySelector('video').currentTime > 1.1);
  await p.locator('video').evaluate((video) => video.pause());
  await p.click('[data-act="back"]');
  await p.click('[data-act="player"]');
  await select();
  await p.waitForFunction(() => document.querySelector('video').currentTime >= 1, undefined, {
    timeout: 900,
  });
  await p.click('[data-act="close"]');
  assert.deepEqual(network, []);
});
test('Mobile search, detail, review, playback and profile use browser pages', async (t) => {
  const p = await start(t, 390, 844);
  const visit = async (route) => {
    await p.waitForSelector(`body[data-page="${route}"]`);
    assert.equal(await p.locator('dialog[open]').count(), 0);
    assert.equal(
      await p.isVisible('nav'),
      ['home', 'profile', 'rank', 'catalog', 'list'].includes(route),
    );
    await fits(p);
  };
  const act = async (name) => p.locator(`[data-act="${name}"]:visible`).first().click();
  await visit('home');
  await act('want');
  await act('trailer');
  await visit('trailer');
  assert.match(await p.getAttribute('.still', 'href'), /zSWdZVtXT7E/);
  await act('pageBack');
  await visit('home');
  await act('search');
  await visit('search');
  await p.fill('#query', '诺兰');
  await p.press('#query', 'Enter');
  assert.equal(await p.locator('#results .row').count(), 3);
  await p.selectOption('[data-param="sort"]', { label: '评分最高' });
  await p.click('[data-act="genre"][data-id="科幻"]');
  assert.equal(await p.locator('.row').count(), 2);
  await p.click('#results .row');
  await visit('film');
  assert.equal(await p.textContent('.film-id h1'), '星际穿越');
  assert.ok((await p.textContent('.insight p')).length > 10);
  await act('favorite');
  await act('player');
  await visit('player');
  await p.goBack();
  await visit('film');
  await act('review');
  await visit('review');
  await p.click('[data-act=rate][data-id="4"]');
  await p.fill('textarea', '喜欢 <b>墨菲</b>');
  await act('pageBack');
  await visit('film');
  await act('review');
  await visit('review');
  assert.equal(await p.inputValue('textarea'), '喜欢 <b>墨菲</b>');
  await p.click('#review .primary');
  await visit('film');
  assert.equal(await p.getAttribute('.flags [data-act=seen]', 'aria-pressed'), 'true');
  assert.match(await p.textContent('.opinion p'), /★★★★☆喜欢 <b>墨菲<\/b>/);
  await act('pageBack');
  await visit('search');
  assert.equal(await p.inputValue('#query'), '诺兰');
  assert.equal(await p.locator('.row').count(), 2);
  assert.equal(await p.inputValue('[data-param=sort]'), '评分最高');
  await p.reload();
  await visit('search');
  assert.equal(await p.inputValue('#query'), '诺兰');
  await p.goBack();
  await visit('home');
  await p.click('nav a[href="#profile"]');
  await visit('profile');
  assert.match(await p.textContent('.identity p'), /2 小时 49 分钟/);
  await act('settings');
  await visit('settings');
  await p.fill('#nickname', '新昵称');
  await p.click('#profile button');
  await visit('profile');
  assert.equal(await p.textContent('.identity h2'), '新昵称');
  await p.click('.stats a[href="#list?tab=favorite"]');
  await visit('list');
  assert.equal(await p.locator('.card strong').first().textContent(), '星际穿越');
  await p.click('.card');
  await visit('film');
  await p.click('.credits a');
  await visit('search');
  assert.equal(await p.inputValue('#query'), '克里斯托弗·诺兰');
  await p.goBack();
  await visit('film');
  await p.goBack();
  await visit('list');
});
test('Mobile back restores position and deep links open independently', async (t) => {
  const p = await start(t, 375, 720);
  await p.click('nav a[href="#catalog"]');
  await p.waitForSelector('.toolbar');
  await p.evaluate(() => window.scrollTo(0, 500));
  const before = await p.evaluate(() => scrollY);
  await p.locator('.card').nth(7).click();
  await p.waitForSelector('.film-banner');
  await p.goBack();
  await p.waitForSelector('.toolbar');
  assert.equal(await p.evaluate(() => scrollY), before);
  await p.goto(url + '#film?id=23');
  await p.waitForSelector('.film-banner');
  await p.reload();
  await p.waitForSelector('.film-banner');
  await p.click('[data-act="pageBack"]');
  await p.waitForSelector('#hero');
  await p.goto(url + '#film?id=999');
  await p.waitForSelector('#hero');
});
test('Every film on a narrow screen has a banner, story and working credits', async (t) => {
  const p = await start(t, 320, 640);
  for (let i = 1; i <= 24; i++) {
    await p.goto(url + '#film?id=' + i);
    await p.waitForSelector(`.film-buttons [data-id="${i}"]`);
    await p.evaluate(() => document.querySelector('.film-banner img').decode());
    await fits(p);
    assert.ok((await p.textContent('.phone-film section p')).length > 60);
    assert.ok((await p.locator('.credits a').count()) >= 3);
  }
});

test('Landscape phone navigation and small keyboard viewport', async (t) => {
  const p = await start(t, 390, 844);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.click('nav a[href="#profile"]');
  await p.waitForSelector('.identity');
  await fits(p);
  await p.click('nav a[href="#home"]');
  await p.click('.head .search');
  await p.setViewportSize({ width: 390, height: 408 });
  await p.fill('#query', '科幻');
  await p.locator('.row').last().click();
  await p.waitForSelector('.film-id');
  assert.equal(await p.locator('dialog[open]').count(), 0);
  await fits(p);
  await p.goBack();
  await p.waitForSelector('#query');
  assert.ok(await p.evaluate(() => scrollY > 0));
});

test('Featured movies: labelled touch targets, swipes, wrapping and keyboard', async (t) => {
  const p = await start(t, 390, 844);
  const strip = p.locator('.slider .thumb');
  const names = ['星际穿越', '沙丘2', '你的名字', '爱乐之城'];
  const ids = [5, 1, 9, 13];
  async function selected(i) {
    assert.equal(await p.textContent('#hero h1'), names[i]);
    assert.equal(await p.locator('.thumb[aria-pressed=true]').textContent(), names[i]);
    for (const key of ['film', 'want', 'trailer'])
      assert.equal(await p.getAttribute(`#hero .actions [data-act=${key}]`, 'data-id'), String(ids[i]));
    assert.equal(await p.getAttribute('#hero .scene', 'src'), `assets/stills/${ids[i]}.jpg`);
  }
  for (const [width, height] of [
    [320, 640],
    [640, 360],
    [844, 390],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await fits(p);
    const bar = await p.locator('nav').boundingBox();
    for (let i = 0; i < 4; i++) {
      const btn = strip.nth(i);
      assert.equal(await btn.innerText(), names[i]);
      const rect = await btn.boundingBox();
      assert.ok(rect.height >= 44 && rect.width >= 44 && rect.y + rect.height < bar.y);
      await btn.tap();
      await selected(i);
    }
  }
  const cdp = await p.context().newCDPSession(p);
  async function swipe(x, y, dx, dy) {
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [{ x, y }]);
    for (let k = 1; k <= 4; k++) await send('touchMove', [{ x: x + (dx * k) / 4, y: y + (dy * k) / 4 }]);
    await send('touchEnd', []);
  }
  await swipe(265, 180, -128, 3);
  await selected(0);
  await swipe(110, 180, 120, 1);
  await selected(3);
  await swipe(170, 200, -14, 0);
  await selected(3);
  await strip.nth(3).press('ArrowRight');
  await selected(0);
  await swipe(195, 230, -2, -110);
  await selected(0);
  await p.waitForFunction(() => window.scrollY > 0);
});
