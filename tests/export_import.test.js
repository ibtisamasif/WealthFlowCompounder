const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const pages = ['index.html', 'networth.html'].map(f => ({
    name: f,
    html: fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
}));

describe('Export / Import data portability', () => {
    for (const { name, html } of pages) {
        test(`${name} has Export and Import buttons plus a hidden JSON file input`, () => {
            assert.ok(html.includes('onclick="exportData()"'), 'Export button missing');
            assert.ok(html.includes("document.getElementById('importFileInput').click()"), 'Import button missing');
            assert.ok(html.includes('id="importFileInput"'), 'file input missing');
            assert.ok(html.includes('accept=".json,application/json"'), 'file input should accept JSON only');
            assert.ok(html.includes('onchange="importData(event)"'), 'file input should call importData');
        });

        test(`${name} defines exportData() and importData()`, () => {
            assert.ok(html.includes('function exportData()'), 'exportData missing');
            assert.ok(html.includes('async function importData(event)'), 'importData missing');
            assert.ok(html.includes('function persistCurrentStateForExport()'), 'persist helper missing');
        });

        test(`${name} export gathers every wealth_ localStorage key into one friendly JSON payload`, () => {
            assert.ok(html.includes("k.startsWith('wealth_')"), 'export should collect wealth_ keys');
            assert.ok(html.includes("app: 'WealthFlowCompounder'"), 'payload should identify the app');
            assert.ok(html.includes('exportedAt: new Date().toISOString()'), 'payload should carry export date');
            assert.ok(html.includes('JSON.stringify(payload, null, 2)'), 'export JSON should be human-readable');
            assert.ok(html.includes("'wealthflow-export-'"), 'download filename should be wealthflow-export-<date>.json');
        });

        test(`${name} import only restores wealth_ keys, confirms first, then reloads`, () => {
            assert.ok(html.includes("Object.keys(data).filter(k => k.startsWith('wealth_'))"),
                'import must ignore non-WealthFlow keys so unrelated storage is never overwritten');
            assert.ok(html.includes('customConfirm('), 'import should ask for confirmation before replacing data');
            assert.ok(html.includes('Import will REPLACE'), 'confirmation should warn that current data is replaced');
            assert.ok(html.includes('location.reload()'), 'import should reload so saved state is applied');
        });

        test(`${name} export persists the current on-screen state before downloading`, () => {
            const exportIdx = html.indexOf('function exportData()');
            const persistCallIdx = html.indexOf('persistCurrentStateForExport();', exportIdx);
            const gatherIdx = html.indexOf("k.startsWith('wealth_')", exportIdx);
            assert.ok(persistCallIdx > exportIdx && persistCallIdx < gatherIdx,
                'current state must be saved to localStorage before keys are gathered');
        });
    }

    test('export covers both Compounder and Net Worth storage keys', () => {
        const all = pages.map(p => p.html).join('\n');
        // These keys live in localStorage and are picked up by the wealth_ prefix sweep:
        for (const key of ['wealth_calc_user_save', 'wealth_networth_entities',
            'wealth_networth_history_v1', 'wealth_networth_rates', 'wealth_networth_user_save']) {
            assert.ok(all.includes(key), `expected storage key ${key} to exist in the app`);
            assert.ok(key.startsWith('wealth_'), `${key} must match the export prefix`);
        }
    });
});
