import { Link } from "@tanstack/react-router";

/** Text wordmark inspired by the brand — not the official logo file. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link to="/" aria-label="KFC Ecuador Demo, ir al inicio" className={`flex items-center gap-2 ${className}`}>
      <span className="flex flex-col gap-[3px]" aria-hidden="true">
        <span className="block h-[5px] w-6 rounded-sm bg-primary" />
        <span className="block h-[5px] w-6 rounded-sm bg-primary" />
        <span className="block h-[5px] w-6 rounded-sm bg-primary" />
      </span>
      <span className="wordmark text-[2.6rem]">KFC</span>
    </Link>
  );
}

