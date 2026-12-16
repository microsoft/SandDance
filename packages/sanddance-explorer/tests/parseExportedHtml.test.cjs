// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

// Load the TypeScript helper by stripping its type annotations, so this
// test can run with plain `node --test` and no build step.
const source = fs
    .readFileSync(path.join(__dirname, '..', 'src', 'controls', 'parseExportedHtml.ts'), 'utf8')
    .replace(/^import .*$/m, '')
    .replace(/export interface [\s\S]*?\n}\n/, '')
    .replace('export function parseExportedHtml', 'function parseExportedHtml')
    .replace('(text: string): string', '(text)')
    .replace('(text: string, start: number): string | null', '(text, start)')
    .replace('(html: string): ExportedHtmlData | null', '(html)')
    .replace('let dataFile: Partial<DataFile> = {}', 'let dataFile = {}')
    .replace(' as Partial<DataFile>', '');
const parseExportedHtml = new Function(source + '; return parseExportedHtml;')();

function exportedHtml(csv, dataFile) {
    return [
        "<pre id='csv-data' style='display:none'>" + csv + '</pre>',
        '<script>SandDanceEmbed.load(Object.assign(' +
            "{rawText: document.getElementById('csv-data').innerText}, " +
            JSON.stringify(dataFile).replace(/</g, '\\u003c') +
            '));</script>',
    ].join('\n');
}

test('restores CSV data and metadata with snapshots', () => {
    const parsed = parseExportedHtml(
        exportedHtml('a,b\n1,2', {
            type: 'csv',
            displayName: 'data.csv',
            snapshots: [{ insight: { chart: 'scatterplot' } }],
        }),
    );
    assert.equal(parsed.rawText, 'a,b\n1,2');
    assert.equal(parsed.dataFile.displayName, 'data.csv');
    assert.equal(parsed.dataFile.type, 'csv');
    assert.equal(parsed.dataFile.snapshots.length, 1);
});

test('decodes HTML entities in the embedded CSV', () => {
    const parsed = parseExportedHtml(
        exportedHtml('a,b\n"x &amp; y","&lt;/pre&gt;"', { type: 'csv', displayName: 'data.csv' }),
    );
    assert.equal(parsed.rawText, 'a,b\n"x & y","</pre>"');
});

test('reads metadata containing escaped < and nested braces in strings', () => {
    const parsed = parseExportedHtml(
        exportedHtml('a\n1', {
            type: 'csv',
            displayName: 'a<b {c}.csv',
            snapshots: [{ insight: { title: 'x } y' } }],
        }),
    );
    assert.equal(parsed.dataFile.displayName, 'a<b {c}.csv');
    assert.equal(parsed.dataFile.snapshots[0].insight.title, 'x } y');
});

test('returns null for HTML without exported SandDance data', () => {
    assert.equal(parseExportedHtml('<html><body>hello</body></html>'), null);
    const parsed = parseExportedHtml("<pre id='csv-data'>a\n1</pre>");
    assert.equal(parsed.rawText, 'a\n1');
    assert.deepEqual(parsed.dataFile, {});
});
