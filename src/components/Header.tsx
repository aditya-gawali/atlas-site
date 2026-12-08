import Link from "next/link";
import Logo from "./Logo";
import ThemeSwitcher from "./ThemeSwitcher";
import SearchDialog from "./SearchDialog";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[var(--glass)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Logo />
          <span className="text-[17px]">AI Engg Atlas</span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/#topics"
            className="hidden rounded-full border border-line px-4 py-2 text-sm text-fg-2 hover:bg-surface sm:inline-block"
          >
            Topics
          </Link>
          <SearchDialog />
          <ThemeSwitcher />
        </nav>
      </div>
    </header>
  );
}
