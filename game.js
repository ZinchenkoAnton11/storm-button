// Очки, звания и покупки. Всё хранится на телефоне
export const SLOTS = [['device', 'Аппарат'], ['lamp', 'Лампа'], ['desk', 'Стол'], ['wall', 'Стены'], ['paint', 'Краска']];
// первый товар в каждом ряду бесплатный и стоит с самого начала
export const GOODS = {
  device: [['lever', 'С рычагом', 0], ['three', 'Три кнопки', 0], ['phone', 'Телефон', 250], ['knife', 'Рубильник', 400]],
  lamp: [['red', 'Красная', 0], ['amber', 'Янтарная', 80], ['blue', 'Синяя', 120], ['violet', 'Лиловая', 200]],
  desk: [['black', 'Чёрный мрамор', 0], ['white', 'Белый мрамор', 100], ['oak', 'Дуб', 140], ['onyx', 'Зелёный оникс', 200]],
  wall: [['walnut', 'Орех', 0], ['oak', 'Светлый дуб', 90], ['bunker', 'Бункер', 120], ['velvet', 'Бархат', 180]],
  paint: [['red', 'Эмаль', 0], ['black', 'Чёрный лак', 90], ['ice', 'Лёд', 140], ['gold', 'Золото', 300]]
};
export const REWARD = {breeze: 10, storm: 25, evac: 50};
export const RANKS = [[0, 'Младший метеоролог'], [100, 'Наблюдатель за ветром'], [300, 'Старший синоптик'], [700, 'Командир циклона'], [1500, 'Повелительница циклонов']];
const HOUR = 3600000, PAID = 5; // за час оплачиваются пять тревог

export function openGame(store, gift = 0) {
  const fresh = {points: gift, total: 0, owned: [], paid: [], on: {}};
  let s;
  try { s = {...fresh, ...JSON.parse(localStorage.getItem(store))}; } catch { s = fresh; }
  if (!Array.isArray(s.owned)) s.owned = [];
  if (!Array.isArray(s.paid)) s.paid = [];
  if (!Number.isFinite(s.points)) s.points = 0;
  if (!Number.isFinite(s.total)) s.total = 0;
  const save = () => { try { localStorage.setItem(store, JSON.stringify(s)); } catch {} };
  const good = (slot, id) => GOODS[slot].find(g => g[0] === id);
  const owns = (slot, id) => !!good(slot, id) && (good(slot, id)[2] === 0 || s.owned.includes(slot + ':' + id));
  const rankAt = total => RANKS.filter(r => total >= r[0]).at(-1)[1];
  return {
    get points() { return s.points; },
    get rank() { return rankAt(s.total); },
    get next() { const r = RANKS.find(x => x[0] > s.total); return r ? {left: r[0] - s.total, name: r[1]} : null; },
    owns,
    outfit: () => Object.fromEntries(SLOTS.map(([slot]) => [slot, owns(slot, s.on?.[slot]) ? s.on[slot] : GOODS[slot][0][0]])),
    wear(slot, id) { if (!owns(slot, id)) return false; s.on = {...s.on, [slot]: id}; save(); return true; },
    buy(slot, id) {
      const g = good(slot, id);
      if (!g || owns(slot, id) || s.points < g[2]) return false;
      s.points -= g[2]; s.owned.push(slot + ':' + id); save(); return true;
    },
    // очки за удавшуюся тревогу; rank заполнен, если звание новое
    earn(level) {
      const now = Date.now(), before = rankAt(s.total);
      s.paid = s.paid.filter(t => now - t < HOUR && t <= now);
      if (s.paid.length >= PAID) return {got: 0, rank: null};
      s.paid.push(now); s.points += REWARD[level]; s.total += REWARD[level]; save();
      return {got: REWARD[level], rank: rankAt(s.total) === before ? null : rankAt(s.total)};
    }
  };
}
