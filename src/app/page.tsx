import { Auditor } from "@/components/Auditor";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <path d="M12 2 9.9 7.9 4 10l5.9 2.1L12 18l2.1-5.9L20 10l-5.9-2.1L12 2Z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            AI Listing Auditor
          </h1>
        </div>
        <p className="text-sm text-slate-400">
          Upload your short-term-rental photos and copy. Claude&apos;s vision model
          reviews each photo and your title and description, then returns specific
          fixes that increase bookings. No sign-up, no scraping.
        </p>
      </header>

      <Auditor />

      <footer className="mt-auto pt-6 text-center text-xs text-slate-600">
        Multimodal AI demo · Next.js · Anthropic Claude vision
      </footer>
    </main>
  );
}
