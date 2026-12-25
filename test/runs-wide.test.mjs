import test from 'node:test';
import {playthrough} from '../tools/playthrough.mjs';

test('Whole runs on wide screens',t=>playthrough(t,[[844,390],[1280,720],[2200,700]],4));
