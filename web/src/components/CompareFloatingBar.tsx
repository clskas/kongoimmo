"use client";
import Link from "next/link";
import { useCompare } from "@/contexts/CompareContext";

export function CompareFloatingBar() {
  const { ids, clear } = useCompare();
  if (ids.length === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-gold/20 bg-white px-4 py-2 shadow-lg shadow-gold/10">
      <div className="mx-auto flex max-w-md items-center justify-between">
        <span className="text-[11px] font-medium text-earth">
          ⚖ {ids.length} bien{ids.length > 1 ? "s" : ""} sélectionné{ids.length > 1 ? "s" : ""}
        </span>
        <div className="flex items-center gap-2">
          <button onClick={clear} className="rounded-full border border-gray-200 px-3 py-1 text-[9px] text-gray-500 hover:bg-gray-50 transition-colors">
            Effacer
          </button>
          <Link href="/compare" className="rounded-full bg-gold px-3 py-1 text-[9px] font-semibold text-white hover:bg-gold/90 transition-colors">
            Comparer
          </Link>
        </div>
      </div>
    </div>
  );
}
