const test = require('node:test');
const assert = require('node:assert/strict');
const { validateDraft, validatePhotos } = require('../services/photoDraftService');

const raw = { title: 'Family stay in Ranchi', description: 'Family-run stay. Home-cooked litti chokha.', stayDescription: 'A bright room.', mealDescription: 'Litti chokha.', tags: ['local'], detailsToConfirm: [] };

for (const service of ['stay', 'meal', 'both']) test(`${service} draft maps only chosen services`, () => {
  const draft = validateDraft(raw, service);
  assert.equal(Boolean(draft.stayDescription), service !== 'meal');
  assert.equal(Boolean(draft.mealDescription), service !== 'stay');
  assert.ok(draft.detailsToConfirm.includes('Price'));
  assert.ok(draft.detailsToConfirm.includes('Guest capacity'));
});

test('unsupported operational claims are removed', () => {
  const draft = validateDraft({ ...raw, description: 'Wi-Fi and parking. Home-cooked litti chokha. Costs ₹800 per night.' }, 'both');
  assert.equal(draft.description, 'Home-cooked litti chokha.');
});

test('invalid photos and excess count are rejected', () => {
  assert.throws(() => validatePhotos([{ mimeType: 'image/png', data: 'YWJj' }]), { status: 400 });
  assert.throws(() => validatePhotos(Array(4).fill({ mimeType: 'image/png', data: 'YWJj' })), { status: 400 });
});
