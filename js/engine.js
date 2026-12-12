/* Игровая логика без DOM: работает в браузере и в Node (для тестов и симуляции). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BETS = [10, 20, 50, 100, 250, 500, 1000];
  const MAX_CASCADES = 40;

  /*
   * weight — как часто выпадает символ.
   * pays — выплаты:
   *   lines:    множитель ставки на линию за N подряд слева
   *   anywhere: множитель общей ставки, ключ — минимальное количество на поле
   *   cluster:  множитель общей ставки, ключ — минимальный размер группы
   */
  const GAMES = {
    classic: {
      id: 'classic',
      name: 'Вышмат 3×3',
      about: 'Высшая математика. Пять линий: три ряда и две диагонали. Два π слева тоже платят. Три красных диплома в ряд дают главный приз.',
      type: 'lines',
      cols: 3,
      rows: 3,
      lines: [
        [0, 0, 0], [1, 1, 1], [2, 2, 2],
        [0, 1, 2], [2, 1, 0],
      ],
      theme: 'chalk',
      words: { idle: 'Тяните билет', spin: 'Решаем…', miss: 'Пересдача', win: 'Зачёт', big: 'Отлично' },
      symbols: [
        { id: 'pi', name: 'Число π', weight: 9, pays: { 2: 2.1, 3: 11 } },
        { id: 'root', name: 'Корень', weight: 8, pays: { 3: 16 } },
        { id: 'infinity', name: 'Бесконечность', weight: 7, pays: { 3: 21 } },
        { id: 'sigma', name: 'Сумма', weight: 5, pays: { 3: 43 } },
        { id: 'integral', name: 'Интеграл', weight: 3, pays: { 3: 105 } },
        { id: 'diploma', name: 'Красный диплом', weight: 2, pays: { 3: 265 } },
      ],
    },

    video: {
      id: 'video',
      name: 'Прога 5×3',
      about: 'Программирование. Десять линий слева направо. Копипаста заменяет любой символ, кроме кофе. Три чашки кофе в любом месте дают фриспины с выигрышем ×2.',
      type: 'lines',
      cols: 5,
      rows: 3,
      lines: [
        [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2],
        [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
        [0, 0, 1, 2, 2], [2, 2, 1, 0, 0],
        [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1],
      ],
      wild: 'paste',
      scatter: 'coffee',
      scatterName: 'Кофе',
      scatterPays: { 3: 2, 4: 10, 5: 50 },
      freeSpins: { 3: 8, 4: 12, 5: 20 },
      freeMultiplier: 2,
      theme: 'code',
      words: { idle: 'Запускайте сборку', spin: 'Компилируем…', miss: 'Ошибка компиляции', win: 'Тесты прошли', big: 'Релиз удался' },
      symbols: [
        { id: 'semi', name: 'Точка с запятой', weight: 10, pays: { 3: 4.8, 4: 14, 5: 48 } },
        { id: 'braces', name: 'Фигурные скобки', weight: 10, pays: { 3: 4.8, 4: 14, 5: 48 } },
        { id: 'tag', name: 'Тег', weight: 8, pays: { 3: 10, 4: 24, 5: 75 } },
        { id: 'hash', name: 'Решётка', weight: 7, pays: { 3: 14, 4: 38, 5: 115 } },
        { id: 'plusplus', name: 'Инкремент', weight: 6, pays: { 3: 19, 4: 55, 5: 190 } },
        { id: 'bug', name: 'Баг', weight: 4, pays: { 3: 29, 4: 95, 5: 380 } },
        { id: 'release', name: 'Релиз', weight: 3, pays: { 3: 48, 4: 190, 5: 765 } },
        { id: 'paste', name: 'Копипаста (замена)', weight: 2, pays: { 3: 75, 4: 285, 5: 1430 } },
        { id: 'coffee', name: 'Кофе', weight: 2, pays: {} },
      ],
    },

    cascade: {
      id: 'cascade',
      name: 'Алгоритмы 6×5',
      about: 'Основы алгоритмизации. Восемь и больше одинаковых блоков в любых местах. Они выполняются и исчезают, сверху падают новые, а множитель растёт: ×1, ×2, ×3, ×5, ×8.',
      type: 'anywhere',
      cols: 6,
      rows: 5,
      minMatch: 8,
      multipliers: [1, 2, 3, 5, 8],
      theme: 'flow',
      words: { idle: 'Запустите алгоритм', spin: 'Выполняется…', miss: 'Пустой результат', win: 'Сошлось', big: 'Оптимально' },
      symbols: [
        { id: 'terminator', name: 'Начало и конец', weight: 18, pays: { 8: 0.4, 10: 1, 12: 3 } },
        { id: 'process', name: 'Действие', weight: 17, pays: { 8: 0.5, 10: 1.2, 12: 4 } },
        { id: 'io', name: 'Ввод и вывод', weight: 16, pays: { 8: 0.6, 10: 1.5, 12: 5 } },
        { id: 'decision', name: 'Условие', weight: 15, pays: { 8: 0.7, 10: 1.8, 12: 6 } },
        { id: 'loop', name: 'Цикл', weight: 14, pays: { 8: 0.8, 10: 2, 12: 8 } },
        { id: 'array', name: 'Массив', weight: 12, pays: { 8: 1.2, 10: 3, 12: 12 } },
        { id: 'tree', name: 'Дерево', weight: 9, pays: { 8: 2, 10: 6, 12: 25 } },
        { id: 'constant', name: 'Сложность O(1)', weight: 7, pays: { 8: 5, 10: 15, 12: 60 } },
      ],
    },

    cluster: {
      id: 'cluster',
      name: 'Философия 7×7',
      about: 'Пять и больше одинаковых символов, касающихся сторонами. Группа исчезает, и каждый следующий каскад добавляет +1 к множителю.',
      type: 'cluster',
      cols: 7,
      rows: 7,
      minMatch: 5,
      theme: 'marble',
      words: { idle: 'Задайте вопрос', spin: 'Размышляем…', miss: 'Спорно', win: 'Истина', big: 'Эврика' },
      symbols: [
        { id: 'question', name: 'Вопрос', weight: 17, pays: { 5: 0.8, 7: 2.1, 10: 5, 14: 21 } },
        { id: 'scroll', name: 'Свиток', weight: 16, pays: { 5: 1, 7: 2.6, 10: 6, 14: 26 } },
        { id: 'column', name: 'Колонна', weight: 15, pays: { 5: 1.3, 7: 3.1, 10: 8, 14: 31 } },
        { id: 'phi', name: 'Фи', weight: 14, pays: { 5: 1.5, 7: 3.9, 10: 10, 14: 39 } },
        { id: 'lamp', name: 'Идея', weight: 12, pays: { 5: 2.1, 7: 5, 10: 15, 14: 65 } },
        { id: 'amphora', name: 'Амфора', weight: 9, pays: { 5: 3.9, 7: 10, 10: 31, 14: 130 } },
        { id: 'owl', name: 'Сова', weight: 7, pays: { 5: 8, 7: 21, 10: 65, 14: 255 } },
      ],
    },
  };

  /* Равномерное число в [0, 1) из криптогенератора, если он есть. */
  function defaultRng() {
    const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    if (c && c.getRandomValues) {
      const buf = new Uint32Array(1);
      c.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function pickSymbol(game, rng) {
    if (!game.totalWeight) {
      game.totalWeight = game.symbols.reduce((s, x) => s + x.weight, 0);
    }
    let r = rng() * game.totalWeight;
    for (const s of game.symbols) {
      r -= s.weight;
      if (r < 0) return s.id;
    }
    return game.symbols[game.symbols.length - 1].id;
  }

  /* grid[col][row], row 0 — верхний. */
  function makeGrid(game, rng) {
    return Array.from({ length: game.cols }, () =>
      Array.from({ length: game.rows }, () => pickSymbol(game, rng)));
  }

  function symbolById(game, id) {
    return game.symbols.find((s) => s.id === id);
  }

  /* Выплата по порогам: берём самый большой порог, не превышающий count. */
  function tierPay(pays, count) {
    let best = 0;
    for (const key of Object.keys(pays)) {
      if (count >= Number(key)) best = Math.max(best, pays[key]);
    }
    return best;
  }

  function evaluateLine(game, grid, line) {
    const ids = line.map((row, col) => grid[col][row]);
    const wild = game.wild;

    let wildRun = 0;
    while (wildRun < ids.length && ids[wildRun] === wild) wildRun++;

    const target = ids.find((id) => id !== wild);
    let run = 0;
    if (target && target !== game.scatter) {
      while (run < ids.length && (ids[run] === target || ids[run] === wild)) run++;
    }

    const asTarget = run ? symbolById(game, target).pays[run] || 0 : 0;
    const asWild = wildRun ? symbolById(game, wild).pays[wildRun] || 0 : 0;
    if (!asTarget && !asWild) return null;

    return asWild > asTarget
      ? { symbol: wild, count: wildRun, pay: asWild }
      : { symbol: target, count: run, pay: asTarget };
  }

  function lineWins(game, grid, bet) {
    const lineBet = bet / game.lines.length;
    const wins = [];
    game.lines.forEach((line, index) => {
      const hit = evaluateLine(game, grid, line);
      if (!hit) return;
      wins.push({
        symbol: hit.symbol,
        count: hit.count,
        line: index,
        amount: Math.round(hit.pay * lineBet),
        cells: line.slice(0, hit.count).map((row, col) => [col, row]),
      });
    });
    return wins;
  }

  function cellsOf(grid, id) {
    const cells = [];
    grid.forEach((col, c) => col.forEach((s, r) => { if (s === id) cells.push([c, r]); }));
    return cells;
  }

  function anywhereWins(game, grid, bet) {
    const wins = [];
    for (const s of game.symbols) {
      const cells = cellsOf(grid, s.id);
      if (cells.length < game.minMatch) continue;
      wins.push({
        symbol: s.id,
        count: cells.length,
        amount: Math.round(tierPay(s.pays, cells.length) * bet),
        cells,
      });
    }
    return wins;
  }

  function clusterWins(game, grid, bet) {
    const seen = grid.map((col) => col.map(() => false));
    const wins = [];
    for (let c = 0; c < game.cols; c++) {
      for (let r = 0; r < game.rows; r++) {
        if (seen[c][r]) continue;
        const id = grid[c][r];
        const cells = [];
        const stack = [[c, r]];
        seen[c][r] = true;
        while (stack.length) {
          const [x, y] = stack.pop();
          cells.push([x, y]);
          for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
            if (nx < 0 || ny < 0 || nx >= game.cols || ny >= game.rows) continue;
            if (seen[nx][ny] || grid[nx][ny] !== id) continue;
            seen[nx][ny] = true;
            stack.push([nx, ny]);
          }
        }
        if (cells.length < game.minMatch) continue;
        wins.push({
          symbol: id,
          count: cells.length,
          amount: Math.round(tierPay(symbolById(game, id).pays, cells.length) * bet),
          cells,
        });
      }
    }
    return wins;
  }

  /*
   * Убирает выигравшие клетки и досыпает сверху.
   * fall[col][row] — на сколько клеток символ «прилетел» вниз.
   */
  function collapse(game, grid, wins, rng) {
    const gone = new Set();
    wins.forEach((w) => w.cells.forEach(([c, r]) => gone.add(c + ':' + r)));
    const next = [];
    const fall = [];
    for (let c = 0; c < game.cols; c++) {
      const kept = [];
      for (let r = 0; r < game.rows; r++) {
        if (!gone.has(c + ':' + r)) kept.push({ id: grid[c][r], from: r });
      }
      const added = game.rows - kept.length;
      const fresh = Array.from({ length: added }, () => pickSymbol(game, rng));
      next.push(fresh.concat(kept.map((k) => k.id)));
      fall.push(fresh.map(() => added).concat(kept.map((k, i) => added + i - k.from)));
    }
    return { grid: next, fall };
  }

  function cascadeMultiplier(game, index) {
    if (game.multipliers) {
      return game.multipliers[Math.min(index, game.multipliers.length - 1)];
    }
    return index + 1;
  }

  /*
   * Один спин. Возвращает всё, что нужно для показа:
   * steps[i] = { grid, fall, wins, multiplier, win }
   */
  function spin(gameId, bet, options) {
    const game = GAMES[gameId];
    if (!game) throw new Error('Неизвестная игра: ' + gameId);
    const rng = (options && options.rng) || defaultRng;
    const free = !!(options && options.free);

    const steps = [];
    let grid = makeGrid(game, rng);
    let fall = null;
    let totalWin = 0;
    let freeSpins = 0;

    if (game.type === 'lines') {
      const wins = lineWins(game, grid, bet);
      if (game.scatter) {
        const cells = cellsOf(grid, game.scatter);
        const count = Math.min(cells.length, 5);
        if (count >= 3) {
          freeSpins = game.freeSpins[count];
          wins.push({
            symbol: game.scatter,
            count: cells.length,
            amount: Math.round(game.scatterPays[count] * bet),
            cells,
          });
        }
      }
      const multiplier = free ? game.freeMultiplier || 1 : 1;
      const win = wins.reduce((s, w) => s + w.amount, 0) * multiplier;
      steps.push({ grid, fall, wins, multiplier, win });
      totalWin = win;
    } else {
      const find = game.type === 'anywhere' ? anywhereWins : clusterWins;
      for (let i = 0; i < MAX_CASCADES; i++) {
        const wins = find(game, grid, bet);
        const multiplier = cascadeMultiplier(game, i);
        const win = wins.reduce((s, w) => s + w.amount, 0) * multiplier;
        steps.push({ grid, fall, wins, multiplier, win });
        totalWin += win;
        if (!wins.length) break;
        ({ grid, fall } = collapse(game, grid, wins, rng));
      }
    }

    return { steps, totalWin, freeSpins, grid: steps[steps.length - 1].grid };
  }

  return { BETS, GAMES, spin, makeGrid, pickSymbol, lineWins, anywhereWins, clusterWins, collapse, defaultRng };
});
