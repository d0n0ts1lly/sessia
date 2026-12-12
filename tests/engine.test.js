'use strict';

const test = require('node:test');
const assert = require('node:assert');
const Engine = require('../js/engine.js');
const Store = require('../js/storage.js');

const { GAMES } = Engine;

function memoryBackend() {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
}

const columns = (rows) => rows[0].map((_, c) => rows.map((r) => r[c]));

test('вышмат: горизонтальная линия и два π', () => {
  const grid = columns([
    ['diploma', 'diploma', 'diploma'],
    ['pi', 'pi', 'root'],
    ['infinity', 'sigma', 'integral'],
  ]);
  const wins = Engine.lineWins(GAMES.classic, grid, 50);
  assert.deepStrictEqual(wins.map((w) => [w.symbol, w.count]), [['diploma', 3], ['pi', 2]]);
});

test('копипаста заменяет символы, но не кофе', () => {
  const blank = ['braces', 'tag', 'hash', 'plusplus', 'bug'];
  const make = (middle) => columns([blank, middle, ['tag', 'hash', 'plusplus', 'bug', 'braces']]);
  const top = (grid) => Engine.lineWins(GAMES.video, grid, 100).find((w) => w.line === 0);

  assert.strictEqual(top(make(['paste', 'release', 'paste', 'release', 'braces'])).count, 4);
  assert.strictEqual(top(make(['paste', 'paste', 'coffee', 'release', 'release'])), undefined);
});

test('группа считается только по соседним клеткам', () => {
  const ids = ['question', 'scroll', 'column', 'phi', 'lamp', 'amphora', 'owl'];
  const grid = Array.from({ length: 7 }, (_, c) =>
    Array.from({ length: 7 }, (_, r) => ids[(c + 2 * r) % 7]));
  assert.strictEqual(Engine.clusterWins(GAMES.cluster, grid, 100).length, 0);
  for (let c = 0; c < 5; c++) grid[c][0] = 'owl';
  const wins = Engine.clusterWins(GAMES.cluster, grid, 100);
  assert.strictEqual(wins.length, 1);
  assert.ok(wins[0].count >= 5);
});

test('после каскада оставшиеся символы опускаются вниз', () => {
  const game = { cols: 1, rows: 4, symbols: [{ id: 'new', weight: 1 }] };
  const { grid, fall } = Engine.collapse(game, [['a', 'b', 'c', 'd']],
    [{ cells: [[0, 1], [0, 3]] }], () => 0);
  assert.deepStrictEqual(grid, [['new', 'new', 'a', 'c']]);
  assert.deepStrictEqual(fall, [[2, 2, 2, 1]]);
});

test('выигрыш спина равен сумме шагов', () => {
  for (const id of Object.keys(GAMES)) {
    for (let i = 0; i < 500; i++) {
      const res = Engine.spin(id, 100);
      assert.strictEqual(res.totalWin, res.steps.reduce((s, x) => s + x.win, 0));
      assert.ok(Number.isInteger(res.totalWin));
    }
  }
});

test('ставка списывается, выигрыш зачисляется, фриспины бесплатны', () => {
  const store = Store.createStore(memoryBackend());
  const first = store.playRound('video', 100, () => ({ totalWin: 30, freeSpins: 2 }));
  assert.strictEqual(first.balance, 930);
  const free = store.playRound('video', 500, ({ bet }) => {
    assert.strictEqual(bet, 100);
    return { totalWin: 10, freeSpins: 0 };
  });
  assert.strictEqual(free.balance, 940);
  assert.strictEqual(free.freeLeft, 1);
});

test('нельзя поставить больше, чем есть; счёт переживает перезагрузку', () => {
  const backend = memoryBackend();
  const store = Store.createStore(backend);
  assert.strictEqual(store.playRound('classic', 5000, () => assert.fail()), null);
  store.playRound('classic', 1000, () => ({ totalWin: 0, freeSpins: 0 }));
  const reopened = Store.createStore(backend);
  assert.strictEqual(reopened.active().balance, 0);
  assert.strictEqual(reopened.refill(), true);
  assert.strictEqual(reopened.active().balance, 1000);
});

test('повреждённые данные не ломают запуск', () => {
  const backend = memoryBackend();
  backend.setItem(Store.KEY, '{oops');
  assert.strictEqual(Store.createStore(backend).active().balance, 1000);
});

test('для каждого символа нарисован значок', () => {
  global.window = {};
  require('../js/symbols.js');
  for (const game of Object.values(GAMES)) {
    for (const { id } of game.symbols) {
      assert.match(global.window.symbolSvg(id), /<(path|rect|circle|ellipse)/, id);
    }
  }
  delete global.window;
});
