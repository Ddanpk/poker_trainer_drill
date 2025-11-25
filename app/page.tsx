import RangeEditor from '@/components/RangeEditor';
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  return (
    <div className="min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)] bg-background text-foreground transition-colors duration-300">
      <header className="flex justify-between items-center w-full max-w-5xl mx-auto mb-8">
        <h1 className="text-3xl font-bold">Bunny Viewer Diego Edition</h1>
        <ThemeToggle />
      </header>
      <main className="flex flex-col gap-8 row-start-2 items-center sm:items-start w-full max-w-5xl mx-auto">
        <div className="w-full flex justify-end">
          <a href="/training" className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-indigo-700 transition-colors">
            Go to Training Mode →
          </a>
        </div>
        <RangeEditor />
      </main>
    </div>
  );
}
