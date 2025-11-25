import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import fs from 'fs';
import path from 'path';

export async function GET() {
    try {
        const filePath = path.join(process.cwd(), 'poker_rfi_ranges (1).json');
        const fileContents = fs.readFileSync(filePath, 'utf8');
        const data = JSON.parse(fileContents);

        const positions = data.rfi_ranges.positions;
        const imported = [];

        for (const [pos, details] of Object.entries(positions)) {
            const name = `RFI ${pos}`;
            // Convert array of strings to object with weight 100
            const combos: Record<string, number> = {};
            (details as any).range.forEach((hand: string) => {
                combos[hand] = 100;
            });

            const { data: inserted, error } = await supabase
                .from('ranges')
                .insert([{ name, combos }])
                .select();

            if (error) {
                console.error(`Error importing ${name}:`, error);
            } else {
                imported.push(name);
            }
        }

        return NextResponse.json({ success: true, imported });
    } catch (error: any) {
        console.error('Import error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
