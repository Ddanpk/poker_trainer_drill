'use client';

import React, { useState, useEffect } from 'react';
import Grid from './Grid';
import { Combo } from '@/lib/poker';
import { evaluateHandCategory, getValidCombos, HandCategory } from '@/lib/hand-strength';
import { getTopRange } from '@/lib/hand-rankings';

import Importer from './Importer';
import BoardInput from './BoardInput';
import StatsCharts from './StatsCharts';


const CATEGORY_COLORS: Record<HandCategory, string> = {
    'Straight Flush': 'bg-purple-600',
    'Quads': 'bg-purple-500',
    'Full House': 'bg-purple-400',
    'Flush': 'bg-red-500',
    'Straight': 'bg-orange-500',
    'Set': 'bg-teal-500',
    'Two Pair': 'bg-cyan-500',
    'Overpair': 'bg-blue-600',
    'Top Pair': 'bg-blue-500',
    'Middle Pair': 'bg-blue-400',
    'Weak Pair': 'bg-blue-300',
    'Ace High': 'bg-gray-400',
    'Air': 'bg-gray-300'
};

const RangeEditor: React.FC = () => {
    const [rangeName, setRangeName] = useState('');
    const [currentFrequency, setCurrentFrequency] = useState(100);
    const [selectedCombos, setSelectedCombos] = useState<Record<string, number>>({});
    const [comboEvs, setComboEvs] = useState<Record<string, number>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [board, setBoard] = useState<string[]>([]);
    const [gridColors, setGridColors] = useState<Record<string, string>>({});
    const [filterCategory, setFilterCategory] = useState<HandCategory | null>(null);

    const [topPercent, setTopPercent] = useState(0);

    const [savedRanges, setSavedRanges] = useState<any[]>([]);

    const fetchRanges = async () => {
        try {
            const res = await fetch('/api/range/list');
            const data = await res.json();
            if (data.data) {
                setSavedRanges(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch ranges', error);
        }
    };

    useEffect(() => {
        fetchRanges();
    }, []);

    // Compute grid colors when board, combos, or filter changes
    useEffect(() => {
        if (board.length < 3) {
            setGridColors({});
            return;
        }

        const newColors: Record<string, string> = {};

        Object.keys(selectedCombos).forEach(comboId => {
            const valid = getValidCombos(comboId, board);
            if (valid.length === 0) return;

            const category = evaluateHandCategory(
                [valid[0][0], valid[0][1]],
                board
            );

            if (filterCategory && category !== filterCategory) {
                newColors[comboId] = 'bg-gray-100 opacity-20'; // Dimmed
            } else {
                newColors[comboId] = CATEGORY_COLORS[category] || 'bg-gray-200';
            }
        });
        setGridColors(newColors);

    }, [board, selectedCombos, filterCategory]);

    const handleImport = (importedCombos: Record<string, number>, importedEvs?: Record<string, number>) => {
        setSelectedCombos(importedCombos);
        if (importedEvs) {
            setComboEvs(importedEvs);
        } else {
            setComboEvs({});
        }
    };

    const handleCellClick = (combo: Combo) => {
        setSelectedCombos((prev) => {
            const newCombos = { ...prev };
            if (newCombos[combo.id] === currentFrequency) {
                delete newCombos[combo.id];
            } else {
                newCombos[combo.id] = currentFrequency;
            }
            return newCombos;
        });
    };

    const handleSetAll = () => {
        const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
        const newCombos: Record<string, number> = {};

        for (let i = 0; i < RANKS.length; i++) {
            for (let j = 0; j < RANKS.length; j++) {
                let label = '';
                if (i < j) label = `${RANKS[i]}${RANKS[j]}s`;
                else if (i > j) label = `${RANKS[j]}${RANKS[i]}o`;
                else label = `${RANKS[i]}${RANKS[j]}`;

                newCombos[label] = currentFrequency;
            }
        }
        setSelectedCombos(newCombos);
    };

    const handleClear = () => {
        setSelectedCombos({});
        setComboEvs({});
    };

    const handleSave = async () => {
        if (!rangeName) {
            alert('Please enter a range name');
            return;
        }
        setIsSaving(true);
        try {
            const response = await fetch('/api/range/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: rangeName,
                    combos: selectedCombos
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to save');
            }

            alert('Range saved successfully!');
            fetchRanges();
        } catch (error: any) {
            console.error(error);
            alert(`Error saving range: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleLoad = (range: any) => {
        setRangeName(range.name);
        setSelectedCombos(range.combos);
        setComboEvs({}); // Reset EVs on load as we don't save them yet
    };

    const handleTopPercentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const percent = Number(e.target.value);
        setTopPercent(percent);
        const newCombos = getTopRange(percent);
        setSelectedCombos(newCombos);
    };

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent triggering load
        if (!confirm('Are you sure you want to delete this range?')) return;

        try {
            const res = await fetch(`/api/range/delete?id=${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Failed to delete');
            fetchRanges();
        } catch (error) {
            console.error(error);
            alert('Error deleting range');
        }
    };

    return (
        <div className="flex flex-col items-center gap-6 p-8 w-full">
            <div className="flex flex-col gap-4 w-full max-w-md bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-200">Range Name</label>
                    <input
                        type="text"
                        value={rangeName}
                        onChange={(e) => setRangeName(e.target.value)}
                        className="border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700"
                        placeholder="e.g. UTG Open"
                    />
                </div>

                {/* Top % Slider */}
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-200">Top Range: {topPercent}%</label>
                    <input
                        type="range"
                        min="0"
                        max="100"
                        step="0.5"
                        value={topPercent}
                        onChange={handleTopPercentChange}
                        className="w-full accent-blue-600"
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-200">Paint Frequency: {currentFrequency}%</label>
                    <input
                        type="range"
                        min="0"
                        max="100"
                        value={currentFrequency}
                        onChange={(e) => setCurrentFrequency(Number(e.target.value))}
                        className="w-full accent-green-600"
                    />
                </div>

                <div className="flex gap-2">
                    <button onClick={handleSetAll} className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 px-4 py-2 rounded flex-1 text-gray-900 dark:text-gray-100 transition-colors">Set All</button>
                    <button onClick={handleClear} className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 px-4 py-2 rounded flex-1 text-gray-900 dark:text-gray-100 transition-colors">Clear</button>
                </div>

                <div className="mt-4">
                    <Importer onImport={handleImport} />
                </div>

                <BoardInput onChange={setBoard} />
            </div>



            <div className="flex flex-row gap-8 items-start">
                <div className="flex flex-col gap-4">
                    <Grid combos={selectedCombos} evs={comboEvs} colors={gridColors} onCellClick={handleCellClick} />
                    {board.length >= 3 && (
                        <div className="text-center p-2 bg-blue-50 rounded">
                            <p className="font-bold text-blue-900">Board: {board.join(' ')}</p>
                            <p className="text-xs text-blue-700">Hand categorization active</p>
                            {filterCategory && (
                                <p className="text-xs font-bold text-indigo-600 mt-1">
                                    Filtered: {filterCategory}
                                    <button onClick={() => setFilterCategory(null)} className="ml-2 underline">Clear</button>
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Charts Side Panel */}
                {board.length >= 3 && (
                    <div className="w-80">
                        <StatsCharts
                            combos={selectedCombos}
                            board={board}
                            onFilter={(cat) => setFilterCategory(cat === filterCategory ? null : cat)}
                        />
                    </div>
                )}
            </div>


            <button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-blue-600 text-white px-8 py-3 rounded font-bold hover:bg-blue-700 disabled:opacity-50"
            >
                {isSaving ? 'Saving...' : 'Save Range'}
            </button>

            {/* Saved Ranges List */}
            <div className="w-full max-w-2xl mt-8">
                <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-gray-200">Saved Ranges</h2>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                    {savedRanges.length === 0 ? (
                        <div className="p-4 text-gray-500 text-center">No saved ranges yet.</div>
                    ) : (
                        savedRanges.map((range) => (
                            <div
                                key={range.id}
                                className="p-4 flex justify-between items-center hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                                onClick={() => handleLoad(range)}
                            >
                                <div>
                                    <h3 className="font-bold text-gray-900 dark:text-gray-100">{range.name}</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{new Date(range.created_at).toLocaleString()}</p>
                                </div>
                                <div className="flex gap-4">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleLoad(range); }}
                                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium text-sm"
                                    >
                                        Load
                                    </button>
                                    <button
                                        onClick={(e) => handleDelete(range.id, e)}
                                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-medium text-sm"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div >
    );
};

export default RangeEditor;
