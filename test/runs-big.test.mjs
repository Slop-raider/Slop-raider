import test from 'node:test';
import {playthrough} from '../tools/playthrough.mjs';

test('A whole round on a tablet',t=>playthrough(t,[768,1024],4));
test('A whole round on a desktop',t=>playthrough(t,[1280,720],5));
test('A whole round on a very wide screen',t=>playthrough(t,[2200,700],6));
