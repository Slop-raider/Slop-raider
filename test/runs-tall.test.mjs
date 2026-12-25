import test from 'node:test';
import {playthrough} from '../tools/playthrough.mjs';

test('Whole runs on upright screens',t=>playthrough(t,[[390,844],[320,568],[768,1024]],1));
