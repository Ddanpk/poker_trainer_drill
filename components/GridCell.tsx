import React from 'react';
import { Combo } from '@/lib/poker';

interface GridCellProps {
    combo: Combo;
    frequency: number; // 0 to 100
    color?: string; // Optional override
    ev?: number; // Expected Value
    onClick: (combo: Combo) => void;
}

const GridCell: React.FC<GridCellProps> = ({ combo, frequency, color, ev, onClick }) => {
    let baseColorClass = '';
    if (color) {
        baseColorClass = color;
    } else {
        if (combo.type === 'pair') baseColorClass = 'bg-yellow-400';
        else if (combo.type === 'suited') baseColorClass = 'bg-green-400';
        else baseColorClass = 'bg-blue-400';
    }

    return (
        <div
            onClick={() => onClick(combo)}
            className={`
        w-8 h-8 flex flex-col items-center justify-center cursor-pointer border border-gray-200 select-none text-gray-900 relative
        ${frequency > 0 ? baseColorClass : ''}
        hover:ring-2 hover:ring-indigo-500
      `}
            style={frequency > 0 ? { opacity: Math.max(0.4, frequency / 100) } : { backgroundColor: '#f3f4f6' }}
            title={`${combo.label} (${frequency.toFixed(0)}%)${ev !== undefined ? ` EV: ${ev.toFixed(2)}` : ''}`}
        >
            <span className="text-[10px] font-bold leading-none">{combo.label}</span>
            {ev !== undefined && (
                <span className="text-[8px] leading-none text-gray-800 font-normal mt-[1px]">
                    {ev.toFixed(1)}
                </span>
            )}
        </div>
    );
};

export default GridCell;
