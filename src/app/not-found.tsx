import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center sm:px-6">
      <p className="font-mono text-sm text-accent-strong">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-4 text-fg-2">The note may have moved. Head back to the home page to pick a topic.</p>
      <Link href="/" className="mt-8 inline-block rounded-full bg-fg px-6 py-3 text-sm font-semibold text-bg hover:opacity-90">
        Back to home
      </Link>
    </div>
  );
}
