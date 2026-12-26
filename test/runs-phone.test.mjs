import test from 'node:test';
import {playthrough} from '../tools/playthrough.mjs';

test('A whole round on a phone',t=>playthrough(t,[390,844],1));
test('A whole round on a small phone',t=>playthrough(t,[320,568],2));
test('A whole round on a phone on its side',t=>playthrough(t,[844,390],3));
