// Copyright (c) Microsoft Corporation. All rights reserved.
// Licensed under the MIT license.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inferTypes, parse, View } from 'vega';
import { build, getColumnsFromData, getSpecColumns, SignalNames } from '../dist/es6/index.js';

test('scatter points stay visible across a wide quantitative size range', async () => {
    const data = [
        { x: 1, y: 1, value: 0 },
        { x: 2, y: 2, value: 0.0001 },
        { x: 3, y: 3, value: 10000 },
    ];
    const insight = {
        columns: { x: 'x', y: 'y', size: 'value' },
        size: { width: 640, height: 480 },
        chart: 'scatterplot',
        view: '2d',
    };
    const specColumns = getSpecColumns(insight, getColumnsFromData(inferTypes, data));
    const specViewOptions = {
        colors: { defaultCube: 'steelblue', axisLine: '#000', axisText: '#000' },
        language: { scatterPointScale: 'Point scale', zGrounded: 'Grounded' },
        maxLegends: 20,
        tickSize: 10,
    };
    const { vegaSpec, errors } = build({ specColumns, insight, specViewOptions }, data);
    assert.equal(errors, undefined);
    const view = new View(parse(vegaSpec), { renderer: 'none' });
    const widths = new Map();
    function readPoints(item) {
        if (item.mark?.marktype === 'rect' && typeof item.datum?.value === 'number' && item.datum.x) {
            widths.set(item.datum.value, item.width);
        }
        for (const child of item.items ?? []) readPoints(child);
    }
    try {
        for (const multiplier of [1, 10]) {
            await view.signal(SignalNames.PointScale, multiplier).runAsync();
            widths.clear();
            readPoints(view.scenegraph().root);
            assert.equal(widths.size, 3);
            assert.equal(widths.get(0), 1);
            assert.equal(widths.get(0.0001), 1);
            assert.ok(widths.get(10000) > 1 && widths.get(10000) <= 480 * multiplier / 20);
        }
    } finally {
        view.finalize();
    }
});
