import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MockSubscriptionProvider,
  validateConnectionInput,
} from './provider';
import {
  addHistoryRecord,
  MAX_HISTORY_ENTRIES,
  parseHistoryJson,
} from './history';
import type { HistoryEntry } from './models';

const FAST_DELAYS = {
  connectMs: 0,
  timeoutMs: 0,
  categoriesMs: 0,
  contentMs: 0,
  playbackMs: 0,
  disconnectMs: 0,
};

test('validateConnectionInput rejects blank portal or MAC', () => {
  assert.equal(validateConnectionInput('', '00:1A:79:D5:5B:01'), 'Portal y MAC son obligatorios.');
  assert.equal(validateConnectionInput('http://portal.test/c/', '   '), 'Portal y MAC son obligatorios.');
  assert.equal(validateConnectionInput('http://portal.test/c/', '00:1A:79:D5:5B:01'), null);
});

test('MockSubscriptionProvider handles valid, blocked, expired, timeout, and not-found MACs', async () => {
  const provider = new MockSubscriptionProvider(FAST_DELAYS);

  const ok = await provider.connect('http://mi-servidor.example/c/', '00:1A:79:D5:5B:01');
  assert.equal(ok.isValid, true);
  assert.equal(ok.statusCode, 'OK');
  assert.equal(ok.expirationDate, '15/12/2026');
  assert.equal(provider.isConnected, true);

  const categories = await provider.getCategories();
  assert.deepEqual(categories, ['TV', 'Películas', 'Series', 'Favoritos']);

  const tvItems = await provider.getContent('TV');
  assert.equal(tvItems.length, 2);
  assert.equal(tvItems[0].id, 'tv1');
  assert.equal(tvItems[1].id, 'tv2');

  const movieItems = await provider.getContent('Películas');
  assert.equal(movieItems.length, 1);
  assert.equal(movieItems[0].id, 'Películas_1');

  const tv1Url = await provider.getPlaybackResource('tv1');
  assert.match(tv1Url, /^https:\/\/.*BigBuckBunny\.mp4$/);
  const tv2Url = await provider.getPlaybackResource('tv2');
  assert.match(tv2Url, /^https:\/\/.*ElephantsDream\.mp4$/);

  const blocked = await provider.connect('http://mi-servidor.example/c/', '00:1A:79:D5:5B:02');
  assert.equal(blocked.isValid, false);
  assert.equal(blocked.statusCode, 'BLOCKED');
  assert.equal(blocked.message, 'Your STB is blocked');
  assert.deepEqual(await provider.getCategories(), []);

  const expired = await provider.connect('http://mi-servidor.example/c/', '00:1A:79:D5:5B:03');
  assert.equal(expired.isValid, false);
  assert.equal(expired.statusCode, 'EXPIRED');
  assert.equal(expired.message, 'Subscription Expired');

  const timedOut = await provider.connect('http://mi-servidor.example/c/', '00:1A:79:timeout');
  assert.equal(timedOut.isValid, false);
  assert.equal(timedOut.statusCode, 'ERROR');

  const notFound = await provider.connect('http://mi-servidor.example/c/', '00:1A:79:D5:5B:99');
  assert.equal(notFound.isValid, false);
  assert.equal(notFound.statusCode, 'NOT_FOUND');
});

test('MockSubscriptionProvider disconnect clears session state', async () => {
  const provider = new MockSubscriptionProvider(FAST_DELAYS);
  await provider.connect('http://mi-servidor.example/c/', '00:1A:79:D5:5B:01');
  assert.equal(provider.isConnected, true);

  await provider.disconnect();
  assert.equal(provider.isConnected, false);
  assert.deepEqual(await provider.getCategories(), []);
  assert.deepEqual(await provider.getContent('TV'), []);
});

test('addHistoryRecord deduplicates portal+mac, prepends newest, and caps at 50 entries', () => {
  let entries: HistoryEntry[] = [];
  entries = addHistoryRecord(entries, 'http://p1/c/', '00:1A:79:00:00:01', 'OK', '2026-01-01T00:00:00Z');
  entries = addHistoryRecord(entries, 'http://p1/c/', '00:1A:79:00:00:02', 'ERROR', '2026-01-01T00:01:00Z');
  entries = addHistoryRecord(entries, 'http://p1/c/', '00:1A:79:00:00:01', 'ERROR', '2026-01-01T00:02:00Z');

  assert.equal(entries.length, 2);
  assert.equal(entries[0].mac, '00:1A:79:00:00:01');
  assert.equal(entries[0].status, 'ERROR');
  assert.equal(entries[1].mac, '00:1A:79:00:00:02');

  let many: HistoryEntry[] = [];
  for (let i = 0; i < 65; i += 1) {
    many = addHistoryRecord(many, 'http://p1/c/', `00:1A:79:00:00:${String(i).padStart(2, '0')}`, 'OK');
  }
  assert.equal(many.length, MAX_HISTORY_ENTRIES);
  assert.equal(many[0].mac, '00:1A:79:00:00:64');
});

test('parseHistoryJson safely ignores malformed JSON and invalid entries', () => {
  assert.deepEqual(parseHistoryJson('not-json'), []);
  assert.deepEqual(parseHistoryJson(null), []);
  const valid = parseHistoryJson(
    JSON.stringify([
      { portal: 'http://a/c/', mac: '00:01', status: 'OK', timestamp: '2026-01-01' },
      { portal: 123, mac: 'bad', status: 'OK' },
      { portal: 'http://b/c/', mac: '00:02', status: 'INVALID' },
    ]),
  );
  assert.equal(valid.length, 1);
  assert.equal(valid[0].mac, '00:01');
});
