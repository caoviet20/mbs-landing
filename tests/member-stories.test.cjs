const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const scope = { window: {} };
vm.runInNewContext(readFileSync(path.join(__dirname, '../dist/content.js'), 'utf8'), scope);
const stories = JSON.parse(JSON.stringify(scope.window.membershipContent.stories));

test('selected member cases replace every fictional case in the requested order', () => {
  assert.deepEqual(stories.map(s => s.label), ['Chân gà sốt Thái', 'My đi makeup', 'Phạm Phương', 'Ông chú bán thịt', 'Ngọc Liên nuôi chó mèo']);
  for (const story of stories) {
    assert.equal(story.review, undefined);
    assert.equal(story.beforeMetric, undefined, 'a missing numerical baseline must not be invented');
    assert.equal(story.metrics.length, 2);
    assert.equal(story.image, undefined, 'avatars must not remain in the case presentation');
    assert.equal(story.beforeImage, null);
    assert.equal(story.afterImage, null);
    assert.ok(/^https:\/\/(www\.)?(tiktok|facebook)\.com\//.test(story.profileUrl));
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

test('My makeup chronology remains visible instead of attributing earlier results to Team support', () => {
  const my = stories[1];
  assert.match(my.before, /trước khi tham gia MBS tháng 10\/2026/);
  assert.match(my.result, /Phần lớn kết quả.*trước khi vào MBS/);
  assert.equal(my.metrics[0].value, '4,8 triệu');
});

test('Ngoc Lien personal channel results stay separate from the spa channel', () => {
  const lien = stories[4];
  assert.match(lien.metrics[0].label, /cá nhân/);
  assert.match(lien.metrics[1].unit, /cá nhân/);
  assert.equal(lien.metrics[1].value, '4.169');
  assert.match(lien.result, /1\.263 người theo dõi/);
  assert.equal(lien.secondaryProfileUrl, 'https://www.tiktok.com/@culinthebijou');
});

test('reported peaks and follower figures retain their source units', () => {
  assert.deepEqual(stories.map(s => s.metrics[0].value), ['21,5 triệu', '4,8 triệu', '1,8 triệu', '1,6 triệu', '1,1 triệu']);
  assert.deepEqual(stories.map(s => s.metrics[1].value), ['23K', '12,7K', '10K', '33,3K', '4.169']);
  assert.match(stories[3].metrics[0].unit, /mỗi video/);
  assert.match(stories[3].before, /4,3K/);
});
