import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, norm } from '../public/js/lib/match.js';
import { normalise, sane, TIERS } from '../public/js/lib/bank.js';
import { mark, stats, ordered } from '../public/js/lib/session.js';
import { seeded } from '../public/js/lib/dom.js';

test('typed answers: articles, case, accents and punctuation are forgiven', () => {
  assert.equal(judge('nile', 'The Nile'), 'exact');
  assert.equal(judge('  SÃO paulo! ', 'Sao Paulo'), 'exact');
  assert.equal(judge('rock & roll', 'Rock and Roll'), 'exact');
});

test('typed answers: one-typo tolerance, but never on numbers or numerals', () => {
  assert.equal(judge('Mississipi', 'Mississippi'), 'close');
  assert.equal(judge('Henry VII', 'Henry VIII'), 'wrong');
  assert.equal(judge('1968', '1969'), 'wrong');
  assert.equal(judge('cat', 'cap'), 'wrong');
  assert.equal(judge('', 'anything'), 'wrong');
  assert.equal(norm('The  Great   Wall'), 'great wall');
});

test('normalise maps a QuizBase row and rejects rows it cannot place', () => {
  const row = normalise({ id: 'q1', text: ' Q? ', correctAnswer: 'A', difficulty: 'expert', category: { slug: 'science' }, incorrectAnswers: ['B', '', 'C'], type: 'multiple' });
  assert.equal(row.bucket, 'science|hard');
  assert.deepEqual(row.wrong, ['B', 'C']);
  assert.equal(normalise({ id: 'q2', text: 'x', correctAnswer: 'y', difficulty: 'weird', category: { slug: 's' } }), null);
  assert.equal(normalise(null), null);
});

test('sane() accepts a Learno export row and drops junk', () => {
  assert.ok(sane({ id: '1', text: 'Q', answer: 'A', cat: 'c', tier: 'easy', wrong: ['x'] }));
  assert.equal(sane({ id: '1', text: 'Q', answer: 'A', cat: 'c', tier: 'nope' }), null);
  assert.ok(TIERS.easy && TIERS.medium && TIERS.hard);
});

test('host marks: toggle off, overwrite, and round-robin rotation', () => {
  const s = { players: ['Ada', 'Bayo'], current: 'Ada', results: {}, rotate: false };
  assert.equal(mark(s, 'q1', true), 'set');
  assert.equal(mark(s, 'q1', true), 'cleared');
  assert.equal(Object.keys(s.results).length, 0);
  s.rotate = true;
  mark(s, 'q1', true);
  assert.equal(s.current, 'Bayo');
  mark(s, 'q2', false);
  assert.equal(s.current, 'Ada');
  assert.deepEqual(stats(s), [{ p: 'Ada', right: 1, n: 1, pct: 100 }, { p: 'Bayo', right: 0, n: 1, pct: 0 }]);
  assert.equal(mark({ players: [], current: null, results: {} }, 'q', true), 'noplayer');
});

test('ordered() keeps saved order, drops stale ids, appends new ones', () => {
  assert.deepEqual(ordered({ order: ['b', 'gone', 'a'] }, [{ id: 'a' }, { id: 'b' }, { id: 'c' }]), ['b', 'a', 'c']);
});

test('seeded() is stable for the same seed', () => {
  assert.deepEqual(seeded(['a', 'b', 'c', 'd'], 'x'), seeded(['a', 'b', 'c', 'd'], 'x'));
});
