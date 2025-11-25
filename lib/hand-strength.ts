// Basic poker hand evaluator
// Ranks: 2=0 ... A=12
const RANKS = '23456789TJQKA';
const SUITS = 'shdc';

export type HandCategory =
    | 'Straight Flush'
    | 'Quads'
    | 'Full House'
    | 'Flush'
    | 'Straight'
    | 'Set'
    | 'Two Pair'
    | 'Overpair'
    | 'Top Pair'
    | 'Middle Pair'
    | 'Weak Pair'
    | 'Ace High'
    | 'Air';

interface Card {
    rank: number; // 0-12
    suit: string; // s,h,d,c
    str: string; // "As"
}

const parseCard = (str: string): Card => {
    const r = RANKS.indexOf(str[0].toUpperCase());
    const s = str[1].toLowerCase();
    return { rank: r, suit: s, str };
};

// Helper to get all valid specific combos for a generic label given a board
export const getValidCombos = (label: string, board: string[]): string[][] => {
    const boardCards = new Set(board);
    const valid: string[][] = [];

    // label: "AA", "AKs", "AKo"
    const r1Char = label[0];
    const r2Char = label[1];
    const type = label.length === 3 ? label[2] : ''; // 's' or 'o' or empty (pair)

    const r1 = RANKS.indexOf(r1Char);
    const r2 = RANKS.indexOf(r2Char);

    if (type === 's') {
        // Suited: AsKs, AhKh, AdKd, AcKc
        for (const s of SUITS) {
            const c1 = `${r1Char}${s}`;
            const c2 = `${r2Char}${s}`;
            if (!boardCards.has(c1) && !boardCards.has(c2)) {
                valid.push([c1, c2]);
            }
        }
    } else if (type === 'o') {
        // Offsuit: AsKh, AsKd... (12 combos)
        for (const s1 of SUITS) {
            for (const s2 of SUITS) {
                if (s1 === s2) continue;
                const c1 = `${r1Char}${s1}`;
                const c2 = `${r2Char}${s2}`;
                if (!boardCards.has(c1) && !boardCards.has(c2)) {
                    valid.push([c1, c2]);
                }
            }
        }
    } else {
        // Pair: AsAh, AsAd... (6 combos)
        for (let i = 0; i < SUITS.length; i++) {
            for (let j = i + 1; j < SUITS.length; j++) {
                const c1 = `${r1Char}${SUITS[i]}`;
                const c2 = `${r1Char}${SUITS[j]}`;
                if (!boardCards.has(c1) && !boardCards.has(c2)) {
                    valid.push([c1, c2]);
                }
            }
        }
    }
    return valid;
};

// Evaluate a single 5-7 card hand
// Returns a score or category. 
// For this app, we need the category relative to the board (e.g. Top Pair).
// This is context-dependent.
// e.g. Hand: AsKs, Board: Ah 7d 2c.
// Best 5: As Ks Ah 7d 2c -> Pair of Aces.
// Is it Top Pair? Yes, A is highest rank on board.
// Is it Overpair? No, A is on board.
// Is it Two Pair? No.

export const evaluateHandCategory = (hole: string[], board: string[]): HandCategory => {
    const all = [...hole, ...board].map(parseCard);
    const boardParsed = board.map(parseCard);

    // Sort by rank desc
    all.sort((a, b) => b.rank - a.rank);
    boardParsed.sort((a, b) => b.rank - a.rank);

    const ranks = all.map(c => c.rank);
    const suits = all.map(c => c.suit);

    // Check Flush
    const suitCounts: Record<string, number> = {};
    let flushSuit = '';
    for (const s of suits) {
        suitCounts[s] = (suitCounts[s] || 0) + 1;
        if (suitCounts[s] >= 5) flushSuit = s;
    }

    if (flushSuit) {
        // Check Straight Flush? (Skip for MVP unless needed)
        return 'Flush';
    }

    // Check Straight
    // Unique ranks
    const uniqueRanks = Array.from(new Set(ranks)).sort((a, b) => b - a);
    // Check for 5 consecutive
    let streak = 0;
    for (let i = 0; i < uniqueRanks.length - 1; i++) {
        if (uniqueRanks[i] - uniqueRanks[i + 1] === 1) streak++;
        else streak = 0;
        if (streak >= 4) return 'Straight';
    }
    // Wheel (A,5,4,3,2) -> 12, 3, 2, 1, 0
    if (uniqueRanks.includes(12) && uniqueRanks.includes(3) && uniqueRanks.includes(2) && uniqueRanks.includes(1) && uniqueRanks.includes(0)) {
        return 'Straight';
    }

    // Check Pairs/Sets/Quads
    const rankCounts: Record<number, number> = {};
    for (const r of ranks) {
        rankCounts[r] = (rankCounts[r] || 0) + 1;
    }

    const counts = Object.values(rankCounts).sort((a, b) => b - a);

    if (counts[0] === 4) return 'Quads';
    if (counts[0] === 3 && counts[1] >= 2) return 'Full House';
    if (counts[0] === 3) {
        // Set or Trips?
        // Set: Pocket pair matches 1 board card.
        // Trips: 1 hole card matches 2 board cards.
        // We need to distinguish for "Set" category usually.
        // Let's check hole cards.
        const holeRanks = hole.map(parseCard).map(c => c.rank);
        if (holeRanks[0] === holeRanks[1]) return 'Set'; // Pocket pair -> Set
        return 'Set'; // Usually "Three of a Kind" is grouped as Set/Trips or just "Set" in simple viewers. Let's call it Set.
    }
    if (counts[0] === 2 && counts[1] === 2) return 'Two Pair';
    if (counts[0] === 2) {
        // Pair. Classify: Overpair, Top Pair, Middle Pair, Weak Pair.
        const pairRank = Number(Object.keys(rankCounts).find(r => rankCounts[Number(r)] === 2));
        const boardMax = boardParsed.length > 0 ? boardParsed[0].rank : -1;

        // Check if pair is using hole cards
        const holeRanks = hole.map(parseCard).map(c => c.rank);
        const isPocketPair = holeRanks[0] === holeRanks[1];

        if (isPocketPair) {
            if (pairRank > boardMax) return 'Overpair';
            // If below top card but above others?
            // Simplification: If not overpair, it's a "Pair" (Middle/Weak).
            // Usually:
            // PP > Top Board -> Overpair
            // PP < Top Board -> Underpair / Middle Pair
            return 'Weak Pair'; // or Middle Pair depending on rank relative to board 2nd card
        } else {
            // One hole card matches one board card
            if (pairRank === boardMax) return 'Top Pair';
            if (boardParsed.length > 1 && pairRank === boardParsed[1].rank) return 'Middle Pair';
            return 'Weak Pair';
        }
    }

    // High Card
    if (hole.some(c => c.includes('A'))) return 'Ace High';
    return 'Air';
};
