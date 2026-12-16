// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { DataFile } from '../interfaces';

export interface ExportedHtmlData {
    rawText: string;
    dataFile: Partial<DataFile>;
}

function decodeHtmlEntities(text: string): string {
    return text
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&');
}

function extractJsonObject(text: string, start: number): string | null {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < text.length; i++) {
        const char = text[i];
        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (char === '\\') {
                escaped = true;
            } else if (char === '"') {
                inString = false;
            }
        } else if (char === '"') {
            inString = true;
        } else if (char === '{') {
            depth++;
        } else if (char === '}') {
            depth--;
            if (depth === 0) {
                return text.slice(start, i + 1);
            }
        }
    }
    return null;
}

/**
 * Parse an HTML file exported from SandDance, recovering the embedded
 * CSV data and the data file metadata (display name, type, snapshots)
 * so the session can be restored. Returns null when the HTML does not
 * contain exported SandDance data.
 */
export function parseExportedHtml(html: string): ExportedHtmlData | null {
    const preMatch = html.match(
        /<pre[^>]*\bid\s*=\s*(?:"csv-data"|'csv-data'|csv-data)[^>]*>([\s\S]*?)<\/pre\s*>/i,
    );
    if (!preMatch) {
        return null;
    }
    const rawText = decodeHtmlEntities(preMatch[1]);
    let dataFile: Partial<DataFile> = {};
    const loadIndex = html.indexOf('SandDanceEmbed.load(');
    if (loadIndex >= 0) {
        // The load call is Object.assign({ rawText: ... }, { ...metadata }),
        // so the metadata JSON object starts after the first ', {'.
        const jsonStart = html.indexOf(', {', loadIndex);
        if (jsonStart >= 0) {
            const jsonText = extractJsonObject(html, jsonStart + 2);
            if (jsonText) {
                try {
                    const parsed = JSON.parse(jsonText);
                    if (parsed && typeof parsed === 'object') {
                        dataFile = parsed as Partial<DataFile>;
                    }
                } catch {
                    // Keep the recovered CSV data even if metadata is unreadable.
                }
            }
        }
    }
    return { rawText, dataFile };
}
