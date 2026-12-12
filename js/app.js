/* Интерфейс: рисует поле, проигрывает анимации, связывает кнопки. */
(function () {
  'use strict';

  const { GAMES, BETS } = window.Engine;
  const $ = (id) => document.getElementById(id);

  let backend = null;
  try { backend = window.localStorage; } catch (e) { /* доступ запрещён */ }
  const store = window.Store.createStore(backend);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = (n) => n.toLocaleString('ru-RU');

  const state = {
    gameId: 'classic',
    betIndex: 1,
    busy: false,
    auto: 0,
    turbo: false,
    grids: {}, // последнее поле каждого автомата
  };

  const game = () => GAMES[state.gameId];
  const word = (key) => Object.assign(
    { idle: 'Выберите ставку и крутите', spin: 'Крутим…', miss: 'Мимо', win: 'Выигрыш', big: 'Крупный выигрыш' },
    game().words)[key];
  const pace = (ms) => (reducedMotion.matches ? 1 : ms * (state.turbo ? 0.4 : 1));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pendingFree = () => store.active().free[state.gameId];
  const currentBet = () => {
    const free = pendingFree();
    return free ? free.bet : BETS[state.betIndex];
  };

  /* ---------- поле ---------- */

  function cellEl(id) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    const face = document.createElement('div');
    face.innerHTML = window.symbolSvg(id);
    cell.append(face);
    return cell;
  }

  const strips = () => Array.from($('reels').querySelectorAll('.strip'));

  function renderGrid(grid) {
    const reels = $('reels');
    reels.classList.remove('showing');
    reels.style.setProperty('--cols', game().cols);
    reels.style.setProperty('--rows', game().rows);
    reels.setAttribute('role', 'img');
    reels.setAttribute('aria-label', 'Игровое поле ' + game().name);
    reels.replaceChildren(...grid.map((column) => {
      const col = document.createElement('div');
      col.className = 'col';
      const strip = document.createElement('div');
      strip.className = 'strip';
      strip.append(...column.map(cellEl));
      col.append(strip);
      return col;
    }));
  }

  function animate(el, frames, options) {
    return el.animate(frames, Object.assign({ fill: 'backwards' }, options)).finished.catch(() => {});
  }

  /* Барабаны прокручиваются и останавливаются слева направо. */
  async function spinReels(grid) {
    const g = game();
    $('reels').classList.remove('showing');
    Sound.spin();
    await Promise.all(strips().map((strip, c) => {
      const old = Array.from(strip.children);
      const filler = Array.from({ length: 8 + c * 3 }, () => cellEl(Engine.pickSymbol(g, Math.random)));
      const next = grid[c].map(cellEl);
      strip.replaceChildren(...next, ...filler, ...old);
      const distance = (strip.children.length - g.rows) * (strip.clientHeight / g.rows);
      const done = animate(strip, [
        { transform: `translateY(${-distance}px)` },
        { transform: 'translateY(0)' },
      ], { duration: pace(650 + c * 170), easing: 'cubic-bezier(.2,.7,.3,1.04)' });
      return done.then(() => {
        strip.replaceChildren(...next);
        Sound.stop();
      });
    }));
  }

  /* Символы падают сверху. fall[col][row] — высота падения в клетках. */
  async function drop(grid, fall) {
    renderGrid(grid);
    const rows = game().rows;
    const jobs = [];
    strips().forEach((strip, c) => {
      const height = strip.clientHeight / rows;
      Array.from(strip.children).forEach((cell, r) => {
        const n = fall ? fall[c][r] : rows + 1;
        if (!n) return;
        jobs.push(animate(cell, [
          { transform: `translateY(${-n * height}px)` },
          { transform: 'translateY(0)' },
        ], {
          duration: pace(380),
          delay: pace(c * 45 + (rows - r) * 20),
          easing: 'cubic-bezier(.4,0,.6,1.25)',
        }));
      });
    });
    await Promise.all(jobs);
    Sound.stop();
  }

  function highlight(wins) {
    const all = strips();
    $('reels').classList.toggle('showing', wins.length > 0);
    wins.forEach((w) => w.cells.forEach(([c, r]) => all[c].children[r].classList.add('hit')));
  }

  /* ---------- показ раунда ---------- */

  function say(text, won) {
    $('status').textContent = text;
    $('status').classList.toggle('won', !!won);
  }

  function setMultiplier(value) {
    $('multiplier').hidden = !value;
    $('multiplier').textContent = value ? '×' + value : '';
  }

  async function show(round) {
    const g = game();
    const cascading = g.type !== 'lines';
    let shown = 0;
    say(round.free ? 'Фриспин' : word('spin'));

    for (let i = 0; i < round.steps.length; i++) {
      const step = round.steps[i];
      if (!cascading) await spinReels(step.grid);
      else await drop(step.grid, step.fall);

      if (cascading) setMultiplier(step.multiplier > 1 && step.wins.length ? step.multiplier : 0);
      if (!step.wins.length) continue;

      shown += step.win;
      $('marquee').classList.add('lit');
      highlight(step.wins);
      say(word('win') + ', +' + fmt(shown), true);
      Sound.win(Math.min(i, 8));
      await sleep(Math.max(pace(cascading ? 650 : 500), 250));

      if (cascading) {
        const all = strips();
        step.wins.forEach((w) => w.cells.forEach(([c, r]) => all[c].children[r].classList.add('burn')));
        await sleep(pace(280));
        $('marquee').classList.remove('lit');
      }
    }

    setMultiplier(!cascading && round.free && round.totalWin ? g.freeMultiplier : 0);

    let message = round.totalWin ? word('win') + ', +' + fmt(round.totalWin) : word('miss');
    if (round.totalWin >= round.bet * 15) {
      message = word('big') + ', +' + fmt(round.totalWin) + '!';
      $('marquee').classList.add('lit');
      Sound.big();
    }
    if (round.freeSpins) {
      message += `. ${g.scatterName} даёт фриспины: ${round.freeSpins}`;
      $('marquee').classList.add('lit');
      Sound.big();
    }
    say(message, round.totalWin > 0);
  }

  async function playOnce() {
    if (state.busy) return false;
    const round = store.playRound(state.gameId, BETS[state.betIndex], ({ bet, free }) =>
      Engine.spin(state.gameId, bet, { free }));
    if (!round) {
      state.auto = 0;
      say('На счёте не хватает монет. Уменьшите ставку или пополните счёт.');
      refresh();
      return false;
    }

    state.busy = true;
    $('marquee').classList.remove('lit');
    setMultiplier(0);
    refresh();
    // пока крутится, выигрыш на счёте не показываем
    $('balance').textContent = fmt(round.balance - round.totalWin);

    try {
      await show(round);
      state.grids[state.gameId] = round.grid;
    } finally {
      state.busy = false;
      refresh();
    }
    return true;
  }

  async function spinPressed() {
    if (state.auto) { // кнопка «Стоп»
      state.auto = 0;
      refresh();
      return;
    }
    await playOnce();
  }

  async function startAuto() {
    if (state.busy || state.auto) return;
    state.auto = 25;
    while (state.auto > 0) {
      state.auto -= 1;
      if (!(await playOnce())) break;
      if (state.auto > 0) await sleep(Math.max(pace(450), 200));
    }
    state.auto = 0;
    refresh();
  }

  /* ---------- панели ---------- */

  function refresh() {
    const profile = store.active();
    const free = profile.free[state.gameId];
    const bet = currentBet();
    const locked = state.busy || state.auto > 0;

    $('profileBtn').textContent = profile.name;
    $('profileBtn').setAttribute('aria-label', 'Игрок ' + profile.name + ', сменить');
    if (!state.busy) $('balance').textContent = fmt(profile.balance);
    $('bet').textContent = fmt(bet);
    $('betDown').disabled = locked || !!free || state.betIndex === 0;
    $('betUp').disabled = locked || !!free || state.betIndex === BETS.length - 1;
    $('profileBtn').disabled = locked;
    $('tabs').querySelectorAll('button').forEach((b) => {
      b.disabled = locked;
      b.setAttribute('aria-pressed', String(b.dataset.game === state.gameId));
    });

    const spinBtn = $('spinBtn');
    if (state.auto) spinBtn.textContent = `Стоп (${state.auto})`;
    else spinBtn.textContent = free ? `Фриспин (${free.count})` : 'Крутить';
    spinBtn.disabled = !state.auto && (state.busy || (!free && profile.balance < bet));
    $('autoBtn').disabled = locked;

    $('refillBtn').hidden = state.busy || !!free || profile.balance >= store.REFILL_BELOW;
    $('storageWarning').hidden = store.isPersistent();
    renderPaytable(bet);
  }

  function renderPaytable(bet) {
    const g = game();
    const tiers = [...new Set(g.symbols.flatMap((s) => Object.keys(s.pays).map(Number)))].sort((a, b) => a - b);
    const unit = g.type === 'lines' ? bet / g.lines.length : bet;
    const head = tiers.map((t, i) => {
      if (g.type === 'lines') return `<th scope="col">${t} в ряд</th>`;
      const next = tiers[i + 1];
      return `<th scope="col">${next ? `${t}–${next - 1}` : `${t}+`}</th>`;
    }).join('');
    const rows = g.symbols.filter((s) => s.id !== g.scatter).map((s) => `
      <tr><td title="${s.name}">${window.symbolSvg(s.id)}<span class="sr">${s.name}</span></td>${tiers.map((t) =>
        `<td>${s.pays[t] ? fmt(Math.round(s.pays[t] * unit)) : ''}</td>`).join('')}</tr>`).join('');

    let extra = '';
    if (g.scatter) {
      extra = `<table class="pay"><thead><tr><th scope="col">${g.scatterName}</th><th scope="col">Монеты</th><th scope="col">Фриспины</th></tr></thead><tbody>${
        Object.keys(g.freeSpins).map((n) =>
          `<tr><td>${n}</td><td>${fmt(Math.round(g.scatterPays[n] * bet))}</td><td>${g.freeSpins[n]}</td></tr>`).join('')
      }</tbody></table>`;
    }
    $('paytable').innerHTML =
      `<table class="pay"><thead><tr><th scope="col">Символ</th>${head}</tr></thead><tbody>${rows}</tbody></table>${extra}`;
  }

  function renderLinesMap() {
    const g = game();
    const box = $('linesMap');
    box.replaceChildren();
    if (g.type !== 'lines') return;
    g.lines.forEach((line, n) => {
      const map = document.createElement('div');
      map.className = 'linemap';
      map.title = 'Линия ' + (n + 1);
      map.style.gridTemplateColumns = `repeat(${g.cols}, 6px)`;
      for (let r = 0; r < g.rows; r++) {
        for (let c = 0; c < g.cols; c++) {
          const dot = document.createElement('i');
          if (line[c] === r) dot.className = 'on';
          map.append(dot);
        }
      }
      box.append(map);
    });
  }

  function selectGame(id) {
    state.gameId = id;
    const g = game();
    if (!state.grids[id]) state.grids[id] = Engine.makeGrid(g, Math.random);
    $('gameName').textContent = g.name;
    $('gameAbout').textContent = g.about;
    $('marquee').classList.remove('lit');
    document.querySelector('.cabinet').dataset.theme = g.theme || '';
    setMultiplier(0);
    renderGrid(state.grids[id]);
    renderLinesMap();
    say(pendingFree() ? `Остались фриспины: ${pendingFree().count}` : word('idle'));
    refresh();
  }

  function buildTabs() {
    $('tabs').replaceChildren(...Object.values(GAMES).map((g) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.game = g.id;
      const shape = document.createElement('span');
      shape.className = 'shape';
      shape.style.gridTemplateColumns = `repeat(${g.cols}, 4px)`;
      shape.innerHTML = '<i></i>'.repeat(g.cols * g.rows);
      btn.append(shape, g.name);
      btn.addEventListener('click', () => selectGame(g.id));
      return btn;
    }));
  }

  function renderProfiles() {
    $('profileList').replaceChildren(...store.list().map((p) => {
      const li = document.createElement('li');
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'pick';
      pick.setAttribute('aria-current', String(p.active));
      const name = document.createElement('span');
      name.textContent = p.name;
      const money = document.createElement('span');
      money.textContent = fmt(p.balance);
      pick.append(name, money);
      pick.addEventListener('click', () => {
        store.select(p.id);
        $('profiles').close();
        selectGame(state.gameId);
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.textContent = 'Удалить';
      del.addEventListener('click', () => {
        if (!window.confirm(`Удалить игрока «${p.name}» вместе со счётом?`)) return;
        store.remove(p.id);
        renderProfiles();
        selectGame(state.gameId);
      });

      li.append(pick, del);
      return li;
    }));
  }

  function changeBet(delta) {
    state.betIndex = Math.min(BETS.length - 1, Math.max(0, state.betIndex + delta));
    refresh();
  }

  function renderSound() {
    $('soundBtn').textContent = Sound.isOn() ? 'Звук вкл.' : 'Звук выкл.';
  }

  $('spinBtn').addEventListener('click', spinPressed);
  $('autoBtn').addEventListener('click', startAuto);
  $('turboBtn').addEventListener('click', () => {
    state.turbo = !state.turbo;
    $('turboBtn').setAttribute('aria-pressed', String(state.turbo));
  });
  $('betDown').addEventListener('click', () => changeBet(-1));
  $('betUp').addEventListener('click', () => changeBet(1));
  $('soundBtn').addEventListener('click', () => { Sound.toggle(); renderSound(); });
  $('refillBtn').addEventListener('click', () => {
    store.refill();
    say('Счёт пополнен');
    refresh();
  });
  $('profileBtn').addEventListener('click', () => { renderProfiles(); $('profiles').showModal(); });
  $('profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('profileName').value.trim();
    if (!name) return;
    store.create(name);
    $('profileName').value = '';
    $('profiles').close();
    selectGame(state.gameId);
  });

  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat || $('profiles').open) return;
    if (e.target.closest('button, input')) return; // пробел сам нажмёт кнопку
    e.preventDefault();
    spinPressed();
  });

  window.addEventListener('storage', (e) => {
    if (e.key === store.KEY && !state.busy) refresh();
  });

  buildTabs();
  renderSound();
  selectGame(state.gameId);
})();
