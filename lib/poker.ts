export type HandType = 'pair' | 'suited' | 'offsuit';

export interface Combo {
    id: string;
    card1: string;
    card2: string;
    type: HandType;
    label: string;
}

export interface Range {
    id?: string;
    name: string;
    combos: Record<string, number>; // comboId -> frequency (0-100)
}

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];

export const generateGrid = (): Combo[][] => {
    const grid: Combo[][] = [];

    for (let i = 0; i < RANKS.length; i++) {
        const row: Combo[] = [];
        for (let j = 0; j < RANKS.length; j++) {
            const rank1 = RANKS[i];
            const rank2 = RANKS[j];
            let type: HandType;
            let label: string;
            let id: string;

            if (i === j) {
                type = 'pair';
                label = `${rank1}${rank2}`;
                id = label;
            } else if (i < j) {
                type = 'suited';
                label = `${rank1}${rank2}s`;
                id = label;
            } else {
                type = 'offsuit';
                label = `${rank2}${rank1}o`; // Convention: High card first for label
                id = label;
            }

            // For ID, let's stick to standard notation: AA, AKs, AKo
            // When i > j (lower row), it's offsuit. rank1 is lower index (higher rank) ? No.
            // RANKS are A..2. Index 0 is A.
            // i < j: i is higher rank (e.g. A), j is lower (e.g. K). Suited. Label AKs.
            // i > j: i is lower rank (e.g. K), j is higher (e.g. A). Offsuit. Label AKo.

            // Let's correct the logic to be precise.
            // Row i, Col j.
            // If i < j: Row is A (0), Col is K (1). Cell (0,1). Top-right triangle. Suited.
            // Label should be HighLowS. RANKS[i] is High. RANKS[j] is Low.
            // Label: RANKS[i] + RANKS[j] + 's'.

            // If i > j: Row is K (1), Col is A (0). Cell (1,0). Bottom-left triangle. Offsuit.
            // Label should be HighLowO. RANKS[j] is High. RANKS[i] is Low.
            // Label: RANKS[j] + RANKS[i] + 'o'.

            if (i < j) {
                // Suited
                label = `${RANKS[i]}${RANKS[j]}s`;
                id = label;
            } else if (i > j) {
                // Offsuit
                label = `${RANKS[j]}${RANKS[i]}o`;
                id = label;
            } else {
                // Pair
                label = `${RANKS[i]}${RANKS[j]}`;
                id = label;
            }

            row.push({
                id,
                card1: RANKS[i], // Not really card1/2 in the sense of specific suits, just ranks
                card2: RANKS[j],
                type,
                label
            });
        }
        grid.push(row);
    }
    return grid;
};

export const normalizeRange = (combos: Record<string, number>): Record<string, number> => {
    const max = Math.max(...Object.values(combos));
    if (max === 0) return combos;
    const normalized: Record<string, number> = {};
    // If max > 1, assume 0-100 scale. If max <= 1, assume 0-1 scale.
    // We want to work with 0-100 internally or 0-1. Let's stick to what Importer does (0-100).
    // Importer already normalizes to 0-100 if max <= 1.
    // So we just return as is, or maybe ensure it.
    return combos;
};

export const pickRandomHand = (combos: Record<string, number>): string | null => {
    const keys = Object.keys(combos);
    if (keys.length === 0) return null;

    let totalWeight = 0;
    for (const k of keys) {
        totalWeight += combos[k];
    }

    if (totalWeight === 0) return null;

    let random = Math.random() * totalWeight;
    for (const k of keys) {
        random -= combos[k];
        if (random <= 0) {
            return k;
        }
    }
    return keys[keys.length - 1];
};
