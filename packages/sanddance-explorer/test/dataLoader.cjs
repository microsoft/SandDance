/*!
* Copyright (c) Microsoft Corporation.
* Licensed under the MIT License.
*/

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'dataLoader.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2018 },
});

async function load(text, type = 'csv', fromUrl = false) {
    const vega = await import('vega');
    const SandDance = {
        VegaMorphCharts: { base: { vega: { ...vega, loader: () => ({ load: async () => text }) } } },
        util: { getColumnsFromData: () => [] },
    };
    const context = { exports: {}, require: () => ({ SandDance }) };
    vm.runInNewContext(outputText, context);
    const input = fromUrl ? { dataUrl: 'data.csv' } : { rawText: text };
    const { data } = await context.exports.loadDataFile({ type, ...input });
    return Array.from(data);
}

describe('CSV preambles', function () {
    it('skips leading comments before a CSV header', async function () {
        assert.deepEqual(await load('#first\n#second\nname,count\nA,2'), [{ name: 'A', count: '2' }]);
    });

    it('handles a BOM and CRLF in downloaded CSV without filtering data rows', async function () {
        const csv = '\uFEFF#source\r\nname,note\r\n#first,"line one\r\n#second"';
        assert.deepEqual(await load(csv, 'csv', true), [{ name: '#first', note: 'line one\r\n#second' }]);
    });

    it('keeps hash-prefixed and quoted headers', async function () {
        for (const header of ['#id,name', '"#id",name']) {
            assert.deepEqual(await load(header + '\n1,A'), [{ '#id': '1', 'name': 'A' }]);
        }
    });

    it('recognizes a quoted first column and preserves a hash-prefixed header after a comment', async function () {
        assert.deepEqual(await load('#source\n"my,name",count\nA,2'), [{ 'my,name': 'A', 'count': '2' }]);
        assert.deepEqual(await load('#source\n#id,name\n1,A'), [{ '#id': '1', 'name': 'A' }]);
    });

    it('does not discard single-column headers or rows containing quoted commas', async function () {
        assert.deepEqual(await load('#id\nA\nB'), [{ '#id': 'A' }, { '#id': 'B' }]);
        assert.deepEqual(await load('#id\n"A,B"'), [{ '#id': 'A,B' }]);
        assert.deepEqual(await load('#id\n#value'), [{ '#id': '#value' }]);
        assert.deepEqual(await load('#only'), []);
        assert.deepEqual(await load('\n'), []);
    });

    it('does not strip TSV or JSON values', async function () {
        assert.deepEqual(await load('#id\tname\n1\tA', 'tsv'), [{ '#id': '1', 'name': 'A' }]);
        assert.deepEqual(await load('[{"name":"#abc"}]', 'json'), [{ name: '#abc' }]);
    });
});
