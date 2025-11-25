'use client';

import React, { useMemo } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
    PieChart, Pie, Legend
} from 'recharts';
import { evaluateHandCategory, getValidCombos, HandCategory } from '@/lib/hand-strength';

interface StatsChartsProps {
    combos: Record<string, number>;
    board: string[];
    onFilter: (category: HandCategory | null) => void;
    compact?: boolean;
}

const CATEGORY_COLORS: Record<HandCategory, string> = {
    'Straight Flush': '#9333ea', // purple-600
    'Quads': '#a855f7', // purple-500
    'Full House': '#c084fc', // purple-400
    'Flush': '#ef4444', // red-500
    'Straight': '#f97316', // orange-500
    'Set': '#14b8a6', // teal-500
    'Two Pair': '#06b6d4', // cyan-500
    'Overpair': '#2563eb', // blue-600
    'Top Pair': '#3b82f6', // blue-500
    'Middle Pair': '#60a5fa', // blue-400
    'Weak Pair': '#93c5fd', // blue-300
    'Ace High': '#9ca3af', // gray-400
    'Air': '#d1d5db' // gray-300
};

const StatsCharts: React.FC<StatsChartsProps> = ({ combos, board, onFilter, compact = false }) => {
    const data = useMemo(() => {
        if (board.length < 3) return [];

        const counts: Record<string, number> = {};
        const totalCombos = 0;

        Object.keys(combos).forEach(comboId => {
            const valid = getValidCombos(comboId, board);
            if (valid.length === 0) return;

            // Weight by frequency?
            // Usually stats are based on "Combos" count (weighted).
            // e.g. AKs (4 combos) @ 50% = 2 combos.
            // But here we have generic "AKs".
            // If "AKs" is 50%, and valid are 4, then 2 combos.
            // Let's assume frequency is 0-100.
            const freq = combos[comboId] / 100;

            // For each valid specific combo, evaluate it.
            // But we simplified to "Dominant Category" for the cell in RangeEditor.
            // Should we do the same here?
            // If we want the charts to match the grid colors, yes.
            // So evaluate the first valid one.

            const category = evaluateHandCategory([valid[0][0], valid[0][1]], board);

            // Number of combos represented by this cell:
            // Generic "AKs" = 4 specific. "AKo" = 12. "AA" = 6.
            // But some are blocked by board.
            // valid.length is the number of unblocked specific combos.
            const numSpecific = valid.length;
            const weightedCombos = numSpecific * freq;

            counts[category] = (counts[category] || 0) + weightedCombos;
        });

        // Convert to array for Recharts
        // Order by strength?
        const ORDER: HandCategory[] = [
            'Straight Flush', 'Quads', 'Full House', 'Flush', 'Straight', 'Set',
            'Two Pair', 'Overpair', 'Top Pair', 'Middle Pair', 'Weak Pair', 'Ace High', 'Air'
        ];

        return ORDER.map(cat => ({
            name: cat,
            value: counts[cat] || 0,
            fill: CATEGORY_COLORS[cat]
        })).filter(d => d.value > 0);

    }, [combos, board]);

    if (board.length < 3) return null;

    return (
        <div className={`w-full flex flex-col gap-4 ${compact ? 'mt-2' : 'mt-8'}`}>
            <div className={`${compact ? 'h-48' : 'h-64'} w-full bg-white p-4 rounded shadow border border-gray-200`}>
                <h3 className="font-bold text-gray-700 mb-2 text-sm">Range Distribution</h3>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} layout="vertical" margin={{ left: 20, bottom: 5 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 10 }} interval={0} />
                        <Tooltip formatter={(val: number) => val.toFixed(1)} />
                        <Bar dataKey="value" onClick={(data) => onFilter(data.name as HandCategory)} cursor="pointer">
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {!compact && (
                <div className="h-64 w-full bg-white p-4 rounded shadow border border-gray-200">
                    <h3 className="font-bold text-gray-700 mb-4">Composition</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={80}
                                onClick={(data) => onFilter(data.name as HandCategory)}
                                cursor="pointer"
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(val: number) => val.toFixed(1)} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
};

export default StatsCharts;
