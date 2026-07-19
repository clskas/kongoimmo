"use client";

export function SkeletonTable({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-lg border bg-white shadow-sm overflow-hidden animate-pulse">
      <div className="bg-cream h-8" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex border-t border-sand/50 px-3 py-3 gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-3 bg-gray-100 rounded flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-lg border bg-white p-4 shadow-sm animate-pulse">
          <div className="flex items-start justify-between">
            <div className="space-y-2 flex-1">
              <div className="flex gap-2">
                <div className="h-4 w-16 bg-gray-100 rounded" />
                <div className="h-4 w-14 bg-gray-100 rounded" />
              </div>
              <div className="h-3 w-32 bg-gray-100 rounded" />
              <div className="h-2 w-24 bg-gray-50 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
