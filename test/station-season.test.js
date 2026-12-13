import test from 'node:test';
import assert from 'node:assert/strict';
import {blockOccurrence} from '../lib/station.js';
test('Christmas block only airs on Christmas',()=>{const b={start:'06:00',end:'12:00',season:{from:'12-25',to:'12-25'}};assert.ok(blockOccurrence(b,Date.parse('2026-12-25T14:00:00Z')));assert.equal(blockOccurrence(b,Date.parse('2026-12-26T14:00:00Z')),null);});
