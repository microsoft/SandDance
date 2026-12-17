/*!
* Copyright (c) Microsoft Corporation.
* Licensed under the MIT License.
*/

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function renderDropdown(query, props) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'controls', 'dropdown.tsx'), 'utf8');
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, jsxFactory: 'base.react.createElement' },
    });
    const updates = [];
    const base = {
        react: {
            useState: () => [query, value => updates.push(value)],
            createElement: (type, properties) => ({ type, props: properties }),
        },
        fluentUI: { Dropdown: 'Dropdown', DropdownMenuItemType: { Header: 2 } },
    };
    const context = {
        exports: {},
        require: name => {
            if (name === '../base') return { base };
            if (name === '../language') return { strings: { labelSearchColumns: 'Search columns' } };
            throw new Error(`Unexpected import: ${name}`);
        },
    };
    vm.runInNewContext(outputText, context);
    return { props: context.exports.Dropdown(props).props, updates };
}

const options = [
    { key: 'numbers', text: 'Numbers', itemType: 2 },
    { key: 'income', text: 'Income', selected: true },
    { key: 'labels', text: 'Labels', itemType: 2 },
    { key: 'country', text: 'Country' },
    { key: 'customer', text: 'Customer', disabled: true },
    { key: 'hidden', text: 'Country internal', hidden: true },
];

describe('Searchable dropdown option metadata', function () {
    it('marks filtered options hidden while preserving indices and selection', function () {
        const result = renderDropdown('COUNTRY', { searchable: true, options }).props;
        assert.deepEqual(Array.from(result.options, option => option.key), options.map(option => option.key));
        assert.deepEqual(Array.from(result.options, option => !!option.hidden), [true, true, false, false, true, true]);
        assert.equal(result.selectedKey, 'income');
        assert.equal(options[1].hidden, undefined);
        assert.equal(result.options[3], options[3]);
        assert.equal(result.options[4].disabled, true);
    });

    it('hides headings whose only matching option was already hidden', function () {
        const result = renderDropdown('internal', { searchable: true, options }).props;
        assert.ok(result.options.every(option => option.hidden));
    });

    it('keeps disabled matches visible and clears the query on dismissal', function () {
        let dismissed = false;
        const result = renderDropdown('customer', { searchable: true, options, onDismiss: () => { dismissed = true; } });
        assert.equal(result.props.options[4].hidden, undefined);
        assert.equal(result.props.options[4].disabled, true);
        result.props.onDismiss();
        assert.deepEqual(result.updates, ['']);
        assert.equal(dismissed, true);
        const cleared = renderDropdown('', { searchable: true, options }).props;
        assert.deepEqual(Array.from(cleared.options, option => !!option.hidden), options.map(option => !!option.hidden));
    });

    it('leaves ordinary dropdown options and custom rendering unchanged', function () {
        const renderer = () => null;
        const result = renderDropdown('country', { options, onRenderItem: renderer }).props;
        assert.equal(result.options, options);
        assert.equal(result.onRenderItem, renderer);
    });
});
