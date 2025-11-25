'use client';

import React, { useState } from 'react';

interface BoardInputProps {
    onChange: (cards: string[]) => void;
}

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
const SUITS = ['s', 'h', 'd', 'c'];

const BoardInput: React.FC<BoardInputProps> = ({ onChange }) => {
    const [cards, setCards] = useState<string[]>([]);
    const [inputValue, setInputValue] = useState('');

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setInputValue(val);

        // Auto-detect cards from string like "AsKh2d" or "As Kh 2d"
        // Regex for card: [AKQJT98765432][shdc]
        const matches = val.match(/([AKQJT98765432][shdc])/gi);
        if (matches) {
            // Normalize case
            const normalized = matches.map(m => {
                const r = m[0].toUpperCase();
                const s = m[1].toLowerCase();
                return `${r}${s}`;
            });
            // Limit to 5
            const limited = normalized.slice(0, 5);
            // Only update if different?
            // Actually, let's just pass it up.
            // But we want to avoid infinite loops if parent updates prop.
            // Here we manage local state.
            if (limited.length >= 3) {
                onChange(limited);
            } else {
                onChange([]);
            }
        } else {
            onChange([]);
        }
    };

    return (
        <div className="w-full max-w-2xl bg-white p-4 rounded shadow border border-gray-200 mt-4">
            <h3 className="font-bold text-gray-700 mb-2">Board Cards</h3>
            <input
                type="text"
                className="w-full p-2 border border-gray-300 rounded text-lg font-mono text-gray-900 uppercase"
                placeholder="e.g. As Kh 2d (3-5 cards)"
                value={inputValue}
                onChange={handleInputChange}
                maxLength={15}
            />
            <p className="text-xs text-gray-500 mt-1">Enter 3 to 5 cards (e.g. AsKdTh)</p>
        </div>
    );
};

export default BoardInput;
