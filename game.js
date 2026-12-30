// Очки, звания и покупки. Всё хранится на телефоне
export const SLOTS = [['device', 'Аппарат'], ['lamp', 'Лампа'], ['desk', 'Стол'], ['wall', 'Стены'], ['paint', 'Краска'], ['album', 'Альбом']];
// первый товар в каждом ряду бесплатный и стоит с самого начала
export const GOODS = {
  device: [['lever', 'С рычагом', 0], ['three', 'Три кнопки', 0], ['phone', 'Телефон', 250], ['knife', 'Рубильник', 400]],
  lamp: [['red', 'Красная', 0], ['amber', 'Янтарная', 80], ['blue', 'Синяя', 120], ['violet', 'Лиловая', 200]],
  desk: [['black', 'Чёрный мрамор', 0], ['white', 'Белый мрамор', 100], ['oak', 'Дуб', 140], ['onyx', 'Зелёный оникс', 200]],
  wall: [['walnut', 'Орех', 0], ['oak', 'Светлый дуб', 90], ['bunker', 'Бункер', 120], ['velvet', 'Бархат', 180]],
  paint: [['red', 'Эмаль', 0], ['black', 'Чёрный лак', 90], ['ice', 'Лёд', 140], ['gold', 'Золото', 300]],
  album: [['green', 'Зелёная кожа', 0], ['wine', 'Бордо', 90], ['plush', 'Розовый плюш', 130], ['gold', 'Золото', 250]]
};
export const REWARD = {breeze: 10, storm: 25, evac: 50};
export const RANKS = [[0, 'Младший метеоролог'], [100, 'Наблюдатель за ветром'], [300, 'Старший синоптик'], [700, 'Командир циклона'], [1500, 'Повелительница циклонов']];
const GOLD = ['#fff0c4', '#dba953', '#83571b'], SILVER = ['#ffffff', '#c3c8cc', '#71787e'], COPPER = ['#ffd9bd', '#cf8350', '#743b17'];
// id, имя, как получить, очки, вид медали
const medal = (id, name, how, gift, tone, ribbon, icon) => ({id, name, how, gift, tone, ribbon, icon});
export const MEDALS = [
  medal('first', 'Первое дуновение', 'Подай первую тревогу', 20, COPPER, ['#2c6a8f', '#e9e2d0'], 'M6 18h24a6 6 0 1 0-6-6M6 26h32a6 6 0 1 1-6 6M6 34h14'),
  medal('rose', 'Роза ветров', 'Все три степени за один день', 40, SILVER, ['#8d1c17', '#e8c069'], 'M24 5l5 14 14 5-14 5-5 14-5-14-14-5 14-5z'),
  medal('night', 'Ночной дозор', 'Тревога с 2 до 5 утра', 40, SILVER, ['#1c2550', '#8f9fd8'], 'M31 7a18 18 0 1 0 11 24A15 15 0 0 1 31 7z'),
  medal('morning', 'Утренний бриз', 'Бриз с 5 до 9 утра', 30, COPPER, ['#c9741a', '#ffe0a0'], 'M5 36h38M12 36a12 12 0 0 1 24 0M24 9v8M8 18l5 5M40 18l-5 5'),
  medal('five', 'Пять баллов', 'Доведи до визита в кабинет', 50, GOLD, ['#111113', '#b3130f'], 'M24 5l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z'),
  medal('calm', 'Затишье перед бурей', 'Сутки тишины, потом сразу эвакуация', 60, SILVER, ['#33505c', '#c9dde0'], 'M13 27a9 9 0 1 1 3-17 11 11 0 0 1 20 5 7 7 0 0 1 0 12zM25 27l-6 9h8l-4 8'),
  medal('phone', 'Алло, это штаб', '10 тревог с телефона', 50, COPPER, ['#b3130f', '#f3e7cf'], 'M6 18c0-10 36-10 36 0v4h-9v-5H15v5H6zM15 24h18l5 17H10z'),
  medal('knife', 'Рука Франкенштейна', '10 тревог рубильником', 60, COPPER, ['#3f6b2c', '#d4e49a'], 'M27 4L11 27h12l-3 17 17-25H25z'),
  medal('evac', 'Начальник эвакуации', '20 эвакуаций', 80, GOLD, ['#b3130f', '#ffd27a'], 'M8 5h20v38H8zM28 24h15M37 17l7 7-7 7M22 24h.1'),
  medal('design', 'Дизайнер бури', 'Смени лампу, стол, стены и краску', 80, SILVER, ['#5c2380', '#e4c6f5'], 'M7 41l5-13L33 7l8 8-21 21zM28 12l8 8'),
  medal('week', 'Серия циклонов', 'Тревоги 7 дней подряд', 150, GOLD, ['#0d5a34', '#e8c069'], 'M24 24c0-4 6-4 6 1s-9 8-13 1 2-16 11-15 14 11 11 19-14 14-23 10'),
  medal('hundred', 'Сотый порыв', '100 тревог', 150, GOLD, ['#0f2f6b', '#ffd27a'], 'M8 15l6-4v26M20 24c0-16 10-16 10 0s-10 16-10 0M33 24c0-16 10-16 10 0s-10 16-10 0')
];
const dayKey = (t, back = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).toDateString(); };
const HOUR = 3600000, PAID = 5; // за час оплачиваются пять тревог

export function openGame(store, gift = 0) {
  const fresh = {points: gift, total: 0, owned: [], paid: [], on: {}, medals: {}, rankAt: {}, count: 0, evacs: 0, by: {}, days: 0, day: '', today: [], lastAt: 0, fresh: false};
  let s;
  try { s = {...fresh, ...JSON.parse(localStorage.getItem(store))}; } catch { s = fresh; }
  if (!Array.isArray(s.owned)) s.owned = [];
  if (!Array.isArray(s.paid)) s.paid = [];
  if (!Number.isFinite(s.points)) s.points = 0;
  if (!Number.isFinite(s.total)) s.total = 0;
  for (const k of ['medals', 'rankAt', 'by']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  if (!Array.isArray(s.today)) s.today = [];
  const save = () => { try { localStorage.setItem(store, JSON.stringify(s)); } catch {} };
  const good = (slot, id) => GOODS[slot].find(g => g[0] === id);
  const owns = (slot, id) => !!good(slot, id) && (good(slot, id)[2] === 0 || s.owned.includes(slot + ':' + id));
  // очки идут и в кошелёк, и в выслугу; новые звания запоминаем с датой
  const pay = n => { s.points += n; s.total += n; stamp(); };
  const stamp = () => RANKS.forEach((r, i) => { if (s.total >= r[0] && !s.rankAt[i]) s.rankAt[i] = Date.now(); });
  const award = ids => { const got = MEDALS.filter(m => ids.includes(m.id) && !s.medals[m.id]); got.forEach(m => { s.medals[m.id] = Date.now(); pay(m.gift); }); if (got.length) s.fresh = true; return got; };
  stamp();
  const rankAt = total => RANKS.filter(r => total >= r[0]).at(-1)[1];
  return {
    get state() { return s; },
    seen() { s.fresh = false; save(); },
    // сменила вид кабинета: вдруг это медаль
    styled() { const o = this.outfit(), all = ['lamp', 'desk', 'wall', 'paint'].every(k => o[k] !== GOODS[k][0][0]); const before = rankAt(s.total), medals = award(all ? ['design'] : []); save(); return {medals, rank: rankAt(s.total) === before ? null : rankAt(s.total)}; },
    get points() { return s.points; },
    get rank() { return rankAt(s.total); },
    get progress() { const i = RANKS.findIndex(x => x[0] > s.total); return i < 0 ? 1 : (s.total - RANKS[i - 1][0]) / (RANKS[i][0] - RANKS[i - 1][0]); }, // путь до следующего звания, 0..1
    get next() { const r = RANKS.find(x => x[0] > s.total); return r ? {left: r[0] - s.total, name: r[1]} : null; },
    owns,
    outfit: () => Object.fromEntries(SLOTS.map(([slot]) => [slot, owns(slot, s.on?.[slot]) ? s.on[slot] : GOODS[slot][0][0]])),
    wear(slot, id) { if (!owns(slot, id)) return false; s.on = {...s.on, [slot]: id}; save(); return true; },
    buy(slot, id) {
      const g = good(slot, id);
      if (!g || owns(slot, id) || s.points < g[2]) return false;
      s.points -= g[2]; s.owned.push(slot + ':' + id); save(); return true;
    },
    // удавшаяся тревога: очки, медали и звание, если оно новое. inHour: какая по счёту за час
    earn(level, device, inHour) {
      const now = Date.now(), before = rankAt(s.total), hour = new Date(now).getHours(), quiet = s.lastAt && now - s.lastAt >= 24 * HOUR;
      s.count++; s.by[device] = (s.by[device] || 0) + 1; if (level === 'evac') s.evacs++;
      if (s.day !== dayKey(now)) { s.days = s.day === dayKey(now, 1) ? s.days + 1 : 1; s.day = dayKey(now); s.today = []; }
      if (!s.today.includes(level)) s.today.push(level);
      s.lastAt = now;
      s.paid = s.paid.filter(t => now - t < HOUR && t <= now);
      const got = s.paid.length < PAID ? REWARD[level] : 0;
      if (got) { s.paid.push(now); pay(got); }
      const won = {first: true, rose: s.today.length === 3, night: hour >= 2 && hour < 5, morning: level === 'breeze' && hour >= 5 && hour < 9, five: inHour >= 5, calm: quiet && level === 'evac',
        phone: s.by.phone >= 10, knife: s.by.knife >= 10, evac: s.evacs >= 20, week: s.days >= 7, hundred: s.count >= 100};
      const medals = award(Object.keys(won).filter(k => won[k]));
      const rank = rankAt(s.total) === before ? null : rankAt(s.total);
      if (rank) s.fresh = true;
      save();
      return {got, medals, rank};
    }
  };
}
