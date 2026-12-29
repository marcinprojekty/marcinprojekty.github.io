/* Logika hali bez ekranu. Dwa osobne miejsca na dane:
   `leases` = serwer (umowy, płatności), `ctrl` = sterownik w hali (własna kopia uprawnień).
   O wpuszczeniu decyduje tylko `ctrl`, dlatego brak internetu nie zatrzymuje dostępu. */
(function (root) {
  const TYPES = { S: { m: 4, eur: 45 }, M: { m: 8, eur: 79 }, L: { m: 15, eur: 129 } };
  const DAY = 864e5, TRAVEL = 6000, HOLD_MS = 450, TIMEOUT = 9000, LEFT_OPEN = 45000, STAFF = '*obsługa*';

  const BOXES = [];
  const row = (type, n, x, y, w, h, side) => {
    for (let i = 0; i < n; i++) BOXES.push({ n: BOXES.length + 1, type, x: x + i * w, y, w, h, side, ...TYPES[type] });
  };
  row('L', 8, 5.6, 0, 3.6, 4, 'down');
  row('M', 11, 4.6, 7.5, 2.8, 3, 'up');
  row('M', 11, 4.6, 10.5, 2.8, 3, 'down');
  row('S', 14, 4.6, 17, 2.2, 2.4, 'up');
  const box = n => BOXES[n - 1];

  const NAMES = ['M. Sowa', 'K. Lindner', 'Studio Barwa', 'A. Wrona', 'J. Pohl', 'T. Maliszewski', 'R. Hartwig', 'E. Bielik', 'Café Morgen',
    'P. Dudek', 'S. Kranz', 'L. Zawada', 'Rowery Pętla', 'H. Voss', 'D. Kalina', 'N. Reimann', 'B. Olszak', 'F. Albrecht', 'W. Jaskier', 'C. Thoma'];
  const FREE = [2, 5, 11, 14, 17, 19, 22, 25, 28, 32, 35, 38, 41, 43];

  function log(s, t, k, box, who, src = 'ctrl') {
    const e = { id: ++s.seq, t, k, box, who, src, sent: src === 'srv' || s.net };
    s.log.unshift(e);
    if (s.log.length > 120) s.log.pop();
    return e;
  }
  function alarm(s, t, k, box) {
    if (s.alarms.some(a => !a.ack && a.k === k && a.box === box)) return;
    s.alarms.unshift({ id: ++s.seq, t, k, box, ack: false });
    log(s, t, 'al_' + k, box);
  }

  function seed(t) {
    const s = { v: 2, seq: 0, net: true, power: true, gate: 0, leases: {}, doors: {}, ctrl: { rights: {}, rev: 211, at: t }, log: [], alarms: [], fault: {} };
    BOXES.forEach(b => {
      if (FREE.includes(b.n)) return;
      const overdue = b.n === 7 || b.n === 33;
      s.leases[b.n] = { who: NAMES[(b.n * 7) % NAMES.length], until: t + (overdue ? -4 : 3 + (b.n * 5) % 26) * DAY, blocked: false, pin: String(100000 + (b.n * 73421) % 900000) };
    });
    [[9.6, 'gate_open', 0, 31], [9.55, 'open', 31, 31], [9.1, 'closed', 31, 31], [6.2, 'paid', 13, 13, 'srv'], [5.3, 'deny_expired', 7, 7],
      [3.4, 'gate_open', 0, 20], [3.35, 'open', 20, 20], [2.8, 'closed', 20, 20], [1.1, 'reminder', 33, 33, 'srv']]
      .forEach(([h, k, bx, who, src]) => log(s, t - h * 36e5, k, bx, who ? s.leases[who].who : '', src));
    s.ctrl.rights = copyRights(s);
    return s;
  }

  const copyRights = s => Object.fromEntries(Object.entries(s.leases).map(([n, l]) => [n, { until: l.until, blocked: l.blocked, pin: l.pin }]));
  const pending = s => JSON.stringify(copyRights(s)) !== JSON.stringify(s.ctrl.rights);
  const unsent = s => s.log.filter(e => !e.sent).length;

  function sync(s, t) {
    if (!s.net) return; // sterownik i router są na UPS, więc brak prądu nie blokuje synchronizacji
    if (pending(s)) { s.ctrl.rights = copyRights(s); s.ctrl.rev++; }
    s.ctrl.at = t;
    s.log.forEach(e => { e.sent = true; });
  }
  function setNet(s, on, t) {
    if (s.net === on) return;
    const n = unsent(s);
    s.net = on;
    log(s, t, on ? 'net_on' : 'net_off', 0);
    sync(s, t);
    return n;
  }
  function setPower(s, on, t) {
    if (s.power === on) return;
    s.power = on;
    if (!on) Object.values(s.doors).forEach(d => { d.dir = 0; d.jam = false; });
    log(s, t, on ? 'power_on' : 'power_off', 0);
    sync(s, t);
  }

  function rent(s, n, who, t) {
    if (!s.net) return 'offline';
    if (s.leases[n]) return 'taken';
    s.leases[n] = { who, until: t + 30 * DAY, blocked: false, mine: true, pin: String(100000 + Math.floor(Math.random() * 900000)) };
    log(s, t, 'rented', n, who, 'srv');
    sync(s, t);
    return 'ok';
  }
  function block(s, n, on, t) {
    s.leases[n].blocked = on;
    log(s, t, on ? 'blocked' : 'unblocked', n, STAFF, 'srv');
    sync(s, t);
  }

  function check(s, n, t) {
    const r = s.ctrl.rights[n];
    if (!r) return 'deny_none';
    if (r.blocked) return 'deny_blocked';
    if (r.until < t) return 'deny_expired';
    return 'ok';
  }
  const door = (s, n) => s.doors[n] || (s.doors[n] = { pos: 0, dir: 0, since: 0, hold: 0, openAt: 0 });

  /** Otwarcie przez najemcę albo obsługę. Obsługa działa zdalnie, więc potrzebuje internetu. */
  function open(s, n, t, admin) {
    if (!s.power) return 'no_power';
    if (admin && !s.net) return 'offline';
    const who = admin ? STAFF : (s.leases[n] || {}).who;
    const res = admin ? 'ok' : check(s, n, t);
    if (res !== 'ok') { log(s, t, res, n, who); return res; }
    const d = door(s, n);
    if (d.pos >= 100) return 'ok';
    d.dir = 1; d.jam = false; d.since = t; d.to = 100;
    log(s, t, 'open', n, who);
    return 'ok';
  }
  function openGate(s, n, t) {
    if (!s.power) return 'no_power';
    const res = check(s, n, t), who = (s.leases[n] || {}).who;
    log(s, t, res === 'ok' ? 'gate_open' : res, res === 'ok' ? 0 : n, who);
    if (res === 'ok') s.gate = t + 12000;
    return res;
  }
  function stop(s, n) { const d = door(s, n); d.dir = 0; d.jam = false; }

  /** Zamykanie tylko z przytrzymaniem: bez odświeżenia co HOLD_MS roleta staje sama. */
  function hold(s, n, t) {
    const d = door(s, n);
    if (!s.power) return 'no_power';
    if (d.pos <= 0 || d.jam) return 'stop';
    if (d.dir !== -1) { d.dir = -1; d.since = t; }
    d.hold = t + HOLD_MS;
    return 'ok';
  }

  function tick(s, dt, t) {
    let changed = false;
    for (const [n, d] of Object.entries(s.doors)) {
      const id = +n;
      if (d.dir === -1 && t > d.hold) { d.dir = 0; changed = true; }
      if (d.dir) {
        const f = s.fault[n];
        if (f !== 'stuck') d.pos = Math.max(0, Math.min(100, d.pos + d.dir * dt / TRAVEL * 100));
        if (f === 'obstacle' && d.dir === -1 && d.pos <= 38) {
          d.dir = 1; d.to = Math.min(100, d.pos + 22); d.jam = true; d.since = t; changed = true; alarm(s, t, 'obstacle', id);
        } else if (f === 'stuck' && t - d.since > TIMEOUT / 3) { d.dir = 0; changed = true; alarm(s, t, 'stuck', id); }
        else if (d.dir === 1 && d.pos >= d.to) { d.dir = 0; d.jam = false; changed = true; }
        else if (d.dir === -1 && d.pos <= 0) {
          d.dir = 0; changed = true;
          if (f === 'sensor') alarm(s, t, 'sensor', id); else log(s, t, 'closed', id, (s.leases[n] || {}).who);
        }
      }
      if (d.dir || d.pos <= 0) { d.openAt = 0; d.told = false; }
      else if (!d.openAt) d.openAt = t;
      else if (!d.told && t - d.openAt > LEFT_OPEN) { d.told = true; alarm(s, t, 'left_open', id); changed = true; }
    }
    if (s.gate && s.power && t > s.gate) { s.gate = 0; log(s, t, 'gate_closed', 0); changed = true; }
    return changed;
  }

  const status = (s, n, t) => { const l = s.leases[n]; return !l ? 'free' : l.blocked ? 'blocked' : l.until < t ? 'overdue' : 'ok'; };
  const stats = (s, t) => {
    const ns = Object.keys(s.leases);
    return { taken: ns.length, eur: ns.reduce((a, n) => a + box(n).eur, 0), overdue: ns.filter(n => s.leases[n].until < t).length, open: Object.values(s.doors).filter(d => d.pos > 0).length };
  };

  /** Trasa od bramy do drzwi, w metrach. */
  function route(n) {
    const b = box(n), cx = b.x + b.w / 2, dy = b.side === 'down' ? b.y + b.h : b.y;
    const aisle = dy < 10 ? 5.75 : 15.25, side = cx < 20 ? 1.4 : 38.6;
    return [[19, 25], [19, 20.6], [side, 20.6], [side, aisle], [cx, aisle], [cx, dy]];
  }

  const api = { STAFF, TYPES, BOXES, box, seed, sync, setNet, setPower, rent, block, check, open, openGate, stop, hold, tick, door, status, stats, pending, unsent, route };
  if (typeof module !== 'undefined') module.exports = api; else root.Hala = api;
})(this);
