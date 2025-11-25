import { HandType } from './poker';

export const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
const SUITS = ['s', 'h', 'd', 'c'];

export const generateBoard = (): string[] => {
    // Simple random board generation
    const deck: string[] = [];
    for (const r of RANKS) {
        for (const s of SUITS) {
            deck.push(r + s);
        }
    }
    // Shuffle
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck.slice(0, 3);
};

export const classifyBoard = (board: string[]): string => {
    // Board: ["As", "Kd", "2h"]
    const ranks = board.map(c => c[0]);
    const suits = board.map(c => c[1]);

    // 1. Determine High Card Category
    const rankIndices = ranks.map(r => RANKS.indexOf(r)).sort((a, b) => a - b); // 0 is A, 12 is 2
    const highRankIndex = rankIndices[0];
    let highCard = '';
    if (highRankIndex === 0) highCard = 'A';
    else if (highRankIndex === 1) highCard = 'K';
    else if (highRankIndex === 2) highCard = 'Q';
    else if (highRankIndex === 3) highCard = 'J';
    else if (highRankIndex === 4) highCard = 'T';
    else highCard = 'Low'; // 9 high or lower

    // 2. Determine Texture
    let texture = '';

    // Paired
    const isPaired = new Set(ranks).size < 3;
    if (isPaired) {
        texture = 'paired';
    } else {
        // Suits
        const uniqueSuits = new Set(suits).size;
        if (uniqueSuits === 1) texture = 'mono';
        else if (uniqueSuits === 2) texture = 'two_tone';
        else texture = 'rainbow';

        // Connectivity (Simplified check for "connected" vs "disconnected")
        // If not mono/two_tone/paired, we might check connected/disconnected if the JSON uses those keys specifically for Rainbow?
        // Looking at JSON: "A_rainbow", "A_two_tone", "A_mono", "A_paired", "A_connected", "A_disconnected", "A_wet", "A_dry"
        // It seems "connected" and "disconnected" might be alternatives to "rainbow"? Or specific subsets?
        // The JSON has "A_rainbow" AND "A_connected". This implies overlapping or hierarchical keys.
        // For simplicity, let's map to the most specific one we can match or default to rainbow/two_tone.

        // Let's try to match the JSON keys logic inferred:
        // If Paired -> X_paired
        // If Mono -> X_mono
        // If Two Tone -> X_two_tone
        // If Rainbow:
        //    Check Connected (3 cards within gap of 4? e.g. 5-6-7, 5-7-9)
        //    Else Disconnected?

        // However, the JSON has "A_rainbow" separate from "A_connected".
        // Let's stick to: Paired > Mono > Two_Tone > Rainbow.
        // If the user wants "Connected", we might need more complex logic.
        // For now, let's return the format "Rank_Texture".
    }

    // Refined Texture Logic based on JSON keys availability:
    // The JSON has: A_rainbow, A_two_tone, A_mono, A_paired, A_connected, A_disconnected, A_wet, A_dry.
    // It seems "A_rainbow" is a generic bucket, but "A_connected" might be a specific type of rainbow?
    // Let's try to be precise.

    if (isPaired) return `${highCard}_paired`;

    const uniqueSuits = new Set(suits).size;
    if (uniqueSuits === 1) return `${highCard}_mono`;
    if (uniqueSuits === 2) return `${highCard}_two_tone`;

    // If we are here, it's Rainbow.
    // Check for Connectedness (Straight possible or close)
    // Simple check: Max rank index - Min rank index <= 4 (e.g. 6, 7, T -> indices 8, 7, 4. Min 4, Max 8. Diff 4. Connected.)
    // Note: RANKS are A=0, 2=12.
    const minIdx = Math.min(...rankIndices);
    const maxIdx = Math.max(...rankIndices);

    if (maxIdx - minIdx <= 4) {
        return `${highCard}_connected`;
    }

    return `${highCard}_rainbow`;
};
