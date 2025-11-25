'use client';

import React, { useState } from 'react';

interface ImporterProps {
    onImport: (combos: Record<string, number>, evs?: Record<string, number>) => void;
}

const Importer: React.FC<ImporterProps> = ({ onImport }) => {
    const [text, setText] = useState('');
    const [error, setError] = useState('');

    const parseSolverOutput = (input: string) => {
        const lines = input.split(/[\r\n,]+/); // Split by newlines or commas
        const newCombos: Record<string, number> = {};
        const newEvs: Record<string, number> = {};
        let validCount = 0;

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;

            // Match Combo:Weight[:EV]
            // Supports:
            // AA:100
            // AA:100:5.5
            const match = trimmed.match(/^([AKQJT98765432]{2}[so]?)\s*[:=,\s]\s*([\d.]+)(?:\s*[:=,\s]\s*([-\d.]+))?$/i);

            if (match) {
                let label = match[1];
                let weight = parseFloat(match[2]);
                let ev = match[3] ? parseFloat(match[3]) : undefined;

                // Normalize label (e.g. aks -> AKs)
                if (label.length === 2) {
                    if (label[0] === label[1]) {
                        // AA -> AA
                    } else {
                        // AK -> assume AKo? Or just skip suffix normalization if ambiguous?
                        // For now, just capitalize.
                    }
                }

                const r1 = label[0].toUpperCase();
                const r2 = label[1].toUpperCase();
                const suffix = label.length > 2 ? label[2].toLowerCase() : '';
                const normalizedLabel = `${r1}${r2}${suffix}`;

                newCombos[normalizedLabel] = weight;
                if (ev !== undefined) {
                    newEvs[normalizedLabel] = ev;
                }
                validCount++;
            }
        }

        if (validCount === 0) {
            setError('No valid combos found. Format: "AA:100" or "AA:100:2.5"');
            return;
        }

        // Normalize weights if needed
        const maxWeight = Math.max(...Object.values(newCombos));
        if (maxWeight <= 1 && maxWeight > 0) {
            for (const k in newCombos) {
                newCombos[k] = newCombos[k] * 100;
            }
        }

        onImport(newCombos, newEvs);
        setError('');
        setText('');
    };

    return (
        <div className="w-full max-w-2xl bg-white p-4 rounded shadow border border-gray-200">
            <h3 className="font-bold text-gray-700 mb-2">Import Solver Range</h3>
            <textarea
                className="w-full h-32 p-2 border border-gray-300 rounded text-xs font-mono text-gray-900"
                placeholder="Paste solver output here... (e.g. AA:100, KK:50, AKs:25)"
                value={text}
                onChange={(e) => setText(e.target.value)}
            />
            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
            <button
                onClick={() => parseSolverOutput(text)}
                className="mt-2 bg-indigo-600 text-white px-4 py-2 rounded text-sm font-bold hover:bg-indigo-700"
            >
                Import Range
            </button>
        </div>
    );
};

export default Importer;
