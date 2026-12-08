import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <Logo size={24} />
          <div>
            <p className="text-sm font-semibold">AI Engg Atlas</p>
            <p className="text-xs text-muted">Personal study notes for AI engineering.</p>
          </div>
        </div>
        <nav className="flex gap-5 text-sm text-fg-2">
          <Link href="/" className="hover:text-accent">Home</Link>
          <Link href="/#topics" className="hover:text-accent">Topics</Link>
        </nav>
      </div>
    </footer>
  );
}
