'use strict';

// scripts/audit_logger.js: the canonical shape, and the two levels.

const test = require('node:test');
const assert = require('node:assert/strict');
const { Writable } = require('stream');
const { emit, createLogger, normalize, validate, REQUIRED_FIELDS, LEVELS } = require('../scripts/audit_logger');

function capture() {
    const lines = [];
    const stream = new Writable({
        write(chunk, _encoding, done) {
            lines.push(chunk.toString());
            done();
        }
    });
    return { stream, records: () => lines.map((line) => JSON.parse(line)), lines };
}

const complete = { task: 'demo.ingest', inputs: ['batch:1'], actions: ['read'], risks: [], result: 'ok' };

test('a record is one NDJSON line with the canonical fields', () => {
    const sink = capture();
    emit(complete, { stream: sink.stream });
    assert.equal(sink.lines.length, 1);
    assert.ok(sink.lines[0].endsWith('\n'));
    const [record] = sink.records();
    for (const field of REQUIRED_FIELDS) {
        assert.ok(field in record, field);
    }
    assert.match(record.timestamp, /^\d{4}-\d{2}-\d{2}T/);
});

test('a partial record is filled with safe defaults', () => {
    assert.deepEqual(normalize({ task: 'x' }), { task: 'x', inputs: [], actions: [], risks: [], result: 'unspecified' });
    assert.deepEqual(normalize(null).task, 'unspecified');
});

test('routine records are info by default', () => {
    const sink = capture();
    emit(complete, { stream: sink.stream });
    assert.equal(sink.records()[0].level, 'info');
});

test('a refusal is warn when asked for', () => {
    const sink = capture();
    emit({ ...complete, risks: ['recipient not in system of record'], result: 'rejected' }, { stream: sink.stream, level: 'warn' });
    assert.equal(sink.records()[0].level, 'warn');
});

test('a level on the record is used, and the option wins over it', () => {
    const sink = capture();
    emit({ ...complete, level: 'warn' }, { stream: sink.stream });
    emit({ ...complete, level: 'warn' }, { stream: sink.stream, level: 'info' });
    assert.deepEqual(sink.records().map((r) => r.level), ['warn', 'info']);
});

test('an unknown level is emitted as warn, so a typo never hides a refusal', () => {
    const sink = capture();
    emit(complete, { stream: sink.stream, level: 'warning' });
    emit(complete, { stream: sink.stream, level: 'error' });
    assert.deepEqual(sink.records().map((r) => r.level), ['warn', 'warn']);
});

test('validate reports an unknown level and accepts the known ones', () => {
    for (const level of LEVELS) {
        assert.deepEqual(validate({ ...complete, level }), []);
    }
    assert.deepEqual(validate({ ...complete, level: 'debug' }), ['level must be one of: info, warn']);
    assert.deepEqual(validate(complete), []);
});

test('validate reports a non-object record instead of throwing', () => {
    for (const value of [null, undefined, 42, 'x', true]) {
        assert.deepEqual(validate(value), ['record must be an object'], JSON.stringify(value));
    }
});

test('validate reports missing fields and wrong types', () => {
    assert.deepEqual(validate({ task: 'x', inputs: 'no' }), [
        'missing required field: actions',
        'missing required field: risks',
        'missing required field: result',
        'inputs must be an array'
    ]);
});

test('a bound logger tags its source and writes at both levels', () => {
    const original = process.stderr.write;
    const lines = [];
    process.stderr.write = (chunk) => {
        lines.push(String(chunk));
        return true;
    };
    try {
        const logger = createLogger('demo-tool');
        logger.emit(complete);
        logger.warn({ ...complete, result: 'rejected' });
    } finally {
        process.stderr.write = original;
    }
    const records = lines.map((line) => JSON.parse(line));
    assert.deepEqual(records.map((r) => [r.source, r.level]), [['demo-tool', 'info'], ['demo-tool', 'warn']]);
});
