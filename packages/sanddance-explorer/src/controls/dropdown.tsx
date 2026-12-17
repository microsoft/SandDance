/*!
* Copyright (c) Microsoft Corporation.
* Licensed under the MIT License.
*/

import { strings } from '../language';
import { base } from '../base';
import { FluentUITypes } from '@msrvida/fluentui-react-cdn-typings';

export const dropdownWidth = 200;

export interface IDropdownProps extends FluentUITypes.IDropdownProps {
    collapseLabel?: boolean;
    searchable?: boolean;
}

export function Dropdown(props: IDropdownProps) {
    const [search, setSearch] = base.react.useState('');
    const newProps = { ...props };
    delete newProps.searchable;
    if (props.searchable) {
        const query = search.toLocaleLowerCase();
        const matchingHeaders = new Set<string | number>();
        let header: string | number;
        for (const option of props.options) {
            if (option.itemType === base.fluentUI.DropdownMenuItemType.Header) {
                header = option.key;
            } else if (!option.hidden && option.text.toLocaleLowerCase().includes(query)) {
                matchingHeaders.add(header);
            }
        }
        // Preserve indices while letting Fluent UI count only visible choices for ARIA.
        newProps.options = props.options.map(option => {
            const matches = option.itemType === base.fluentUI.DropdownMenuItemType.Header
                ? matchingHeaders.has(option.key)
                : option.text.toLocaleLowerCase().includes(query);
            return query && !matches ? { ...option, hidden: true } : option;
        });
        newProps.onRenderItem = (option, render) => {
            if (option.hidden) return null;
            return props.onRenderItem ? props.onRenderItem(option, render) : render(option);
        };
        newProps.onRenderList = (listProps, render) => (
            <div>
                <base.fluentUI.TextField
                    ariaLabel={strings.labelSearchColumns}
                    placeholder={strings.labelSearchColumns}
                    styles={{ root: { position: 'sticky', top: 0, zIndex: 1 } }}
                    value={search}
                    onChange={(event, value) => setSearch(value || '')}
                    onKeyDown={event => {
                        if (['Escape', 'Tab', 'ArrowUp', 'ArrowDown'].indexOf(event.key) < 0) event.stopPropagation();
                    }}
                    onKeyUp={event => {
                        if (['Escape', 'Tab', 'ArrowUp', 'ArrowDown'].indexOf(event.key) < 0) event.stopPropagation();
                    }}
                />
                {render(listProps)}
            </div>
        );
        newProps.onDismiss = () => {
            setSearch('');
            if (props.onDismiss) props.onDismiss();
        };
    }
    let selectedKey: string | number = null;
    if (newProps.options && newProps.options.length > 1) {
        const selectedOptions = newProps.options.filter(option => option.selected);
        if (selectedOptions && selectedOptions.length > 0) {
            selectedKey = selectedOptions[0].key;
        }
    }
    if (newProps.collapseLabel) {
        newProps.onRenderTitle = ((a, b) => {
            return (
                <span>
                    {newProps.label}: {(a[0] as FluentUITypes.IDropdownOption).text}
                </span>
            );
        });
    }
    return (
        <base.fluentUI.Dropdown
            dropdownWidth={dropdownWidth}
            {...newProps}
            label={newProps.collapseLabel ? null : newProps.label}
            selectedKey={selectedKey}
        />
    );
}
