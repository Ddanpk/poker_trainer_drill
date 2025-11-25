'use client';
'use client';

import React, { useMemo } from 'react';
import { generateGrid, Combo } from '@/lib/poker';
import GridCell from './GridCell';

interface GridProps {
    combos: Record<string, number>; // map of comboId -> frequency
    evs?: Record<string, number>; // map of comboId -> ev
    colors?: Record<string, string>; // map of comboId -> color class
    onCellClick: (combo: Combo) => void;
}

const Grid: React.FC<GridProps> = ({ combos, evs, colors, onCellClick }) => {
    const grid = useMemo(() => generateGrid(), []);

    return (
        <div className="inline-block border border-gray-300 shadow-lg bg-white p-1">
            {grid.map((row, rowIndex) => (
                <div key={rowIndex} className="flex">
                    {row.map((combo) => (
                        <GridCell
                            key={combo.id}
                            combo={combo}
                            frequency={combos[combo.id] || 0}
                            ev={evs ? evs[combo.id] : undefined}
                            color={colors ? colors[combo.id] : undefined}
                            onClick={onCellClick}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};

export default Grid;
