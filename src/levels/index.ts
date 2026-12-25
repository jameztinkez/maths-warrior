import type { Level } from '../core';
import { MOTION, START } from './motion';
import { SPACE } from './space';
import { WAVES } from './waves';

export interface Branch { id: string; title: string; about: string }
export const BRANCHES: Branch[] = [
  { id: 'start', title: 'Start here', about: 'The three levels every branch grows from.' },
  { id: 'motion', title: 'Motion', about: 'Speeding up, braking and aiming.' },
  { id: 'space', title: 'Space', about: 'Gravity, orbits and getting away.' },
  { id: 'waves', title: 'Waves', about: 'Swings, tides and noise.' },
];

export const LEVELS: Level[] = [...START, ...MOTION, ...SPACE, ...WAVES];
export const levelById = (id: string) => LEVELS.find((l) => l.id === id)!;
