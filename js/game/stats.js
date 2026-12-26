import { HEROES } from '../data/heroes.js';
import { save } from '../core/save.js';

/** Final numbers of a hero with everything worn. `fair` drops all bonuses: used in the snow battle. */
export function statsOf(id, wear = save, fair = false) {
  const h = HEROES[id], gym = wear.gym || { power: 0, speed: 0 };
  if (fair) return { s: 21, p: 1, hearts: 3, hat: '', pet: '', shoe: '', board: '', jump: 1, dash: 1, quiet: 1, magnet: 0, double: 1,
    mmr: 1 };
  const hat = wear.ny && h.png ? 'santa' : wear.hat, { pet, shoe } = wear;
  return {
    hat, pet, shoe, board: wear.board,
    s: h.s + (hat === 'santa' ? 5 : 0) + ({ kicks: 3, golden: 4 }[shoe] || 0) + (pet === 'fox' ? 3 : 0) + gym.speed * 0.4,
    p: h.p + (hat === 'cap' ? 1 : 0) + (pet === 'dino' ? 1 : 0) + gym.power * 0.15,
    hearts: h.h + (hat === 'ushanka' ? 1 : 0) + (pet === 'deer' ? 1 : 0),
    jump: shoe === 'springs' ? 1.25 : 1, dash: (shoe === 'golden' ? 0.5 : 1) * (pet === 'deer' ? 0.75 : 1),
      quiet: shoe === 'valenki' ? 0.5 : 1,
    magnet: shoe === 'magnets' ? 150 : 0, double: hat === 'crown' ? 2 : 1, mmr: pet === 'dino' ? 1.25 : 1,
  };
}
export const HEART = 40;
export const runSpeed = s => 100 + s * 4.5;
export const powerOf = p => 1 + (p - 1) * 0.25;
