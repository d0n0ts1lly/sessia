/* Профили и счета в localStorage. Каждое изменение перечитывает данные,
   чтобы две открытые вкладки не затирали друг друга. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Store = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const KEY = 'casino.v1';
  const START_BALANCE = 1000;
  const REFILL_BELOW = 100;

  function createStore(backend) {
    let memory = null; // запасной вариант, если localStorage недоступен
    let persistent = !!backend;

    function newProfile(name) {
      return {
        name: String(name || '').trim().slice(0, 20) || 'Игрок',
        balance: START_BALANCE,
        spins: 0,
        biggest: 0,
        free: {},
      };
    }

    function newId() {
      return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function fresh() {
      const id = newId();
      return { activeId: id, profiles: { [id]: newProfile('Игрок') } };
    }

    function isValid(data) {
      return !!data && !!data.profiles && !!data.profiles[data.activeId]
        && Object.values(data.profiles).every((p) => p && Number.isFinite(p.balance));
    }

    function load() {
      if (persistent) {
        try {
          const raw = backend.getItem(KEY);
          if (raw) {
            const data = JSON.parse(raw);
            if (isValid(data)) return data;
          }
        } catch (e) {
          /* повреждённые данные или запрет доступа — начинаем заново */
        }
      }
      if (memory) return memory;
      const data = fresh();
      save(data);
      return data;
    }

    function save(data) {
      memory = data;
      if (!persistent) return;
      try {
        backend.setItem(KEY, JSON.stringify(data));
      } catch (e) {
        persistent = false;
      }
    }

    function change(fn) {
      const data = load();
      const result = fn(data);
      save(data);
      return result;
    }

    return {
      START_BALANCE,
      REFILL_BELOW,
      KEY,
      isPersistent: () => persistent,

      active() {
        const data = load();
        return Object.assign({ id: data.activeId }, data.profiles[data.activeId]);
      },

      list() {
        const data = load();
        return Object.entries(data.profiles)
          .map(([id, p]) => Object.assign({ id, active: id === data.activeId }, p))
          .sort((a, b) => b.balance - a.balance);
      },

      create(name) {
        return change((data) => {
          const id = newId();
          data.profiles[id] = newProfile(name);
          data.activeId = id;
          return id;
        });
      },

      select(id) {
        change((data) => { if (data.profiles[id]) data.activeId = id; });
      },

      remove(id) {
        change((data) => {
          delete data.profiles[id];
          if (!Object.keys(data.profiles).length) {
            Object.assign(data, fresh());
          } else if (!data.profiles[data.activeId]) {
            data.activeId = Object.keys(data.profiles)[0];
          }
        });
      },

      refill() {
        return change((data) => {
          const p = data.profiles[data.activeId];
          if (p.balance >= REFILL_BELOW) return false;
          p.balance = START_BALANCE;
          return true;
        });
      },

      /*
       * Списывает ставку (или фриспин) и сразу записывает выигрыш, ещё до анимации:
       * перезагрузка страницы посреди спина ничего не теряет.
       * play({ bet, free }) должен вернуть результат Engine.spin.
       */
      playRound(gameId, bet, play) {
        return change((data) => {
          const p = data.profiles[data.activeId];
          const pending = p.free[gameId];
          const free = !!pending && pending.count > 0;
          const stake = free ? pending.bet : bet;
          if (!free && p.balance < stake) return null;

          const result = play({ bet: stake, free });

          if (free) pending.count -= 1;
          else p.balance -= stake;
          p.balance += result.totalWin;
          p.spins += 1;
          p.biggest = Math.max(p.biggest, result.totalWin);

          if (result.freeSpins) {
            const left = free ? pending.count : 0;
            p.free[gameId] = { count: left + result.freeSpins, bet: stake };
          } else if (free && pending.count <= 0) {
            delete p.free[gameId];
          }

          return Object.assign({
            bet: stake,
            free,
            balance: p.balance,
            freeLeft: p.free[gameId] ? p.free[gameId].count : 0,
          }, result);
        });
      },
    };
  }

  return { createStore, KEY, START_BALANCE, REFILL_BELOW };
});
