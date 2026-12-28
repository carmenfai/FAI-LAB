"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "@/lib/nav";
import { useReports } from "@/lib/store";

export function Nav() {
  const { filed } = useReports();
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-1 bg-black/80 px-4 text-synapse backdrop-blur-xl sm:px-8">
      <Link href="/" className="mr-auto shrink-0 text-lg font-black tracking-tight [font-stretch:125%]">FAI LAB</Link>
      <nav aria-label="Main" className="flex items-center sm:gap-1">
        <Link href="/#method" className="hidden px-3 py-2.5 text-[15px] font-medium text-synapse/80 transition-colors hover:text-white sm:block">Method</Link>
        <Link href="/archive" className="px-3 py-2.5 text-[15px] font-medium text-synapse/80 transition-colors hover:text-white">Archive</Link>
        <Link href="/subject-file" className="-mr-1 flex min-h-11 items-center gap-2 px-2 text-[15px] font-medium sm:px-3" aria-label={`Subject File, ${filed.length} filed`}>
          Subject File
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={filed.length} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 14, opacity: 0 }}
              className="grid h-6 min-w-6 place-items-center rounded-sm bg-synapse px-1 text-[13px] font-bold text-black tabular-nums">{filed.length}</motion.span>
          </AnimatePresence>
        </Link>
      </nav>
    </header>
  );
}
