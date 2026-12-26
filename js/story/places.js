import home from './home.js';
import town from './town.js';
import { house, cellar } from './house.js';
import { tower, roof } from './tower.js';
import { gym } from './gym.js';
import { forest, cave, archive, mine_, lair, server } from './wild.js';

/** All places of the story by id: meta(state), build(level, state, scene) and optional start / update. */
export const PLACES = { home, town, forest, cave, archive, mine: mine_, lair, server, house, cellar, tower, roof, gym };
