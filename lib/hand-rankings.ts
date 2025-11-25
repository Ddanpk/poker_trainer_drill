import { Combo } from './poker';

// Simplified ranking (Pairs > Suited > Offsuit, high to low)
// A better ranking would be Sklansky-Chubukov or Equity vs Random.
// For this MVP, we'll use a standard predefined order.

const RANKING_ORDER = [
    "AA", "KK", "QQ", "JJ", "AKs", "TT", "AKo", "AQs", "99", "AQo", "AJs", "88", "ATs", "AJo", "77", "ATo", "KQs", "66", "KJs", "KQo", "KTs", "55", "QJs", "KJo", "QTs", "44", "JTs", "A9s", "KTo", "QJo", "33", "A8s", "K9s", "Q9s", "J9s", "T9s", "22", "A5s", "A7s", "A4s", "A3s", "A6s", "QTo", "A2s", "K8s", "Q8s", "J8s", "T8s", "98s", "JTo", "A9o", "K7s", "Q7s", "J7s", "T7s", "97s", "87s", "A8o", "K6s", "Q6s", "J6s", "T6s", "96s", "86s", "76s", "A5o", "K5s", "Q5s", "J5s", "T5s", "95s", "85s", "75s", "65s", "A7o", "K4s", "Q4s", "J4s", "T4s", "94s", "84s", "74s", "64s", "54s", "A4o", "K3s", "Q3s", "J3s", "T3s", "93s", "83s", "73s", "63s", "53s", "43s", "A3o", "K2s", "Q2s", "J2s", "T2s", "92s", "82s", "72s", "62s", "52s", "42s", "32s", "A6o", "KTo", "QTo", "JTo", "A2o", "K9o", "Q9o", "J9o", "T9o", "K8o", "Q8o", "J8o", "T8o", "98o", "K7o", "Q7o", "J7o", "T7o", "97o", "87o", "K6o", "Q6o", "J6o", "T6o", "96o", "86o", "76o", "K5o", "Q5o", "J5o", "T5o", "95o", "85o", "75o", "65o", "K4o", "Q4o", "J4o", "T4o", "94o", "84o", "74o", "64o", "54o", "K3o", "Q3o", "J3o", "T3o", "93o", "83o", "73o", "63o", "53o", "43o", "K2o", "Q2o", "J2o", "T2o", "92o", "82o", "72o", "62o", "52o", "42o", "32o"
];

// Helper to get combo count
const getComboCount = (hand: string): number => {
    if (hand.endsWith('s')) return 4;
    if (hand.endsWith('o')) return 12;
    return 6; // Pairs
};

export const getTopRange = (percent: number): Record<string, number> => {
    const targetCombos = Math.round((percent / 100) * 1326);
    let currentCombos = 0;
    const selected: Record<string, number> = {};

    for (const hand of RANKING_ORDER) {
        if (currentCombos >= targetCombos) break;

        selected[hand] = 100; // Full frequency
        currentCombos += getComboCount(hand);
    }

    return selected;
};
