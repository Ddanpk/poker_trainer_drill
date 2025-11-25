import TrainingMode from '@/components/TrainingMode';
import ThemeToggle from "@/components/ThemeToggle";
import Link from 'next/link';

export default function TrainingPage() {
    return (
        <div className="min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)] bg-background text-foreground transition-colors duration-300">
            <header className="flex justify-between items-center w-full max-w-5xl mx-auto mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/" className="text-indigo-600 hover:underline">← Back to Home</Link>
                    <h1 className="text-3xl font-bold">Poker Bot Training</h1>
                </div>
                <ThemeToggle />
            </header>
            <main className="flex flex-col gap-8 row-start-2 items-center sm:items-start w-full max-w-5xl mx-auto">
                <TrainingMode />
            </main>
        </div>
    );
}
