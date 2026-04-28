import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import path from 'path';
import { promisify } from 'util';

const execPromise = promisify(exec);

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { ranges, board } = body;

        if (!ranges || !Array.isArray(ranges)) {
            return NextResponse.json({ error: 'Ranges array is required' }, { status: 400 });
        }

        const scriptPath = path.join(process.cwd(), 'lib', 'poker_analyzer.py');
        const rangesJson = JSON.stringify(ranges);
        const boardJson = JSON.stringify(board || []);

        // Execute the Python script
        const { stdout, stderr } = await execPromise(`python3 ${scriptPath} calculate_equity '${rangesJson}' '${boardJson}'`);

        if (stderr) {
            console.error('Python stderr:', stderr);
        }

        const result = JSON.parse(stdout);
        return NextResponse.json(result);

    } catch (error) {
        console.error('Equity calculation error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
