import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { name, combos } = body;

        if (!name || !combos) {
            return NextResponse.json({ error: 'Name and combos are required' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('ranges')
            .insert([
                { name, combos }
            ])
            .select();

        if (error) {
            console.error('Supabase error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error('Server error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
