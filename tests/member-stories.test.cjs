const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const scope = { window: {} };
vm.runInNewContext(readFileSync(path.join(__dirname, '../dist/content.js'), 'utf8'), scope);
const stories = JSON.parse(JSON.stringify(scope.window.membershipContent.stories));

test('selected member cases replace every fictional case in the requested order', () => {
  assert.deepEqual(stories.map(s => s.label), ['Quán ăn - F&B', 'Ẩm thực', 'Tập luyện - Sức khỏe', 'Thời trang', 'Thú cưng']);
  assert.deepEqual(stories.map(s => s.name), ['Chân gà sốt Thái 321 Lĩnh Nam', 'Lan Mỡ Tỏi', 'Phạm Phương', 'Hằng Mi Nhon', 'Ngọc Liên nuôi chó mèo']);
  for (const story of stories) {
    assert.equal(story.review, undefined);
    assert.equal(story.beforeMetric, undefined, 'a missing numerical baseline must not be invented');
    assert.equal(story.metrics.length, 2);
    assert.equal(story.image, undefined, 'avatars must not remain in the case presentation');
    assert.ok(Array.isArray(story.after) && story.after.length >= 2);
    assert.ok(story.titleHighlight && story.title.includes(story.titleHighlight));
    assert.equal(story.result, undefined, 'results belong in the outcome bullets');
    assert.equal(story.profileUrl, undefined, 'channel navigation is removed');
  }
  assert.equal(stories[0].videoId, '7675332986690129170');
  assert.equal(stories[0].afterImage, './assets/chan-ga-sot-thai-linh-nam.webp');
  assert.deepEqual(stories.map(story => story.beforeImage), [null, null, null, null, './assets/ngoc-lien-nuoi-cho-meo.webp']);
  assert.deepEqual(stories.slice(1).map(story => story.afterImage), [
    './assets/lan-mo-toi.webp', './assets/pham-phuong-fitness.webp',
    './assets/hang-mi-nhon.webp', './assets/ngoc-lien-tam-cho-meo.webp'
  ]);
  for (const story of stories) {
    for (const src of [story.beforeImage, story.afterImage].filter(Boolean)) {
      const bytes = readFileSync(path.join(__dirname, '../dist', src));
      assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
      assert.ok(bytes.length < 250000, `${src} should stay optimized for the landing`);
    }
  }
});

test('optional before/after photos clear the previous case instead of leaking its image', () => {
  const app = readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8');
  const helper = app.match(/  function setStoryPhoto\([\s\S]*?\n  }/)[0];
  const context = {};
  vm.runInNewContext(helper, context);
  const image = { hidden: true, removeAttribute(name) { delete this[name]; } };
  const placeholder = { hidden: false };
  context.setStoryPhoto(image, placeholder, './before.webp', 'Ảnh trước');
  assert.equal(image.src, './before.webp');
  assert.equal(image.hidden, false);
  assert.equal(placeholder.hidden, true);
  context.setStoryPhoto(image, placeholder, null, '');
  assert.equal(image.src, undefined);
  assert.equal(image.alt, '');
  assert.equal(image.hidden, true);
  assert.equal(placeholder.hidden, false);
});

test('Lan retains her existing audience and the approved signature and opening advice', () => {
  const lan = stories[1];
  assert.match(lan.before, /gần 6\.000 người theo dõi/);
  assert.match(lan.before, /nhưng chưa có điểm nhận diện riêng/);
  assert.match(lan.after[0], /Duy Muối.*key "mỡ tỏi".*"lén lút" theo 38 kế trong MBS.*Đổi tên thành “Lan Mỡ Tỏi”.*“100 món với mỡ tỏi”/);
  assert.match(lan.after.join(' '), /4 video trên 1 triệu views/);
});

test('Hang keeps the approved copy and separates the first booking from later video results', () => {
  const hang = stories[3];
  assert.match(hang.title, /^Từ kênh mới hoàn toàn,/);
  assert.match(hang.before, /^Sau sinh tăng gần 30kg/);
  assert.doesNotMatch(hang.before, /0 người theo dõi/);
  assert.equal(hang.after[0], 'Được Team định hướng chủ đề và nội dung, đưa sản phẩm vào câu chuyện.');
  assert.match(hang.after[1], /Sau 2 video đã có booking.*Sau 5 video đầu.*gần 400.*hơn 330K views/);
  assert.equal(hang.after[2], 'Có video hơn 700K và hơn 500K views, các video khác đều viral từ 20K - 170K views.');
  assert.equal(hang.metrics[0].value, '714,8K');
  assert.equal(hang.metrics[1].value, '3.000+');
});

test('Ngoc Lien personal channel results stay separate from the spa channel', () => {
  const lien = stories[4];
  assert.match(lien.metrics[0].label, /cá nhân/);
  assert.match(lien.metrics[1].unit, /cá nhân/);
  assert.equal(lien.metrics[1].value, '4.100+');
  assert.match(lien.after[2], /Kênh cá nhân.*booking.*Kênh spa.*20K - 250K lượt xem/);
  assert.equal(lien.secondaryProfileUrl, undefined);
});

function storyHelper(name, context) {
  const app = readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8');
  const helper = app.match(new RegExp(`  function ${name}\\([\\s\\S]*?\\n  }`))[0];
  vm.runInNewContext(helper, context);
  return context[name];
}

test('tab overlap state is enabled only while the mobile strip overlaps the card', () => {
  let overlapping;
  let card = { top: 196, bottom: 1500 };
  const context = {
    storyMobileLayout: { matches: true },
    storyArticle: { getBoundingClientRect: () => card },
    storyTabsShell: {
      getBoundingClientRect: () => ({ top: 69, bottom: 196 }),
      classList: { toggle(name, value) { assert.equal(name, 'is-overlapping'); overlapping = value; } }
    }
  };
  const update = storyHelper('updateStoryTabSurface', context);
  update();
  assert.equal(overlapping, false, 'normal card placement keeps the original backgrounds');
  card.top = 195.6;
  update();
  assert.equal(overlapping, false, 'fractional alignment must not trigger the white state');
  card.top = 150;
  update();
  assert.equal(overlapping, true, 'scrolling content under the strip enables the overlap surface state');
  card.top = 220;
  update();
  assert.equal(overlapping, false, 'scrolling back restores the original backgrounds');
  card = { top: -1400, bottom: 68 };
  update();
  assert.equal(overlapping, false, 'leaving the card clears the surface state');
  card = { top: 100, bottom: 1000 };
  context.storyMobileLayout.matches = false;
  update();
  assert.equal(overlapping, false, 'desktop never gains the overlapping state');
});

test('tab overlap measurements coalesce scroll bursts and can run again next frame', () => {
  const frames = [];
  let updates = 0;
  const context = { storySurfaceFrame: null, window: { requestAnimationFrame(callback) { frames.push(callback); return frames.length; } }, updateStoryTabSurface() { updates++; } };
  const schedule = storyHelper('scheduleStoryTabSurface', context);
  schedule(); schedule(); schedule();
  assert.equal(frames.length, 1);
  frames[0]();
  assert.equal(updates, 1);
  schedule();
  assert.equal(frames.length, 2);
});

test('manual previous/next pauses autoplay across case changes until the active tab explicitly resumes it', () => {
  const shown = [];
  let reveals = 0;
  let updates = 0;
  const context = {
    stories, selectedStory: 1, manuallyPaused: false,
    showStory(index) { context.selectedStory = index; shown.push(index); },
    revealStoryStart() { reveals++; },
    updateStoryPlayback() { updates++; }
  };
  const select = storyHelper('selectStory', context);
  select(2, true);
  assert.equal(context.manuallyPaused, true);
  select(1, true);
  assert.equal(context.manuallyPaused, true);
  select(4);
  assert.equal(context.manuallyPaused, true, 'another case tab must not re-enable autoplay');
  select(4);
  assert.equal(context.manuallyPaused, false, 'the active tab is the explicit resume action');
  select(3);
  assert.equal(context.manuallyPaused, false);
  assert.deepEqual(shown, [2, 1, 4, 3]);
  assert.equal(reveals, 4, 'only explicit case changes reveal the reading start');
  assert.equal(updates, 1);
  select(-1, true);
  select(stories.length, true);
  assert.equal(context.manuallyPaused, false, 'invalid navigation must not pause or change the current case');
  assert.equal(context.selectedStory, 3);
});

test('manual mobile navigation lands below the measured header and sticky strip without scrolling desktop', () => {
  const scrolls = [];
  const context = {
    storyMobileLayout: { matches: true },
    storyArticle: { getBoundingClientRect: () => ({ top: -850 }) },
    storySiteHeader: { getBoundingClientRect: () => ({ height: 69 }) },
    storyTabsShell: { getBoundingClientRect: () => ({ height: 128 }) },
    getComputedStyle: () => ({ marginBottom: '0px' }),
    motionPreference: { matches: false },
    window: { scrollY: 2200, scrollTo(value) { scrolls.push(value); } }
  };
  const reveal = storyHelper('revealStoryStart', context);
  reveal();
  assert.equal(scrolls[0].top, 1153);
  assert.equal(scrolls[0].behavior, 'smooth');
  context.storyMobileLayout.matches = false;
  reveal();
  assert.equal(scrolls.length, 1);
  context.storyMobileLayout.matches = true;
  context.motionPreference.matches = true;
  context.window.scrollY = 0;
  reveal();
  assert.equal(scrolls[1].top, 0);
  assert.equal(scrolls[1].behavior, 'instant');
});

test('switching between single photos, two channels and video restores media visibility and labels', () => {
  const image = () => ({ removeAttribute(name) { delete this[name]; } });
  const context = {
    storyMedia: { classList: { toggle(name, value) { this[name] = value; } } },
    storyVideo: { ...image(), getAttribute(name) { return this[name]; } },
    storyBeforePhase: { parentElement: {} }, storyAfterPhase: {},
    storyBeforeImage: image(), storyAfterImage: image(),
    storyBeforePlaceholder: {}, storyAfterPlaceholder: {}, storyVideoPlaying: false
  };
  storyHelper('setStoryPhoto', context);
  storyHelper('setStoryVideo', context);
  const setMedia = storyHelper('setStoryMedia', context);
  for (const index of [1, 2, 3]) {
    setMedia(stories[index]);
    assert.equal(context.storyBeforePhase.parentElement.hidden, true);
    assert.equal(context.storyMedia.classList['has-single-image'], true);
    assert.equal(context.storyAfterImage.src, stories[index].afterImage);
    assert.equal(context.storyAfterPhase.textContent, 'Hình ảnh kênh');
    assert.equal(context.storyAfterPhase.hidden, true);
  }
  setMedia(stories[4]);
  assert.equal(context.storyBeforePhase.parentElement.hidden, false);
  assert.equal(context.storyMedia.classList['has-single-image'], false);
  assert.equal(context.storyBeforeImage.src, stories[4].beforeImage);
  assert.equal(context.storyBeforePhase.textContent, 'Kênh cá nhân');
  assert.equal(context.storyAfterPhase.textContent, 'Kênh spa');
  assert.equal(context.storyAfterPhase.hidden, false);
  setMedia(stories[0]);
  assert.equal(context.storyBeforePhase.parentElement.hidden, false);
  assert.equal(context.storyMedia.classList['has-video'], true);
  assert.equal(context.storyBeforePhase.textContent, 'Video chia sẻ');
  assert.equal(context.storyAfterPhase.textContent, 'Hình ảnh kênh');
  assert.equal(context.storyAfterPhase.hidden, false);
  setMedia(stories[1]);
  assert.equal(context.storyVideo.src, undefined);
  assert.equal(context.storyBeforeImage.src, undefined);
  assert.equal(context.storyMedia.classList['has-video'], false);
  assert.equal(context.storyAfterImage.src, stories[1].afterImage);
});

test('outcome emphasis preserves each case copy and marks only its selected phrases', () => {
  const createElement = tag => ({ tag, children: [], append(...nodes) { this.children.push(...nodes); } });
  const render = storyHelper('renderStoryOutcome', { document: { createElement } });
  for (const story of stories) {
    const bold = [];
    for (const text of story.after) {
      const item = render(text, story.afterHighlights);
      assert.equal(item.children.map(node => typeof node === 'string' ? node : node.textContent).join(''), text);
      bold.push(...item.children.filter(node => node.tag === 'strong').map(node => node.textContent));
    }
    assert.deepEqual(bold, story.afterHighlights);
  }
  const plain = render(stories[1].after[0]);
  assert.deepEqual(plain.children, [stories[1].after[0]]);
  const literal = render('<img onerror="example"> result', ['result']);
  assert.equal(literal.children[0], '<img onerror="example"> ');
});

test('switching away from the video removes its source and restores comparison labels', () => {
  const video = { hidden: true, getAttribute(name) { return this[name]; }, removeAttribute(name) { delete this[name]; } };
  const context = {
    storyVideo: video, storyVideoPlaying: true,
    storyMedia: { classList: { toggle(name, value) { this[name] = value; } } },
    storyBeforePhase: {}, storyAfterPhase: {}, storyBeforePlaceholder: {}, storyBeforeImage: {}
  };
  const setVideo = storyHelper('setStoryVideo', context);
  setVideo(stories[0].videoId);
  assert.match(video.src, /^https:\/\/www\.tiktok\.com\/player\/v1\/7675332986690129170\?autoplay=0/);
  assert.equal(video.hidden, false);
  assert.equal(context.storyBeforePlaceholder.hidden, true);
  assert.equal(context.storyBeforePhase.textContent, 'Video chia sẻ');
  setVideo(undefined);
  assert.equal(video.src, undefined, 'hidden iframe must not continue the previous video');
  assert.equal(video.hidden, true);
  assert.equal(context.storyVideoPlaying, false);
  assert.equal(context.storyBeforePhase.textContent, 'Trước');
  assert.equal(context.storyAfterPhase.textContent, 'Sau');
});

test('only the current TikTok iframe can suspend the story timer while playing or buffering', () => {
  let updates = 0;
  const player = {};
  const context = { storyVideo: { hidden: false, contentWindow: player }, storyVideoPlaying: false, updateStoryPlayback() { updates++; } };
  const onMessage = storyHelper('onStoryVideoMessage', context);
  const event = value => ({ origin: 'https://www.tiktok.com', source: player, data: { 'x-tiktok-player': true, type: 'onStateChange', value } });
  onMessage({ ...event(1), origin: 'https://other.example' });
  onMessage({ ...event(1), source: {} });
  assert.equal(updates, 0);
  for (const state of [1, 3]) { onMessage(event(state)); assert.equal(context.storyVideoPlaying, true); }
  for (const state of [2, 0]) { onMessage(event(state)); assert.equal(context.storyVideoPlaying, false); }
  context.storyVideo.hidden = true;
  onMessage(event(1));
  assert.equal(context.storyVideoPlaying, false);
  assert.equal(updates, 4);
});

test('title highlighting keeps copy as text and clears the previous emphasis', () => {
  const title = { children: [], replaceChildren() { this.children = []; this.textContent = ''; }, append(...children) { this.children.push(...children); } };
  const context = { storyTitle: title, document: { createElement(tag) { return { tag }; } } };
  const render = storyHelper('renderStoryTitle', context);
  render('Từ <img> đến triệu views', 'triệu views');
  assert.equal(title.children[0], 'Từ <img> đến ');
  assert.equal(title.children[1].textContent, 'triệu views');
  assert.equal(title.children[1].className, 'story-title-highlight');
  render('Tiêu đề tiếp theo', 'không có');
  assert.equal(title.children.length, 0);
  assert.equal(title.textContent, 'Tiêu đề tiếp theo');
});

test('reported peaks and follower figures retain their source units', () => {
  assert.deepEqual(stories.map(s => s.metrics[0].value), ['21,5 triệu', '1,5 triệu', '1,8 triệu', '714,8K', '1,1 triệu']);
  assert.deepEqual(stories.map(s => s.metrics[1].value), ['23K+', '11,7K+', '10K+', '3.000+', '4.100+']);
});
