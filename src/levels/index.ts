import type { Level } from '../core';
import { BOSS } from './boss';
import { CHANCE } from './chance';
import { ELECTRICITY } from './electricity';
import { FLOW } from './flow';
import { MACHINES } from './machines';
import { MOTION, START } from './motion';
import { PURE } from './pure';
import { SPACE } from './space';
import { WAVES } from './waves';

export interface Branch { id: string; title: string; about: string }
export const BRANCHES: Branch[] = [
  { id: 'start', title: 'Start here', about: 'The three levels every branch grows from.' },
  { id: 'pure', title: 'Pure maths', about: 'Solve the equation, then watch it drawn.' },
  { id: 'motion', title: 'Motion', about: 'Speeding up, braking and aiming.' },
  { id: 'space', title: 'Space', about: 'Gravity, orbits and getting away.' },
  { id: 'waves', title: 'Waves', about: 'Swings, tides and noise.' },
  { id: 'chance', title: 'Chance', about: 'Luck, averages and being sure.' },
  { id: 'flow', title: 'Flow', about: 'Water, pressure and flight.' },
  { id: 'electricity', title: 'Electricity', about: 'Circuits, charge and radio.' },
  { id: 'machines', title: 'Machines', about: 'Cranes, boats and engines that have to work.' },
  { id: 'boss', title: 'Boss levels', about: 'Everything you know, all at once.' },
];

export const LEVELS: Level[] = [...START, ...PURE, ...MOTION, ...SPACE, ...WAVES, ...CHANCE, ...FLOW, ...ELECTRICITY, ...MACHINES, ...BOSS];
export const levelById = (id: string) => LEVELS.find((l) => l.id === id)!;
