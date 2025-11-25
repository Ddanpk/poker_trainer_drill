'use client';

import React, { useState, useEffect } from 'react';
import Importer from './Importer';
import { pickRandomHand } from '@/lib/poker';
import { generateBoard, classifyBoard } from '@/lib/board';

const POSITIONS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const SCENARIOS = ['RFI'];

export default function TrainingMode() {
    const [step, setStep] = useState<'setup' | 'playing' | 'feedback'>('setup');
    const [scenario, setScenario] = useState('RFI');
    const [heroPos, setHeroPos] = useState('BTN');
    const [villainPos, setVillainPos] = useState('BB');
    const [heroHand, setHeroHand] = useState('');

    const [villainRange, setVillainRange] = useState<Record<string, number>>({});
    const [heroBlueprint, setHeroBlueprint] = useState<Record<string, number>>({});
    const [selectedHeroRangeId, setSelectedHeroRangeId] = useState<string>('');
    const [selectedVillainRangeId, setSelectedVillainRangeId] = useState<string>('');

    const [board, setBoard] = useState<string[]>([]);
    const [botAction, setBotAction] = useState<string>('');
    const [feedback, setFeedback] = useState('');
    const [advice, setAdvice] = useState('');

    const [savedRanges, setSavedRanges] = useState<{ id: string, name: string, combos: Record<string, number> }[]>([]);
    const [blueprintData, setBlueprintData] = useState<any>(null);
    const [freqData, setFreqData] = useState<any>(null);

    useEffect(() => {
        fetchRanges();

        // Fetch Blueprint
        fetch('/data/blueprint.json')
            .then(res => res.json())
            .then(data => setBlueprintData(data.poker_bot_trainer_blueprint))
            .catch(err => console.error("Failed to fetch blueprint", err));

        // Fetch Frequencies
        fetch('/data/frequencies.json')
            .then(res => res.json())
            .then(data => setFreqData(data))
            .catch(err => console.error("Failed to fetch frequencies", err));
    }, []);

    const fetchRanges = () => {
        fetch('/api/range/list')
            .then(res => res.json())
            .then(data => {
                if (data.data) setSavedRanges(data.data);
            })
            .catch(err => console.error("Failed to fetch ranges", err));
    };

    const handleRangeSelect = (rangeId: string, target: 'hero' | 'villain') => {
        const range = savedRanges.find(r => r.id === rangeId);
        if (range) {
            if (target === 'hero') {
                setHeroBlueprint(range.combos);
                setSelectedHeroRangeId(rangeId);
            } else {
                setVillainRange(range.combos);
                setSelectedVillainRangeId(rangeId);
            }
        }
    };

    const handleDeleteRange = async (rangeId: string) => {
        if (!confirm('Are you sure you want to delete this range?')) return;

        try {
            const res = await fetch(`/api/range/delete?id=${rangeId}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                setSavedRanges(prev => prev.filter(r => r.id !== rangeId));
                if (selectedHeroRangeId === rangeId) {
                    setHeroBlueprint({});
                    setSelectedHeroRangeId('');
                }
                if (selectedVillainRangeId === rangeId) {
                    setVillainRange({});
                    setSelectedVillainRangeId('');
                }
            } else {
                alert('Failed to delete range: ' + data.error);
            }
        } catch (err) {
            console.error('Error deleting range:', err);
            alert('Error deleting range');
        }
    };

    const startGame = () => {
        let currentHeroHand = heroHand;

        // Pick random Hero hand if range exists
        if (Object.keys(heroBlueprint).length > 0) {
            const picked = pickRandomHand(heroBlueprint);
            if (picked) {
                currentHeroHand = picked;
                setHeroHand(picked);
            }
        }

        if (!currentHeroHand) {
            alert('Please enter a Hero Hand or Select a Hero Range');
            return;
        }

        // Pick random Bot hand
        if (Object.keys(villainRange).length > 0) {
            const botPicked = pickRandomHand(villainRange);
            console.log("Bot picked hand:", botPicked);
        }

        // Generate Board
        const newBoard = generateBoard();
        setBoard(newBoard);

        // Determine Bot Action based on Frequencies
        // 1. Classify Board
        const boardClass = classifyBoard(newBoard);
        console.log("Board Class:", boardClass);

        // 2. Find Frequencies
        let botAct = 'Check'; // Default
        const lookupScenario = scenario === 'RFI' ? 'SRP' : scenario;

        if (freqData && freqData[lookupScenario]) {
            const key = `${heroPos}_vs_${villainPos}`;
            let scenarioData = freqData[lookupScenario][key];

            if (!scenarioData) {
                const revKey = `${villainPos}_vs_${heroPos}`;
                scenarioData = freqData[lookupScenario][revKey];
            }

            if (scenarioData && scenarioData[boardClass]) {
                const flopFreqs = scenarioData[boardClass].flop;
                const rand = Math.random() * 100;
                let cumulative = 0;
                for (const [action, freq] of Object.entries(flopFreqs)) {
                    cumulative += (freq as number);
                    if (rand <= cumulative) {
                        botAct = action;
                        break;
                    }
                }
            }
        }
        setBotAction(botAct);

        setStep('playing');
        setFeedback('');
        setAdvice('');
    };

    const handleAction = (action: string) => {
        // Normalize hero hand
        let normalized = heroHand;
        if (heroHand.length >= 2) {
            const r1 = heroHand[0].toUpperCase();
            const r2 = heroHand[1].toUpperCase();
            const s = heroHand.length > 2 ? heroHand[2].toLowerCase() : '';
            normalized = `${r1}${r2}${s}`;
        }

        const weight = heroBlueprint[normalized] || 0;
        const shouldPlay = weight > 0;

        // Feedback Logic
        let result = '';
        if (action === 'Fold') {
            if (shouldPlay) {
                result = `Mistake! ${normalized} is in the range (${weight.toFixed(1)}% freq). You should have played.`;
            } else {
                result = 'Correct Fold.';
            }
        } else {
            if (shouldPlay) {
                result = `Correct! ${normalized} is in the range (${weight.toFixed(1)}% freq).`;
            } else {
                result = `Mistake! ${normalized} is NOT in the range. You should have folded.`;
            }
        }
        setFeedback(result);

        // Blueprint Advice
        if (blueprintData) {
            const isHeroIP = (['BTN', 'CO', 'HJ', 'UTG'].includes(heroPos) && ['SB', 'BB'].includes(villainPos)) || (heroPos === 'BB' && villainPos === 'SB');

            const scenarioNamePart = scenario === 'RFI' ? 'SRP' : scenario;
            const posPart = isHeroIP ? 'IP' : 'OOP';
            const rolePart = 'PFR';

            const bpName = `${scenarioNamePart} ${posPart} ${rolePart}`;
            const bpScenario = blueprintData.scenarios.find((s: any) => s.name === bpName);

            if (bpScenario) {
                const street = bpScenario.streets.flop;
                if (street) {
                    let key = '';
                    if (botAction.toLowerCase().includes('check')) key = 'vs_check';
                    else if (botAction.toLowerCase().includes('bet')) key = 'vs_b';
                    else if (botAction.toLowerCase().includes('donk')) key = 'vs_donk';

                    if (street[key]) {
                        const adv = street[key];
                        setAdvice(typeof adv === 'string' ? adv : (adv.action || adv.strategy || adv.description));
                    } else if (botAction.toLowerCase().includes('bet')) {
                        if (street['vs_b']) {
                            const adv = street['vs_b'];
                            setAdvice(typeof adv === 'string' ? adv : (adv.action || adv.strategy || adv.description));
                        }
                    }
                }
            }
        }

        setStep('feedback');
    };

    const reset = () => {
        setStep('setup');
        setBotAction('');
        setFeedback('');
        setAdvice('');
        setBoard([]);
    };

    const playAgain = () => {
        startGame();
    };

    return (
        <div className="w-full max-w-4xl flex flex-col gap-6">

            {/* Header / Context */}
            <div className="bg-indigo-900 text-white p-4 rounded-lg shadow-md flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold">Cash Game NLH</h2>
                    <p className="text-indigo-200 text-sm">100bb Deep • 6-Max</p>
                </div>
                <div className="flex gap-4 text-sm">
                    <div className="bg-indigo-800 px-3 py-1 rounded">Scenario: <span className="font-bold">{scenario}</span></div>
                    <div className="bg-indigo-800 px-3 py-1 rounded">Hero: <span className="font-bold">{heroPos}</span></div>
                    <div className="bg-indigo-800 px-3 py-1 rounded">Villain: <span className="font-bold">{villainPos}</span></div>
                </div>
            </div>

            {step === 'setup' && (
                <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="flex flex-col gap-2">
                            <label className="font-bold text-sm uppercase tracking-wider text-gray-500">Scenario</label>
                            <select value={scenario} onChange={e => setScenario(e.target.value)} className="p-2 border rounded bg-background">
                                {SCENARIOS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="font-bold text-sm uppercase tracking-wider text-gray-500">Hero Position</label>
                            <select value={heroPos} onChange={e => setHeroPos(e.target.value)} className="p-2 border rounded bg-background">
                                {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="font-bold text-sm uppercase tracking-wider text-gray-500">Villain Position</label>
                            <select value={villainPos} onChange={e => setVillainPos(e.target.value)} className="p-2 border rounded bg-background">
                                {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-bold text-sm uppercase tracking-wider text-gray-500">Hero Hand</label>
                        <input
                            type="text"
                            value={heroHand}
                            onChange={e => setHeroHand(e.target.value)}
                            placeholder="e.g. AKs, T9o, 66"
                            className="p-2 border rounded w-full md:w-1/3 bg-background font-mono text-lg"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="flex flex-col gap-2">
                            <label className="font-bold text-sm uppercase tracking-wider text-gray-500">Hero Blueprint</label>
                            <p className="text-xs text-gray-500 mb-2">Select a saved range or import new one.</p>
                            <div className="flex gap-2">
                                <select
                                    className="p-2 border rounded bg-background flex-grow"
                                    onChange={(e) => handleRangeSelect(e.target.value, 'hero')}
                                    value={selectedHeroRangeId}
                                >
                                    <option value="" disabled>Select Saved Range...</option>
                                    {savedRanges.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                                {selectedHeroRangeId && (
                                    <button
                                        onClick={() => handleDeleteRange(selectedHeroRangeId)}
                                        className="bg-red-100 text-red-600 px-3 rounded hover:bg-red-200 border border-red-200"
                                        title="Delete Range"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                            <div className="text-xs text-center font-bold my-1 text-gray-400">- OR -</div>
                            <Importer onImport={(combos) => { setHeroBlueprint(combos); setSelectedHeroRangeId(''); }} />
                            <div className="text-xs mt-1 font-mono text-green-600">Loaded: {Object.keys(heroBlueprint).length} combos</div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="font-bold text-sm uppercase tracking-wider text-gray-500">Villain Range</label>
                            <p className="text-xs text-gray-500 mb-2">Select a saved range or import new one.</p>
                            <div className="flex gap-2">
                                <select
                                    className="p-2 border rounded bg-background flex-grow"
                                    onChange={(e) => handleRangeSelect(e.target.value, 'villain')}
                                    value={selectedVillainRangeId}
                                >
                                    <option value="" disabled>Select Saved Range...</option>
                                    {savedRanges.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                                {selectedVillainRangeId && (
                                    <button
                                        onClick={() => handleDeleteRange(selectedVillainRangeId)}
                                        className="bg-red-100 text-red-600 px-3 rounded hover:bg-red-200 border border-red-200"
                                        title="Delete Range"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                            <div className="text-xs text-center font-bold my-1 text-gray-400">- OR -</div>
                            <Importer onImport={(combos) => { setVillainRange(combos); setSelectedVillainRangeId(''); }} />
                            <div className="text-xs mt-1 font-mono text-green-600">Loaded: {Object.keys(villainRange).length} combos</div>
                        </div>
                    </div>

                    <button
                        onClick={startGame}
                        className="bg-indigo-600 text-white px-8 py-4 rounded-lg font-bold text-lg hover:bg-indigo-700 transition-colors self-center md:self-start shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                        Start Training Session
                    </button>
                </div>
            )}

            {(step === 'playing' || step === 'feedback') && (
                <div className="flex flex-col gap-8 items-center animate-in zoom-in-95 duration-300">

                    {/* Table View - Dark Minimal Design */}
                    <div className="relative w-full max-w-4xl h-[600px] bg-[#1a1a1a] rounded-[200px] border-[4px] border-[#333] shadow-2xl flex items-center justify-center overflow-hidden">

                        {/* Table Outline (The "Racetrack") */}
                        <div className="absolute inset-12 rounded-[150px] border-[2px] border-[#444] opacity-50 pointer-events-none"></div>

                        {/* Community Cards & Pot */}
                        <div className="z-10 flex flex-col items-center gap-4">
                            <div className="text-gray-400 text-xs font-bold uppercase tracking-widest">
                                {scenario} • {heroPos} vs {villainPos}
                            </div>

                            <div className="flex flex-col items-center gap-1">
                                <span className="text-white font-bold text-xl">{scenario === 'SRP' ? '5.5 BB' : '10.5 BB'}</span>
                                <div className="flex gap-2">
                                    {board.length > 0 ? board.map((card, i) => (
                                        <div key={i} className="w-14 h-20 bg-white rounded border border-gray-300 shadow-lg flex items-center justify-center font-bold text-xl text-black">
                                            {card}
                                        </div>
                                    )) : (
                                        // Placeholders
                                        [1, 2, 3].map(i => (
                                            <div key={i} className="w-14 h-20 bg-[#2a2a2a] rounded border border-[#333] flex items-center justify-center">
                                                <div className="w-10 h-16 border-2 border-[#333] rounded opacity-20"></div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Seats */}
                        {/* We define the 6 positions visually */}
                        {/* 
                           SB: Bottom Right
                           BB: Bottom Left
                           UTG: Left
                           HJ: Top Left
                           CO: Top Right
                           BTN: Right
                        */}
                        {[
                            { id: 'HJ', label: 'HJ', top: '15%', left: '25%' },
                            { id: 'CO', label: 'CO', top: '15%', right: '25%' },
                            { id: 'BTN', label: 'BTN', top: '50%', right: '5%', translate: 'translate(50%, -50%)' },
                            { id: 'SB', label: 'SB', bottom: '15%', right: '25%' },
                            { id: 'BB', label: 'BB', bottom: '15%', left: '25%' },
                            { id: 'UTG', label: 'UTG', top: '50%', left: '5%', translate: 'translate(-50%, -50%)' },
                        ].map((seat) => {
                            const isHero = heroPos === seat.id;
                            const isVillain = villainPos === seat.id;
                            const isActive = isHero || isVillain;

                            return (
                                <div
                                    key={seat.id}
                                    className="absolute flex flex-col items-center gap-2"
                                    style={{
                                        top: seat.top,
                                        bottom: seat.bottom,
                                        left: seat.left,
                                        right: seat.right,
                                        transform: seat.translate
                                    }}
                                >
                                    {/* Avatar Circle */}
                                    <div className={`w-20 h-20 rounded-full border-4 flex items-center justify-center shadow-lg relative z-20
                                        ${isHero ? 'bg-yellow-500 border-yellow-300' :
                                            isVillain ? 'bg-gray-700 border-gray-500' :
                                                'bg-[#222] border-[#333] opacity-50'}`}
                                    >
                                        <span className="text-2xl font-bold text-white">
                                            {isHero ? '👤' : isVillain ? '🤖' : seat.label}
                                        </span>

                                        {/* Dealer Button - if BTN */}
                                        {seat.id === 'BTN' && (
                                            <div className="absolute -right-4 bottom-0 w-8 h-8 bg-white rounded-full border-2 border-gray-300 flex items-center justify-center text-black font-bold text-xs shadow-md z-30">
                                                D
                                            </div>
                                        )}

                                        {/* Action Bubble */}
                                        {isVillain && botAction && (
                                            <div className="absolute -top-10 bg-white text-black px-3 py-1 rounded-full font-bold shadow-lg animate-bounce text-xs whitespace-nowrap z-40">
                                                {botAction.replace('_', ' ').toUpperCase()}
                                            </div>
                                        )}
                                    </div>

                                    {/* Label */}
                                    <div className={`px-3 py-0.5 rounded-full text-xs font-bold border
                                        ${isHero ? 'bg-yellow-900/80 text-yellow-100 border-yellow-500/30' :
                                            isVillain ? 'bg-gray-800/80 text-gray-200 border-gray-600/30' :
                                                'bg-[#111] text-gray-600 border-[#222]'}`}
                                    >
                                        {seat.label} {isHero && '(Hero)'}
                                    </div>

                                    {/* Cards */}
                                    {isHero && (
                                        <div className="absolute -top-24 flex gap-1 transform hover:-translate-y-2 transition-transform duration-300 z-30">
                                            <div className="w-14 h-20 bg-white rounded border border-gray-300 shadow-xl flex items-center justify-center font-bold text-xl text-black">
                                                {heroHand}
                                            </div>
                                            <div className="w-14 h-20 bg-red-600 rounded border border-red-800 shadow-xl flex items-center justify-center relative bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')]">
                                                <div className="w-10 h-16 border-2 border-white/30 rounded m-auto"></div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Villain Cards (Face Down) */}
                                    {isVillain && (
                                        <div className="absolute -bottom-16 flex gap-1 z-10 opacity-80">
                                            <div className="w-10 h-14 bg-blue-800 rounded border border-blue-900 shadow-md"></div>
                                            <div className="w-10 h-14 bg-blue-800 rounded border border-blue-900 shadow-md"></div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                    </div>

                    {/* Controls */}
                    {step === 'playing' && (
                        <div className="flex gap-4 mt-4">
                            <button onClick={() => handleAction('Fold')} className="bg-red-600 text-white px-8 py-4 rounded-xl font-bold text-xl hover:bg-red-700 shadow-lg active:translate-y-1 border-b-4 border-red-800">Fold</button>
                            <button onClick={() => handleAction('Call')} className="bg-blue-600 text-white px-8 py-4 rounded-xl font-bold text-xl hover:bg-blue-700 shadow-lg active:translate-y-1 border-b-4 border-blue-800">Call</button>
                            <button onClick={() => handleAction('Raise')} className="bg-green-600 text-white px-8 py-4 rounded-xl font-bold text-xl hover:bg-green-700 shadow-lg active:translate-y-1 border-b-4 border-green-800">
                                {scenario === 'RFI' ? 'Raise 2.5bb' : 'Raise'}
                            </button>
                        </div>
                    )}

                    {/* Feedback */}
                    {step === 'feedback' && (
                        <div className={`flex flex-col items-center gap-4 mt-4 p-8 rounded-2xl border-2 shadow-2xl animate-in slide-in-from-bottom-8 w-full max-w-2xl ${feedback.includes('Correct') ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'}`}>
                            <h3 className={`text-2xl font-black uppercase tracking-widest ${feedback.includes('Correct') ? 'text-green-600' : 'text-red-600'}`}>
                                {feedback.includes('Correct') ? 'Nice Hand!' : 'Mistake'}
                            </h3>
                            <p className="text-xl font-medium text-center">
                                {feedback}
                            </p>
                            {advice && (
                                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mt-2 w-full">
                                    <h4 className="font-bold text-indigo-600 mb-1">💡 Strategy Tip</h4>
                                    <p className="text-sm text-gray-600 dark:text-gray-300">{advice}</p>
                                </div>
                            )}
                            <div className="flex gap-4 mt-4">
                                <button onClick={playAgain} className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-indigo-700 shadow-md">Next Hand →</button>
                                <button onClick={reset} className="bg-gray-500 text-white px-6 py-3 rounded-lg font-bold hover:bg-gray-600 shadow-md">Change Setup</button>
                            </div>
                        </div>
                    )}

                </div>
            )}
        </div>
    );
}
