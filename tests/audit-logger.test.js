'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { emit, createLogger, normalize, validate, REQUIRED_FIELDS } = require('../scripts/audit_logger.js');

function sink() {
  const lines = [];
  return { lines, write: (chunk) => lines.push(chunk) };
}

test('emit writes one NDJSON line with the canonical fields plus a timestamp', () => {
  const out = sink();
  emit({ task: 't', inputs: ['a=1'], actions: ['x'], risks: [], result: 'ok' }, { stream: out });
  assert.equal(out.lines.length, 1);
  assert.ok(out.lines[0].endsWith('\n'));
  assert.equal(out.lines[0].trimEnd().includes('\n'), false, 'one record is one line');
  const record = JSON.parse(out.lines[0]);
  assert.deepEqual(
    { task: record.task, inputs: record.inputs, actions: record.actions, risks: record.risks, result: record.result },
    { task: 't', inputs: ['a=1'], actions: ['x'], risks: [], result: 'ok' },
  );
  assert.ok(!Number.isNaN(Date.parse(record.timestamp)));
  assert.equal('source' in record, false);
});

test('emit defaults to process.stderr and never writes to stdout', (t) => {
  const err = t.mock.method(process.stderr, 'write', () => true);
  const out = t.mock.method(process.stdout, 'write', () => true);
  emit({ task: 't', inputs: [], actions: [], risks: [], result: 'ok' });
  assert.equal(err.mock.callCount(), 1);
  assert.equal(out.mock.callCount(), 0);
});

test('a partial or malformed record still emits a schema-valid record', () => {
  const out = sink();
  emit({ task: '', inputs: 'not-an-array', result: undefined }, { stream: out });
  const record = JSON.parse(out.lines[0]);
  assert.deepEqual(validate(record), []);
  assert.equal(record.task, 'unspecified');
  assert.equal(record.result, 'unspecified');
  assert.deepEqual(record.inputs, []);
  assert.deepEqual(normalize(null), { task: 'unspecified', inputs: [], actions: [], risks: [], result: 'unspecified' });
});

test('fields outside the schema are dropped, so callers cannot leak extra payload', () => {
  const out = sink();
  emit({ task: 't', inputs: [], actions: [], risks: [], result: 'ok', token: 'should-not-appear' }, { stream: out });
  assert.equal(out.lines[0].includes('should-not-appear'), false);
});

test('createLogger tags every record with its source', (t) => {
  const err = t.mock.method(process.stderr, 'write', () => true);
  createLogger('executive-assistant').emit({ task: 't', inputs: [], actions: [], risks: [], result: 'ok' });
  assert.equal(JSON.parse(err.mock.calls[0].arguments[0]).source, 'executive-assistant');
});

test('validate names each missing or mistyped field', () => {
  assert.deepEqual(validate(null), ['record must be an object']);
  assert.deepEqual(
    validate({}),
    REQUIRED_FIELDS.map((f) => `missing required field: ${f}`),
  );
  assert.deepEqual(validate({ task: 1, inputs: {}, actions: [], risks: 'x', result: 2 }), [
    'task must be a string',
    'result must be a string',
    'inputs must be an array',
    'risks must be an array',
  ]);
});
