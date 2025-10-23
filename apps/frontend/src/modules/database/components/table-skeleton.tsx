export function TableSkeleton() {
  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* Header skeleton */}
      <div className="bg-muted/50 border-b border-border">
        <div className="grid grid-cols-6 gap-4 px-6 py-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-4 bg-muted-foreground/20 rounded animate-pulse" />
          ))}
        </div>
      </div>
      
      {/* Rows skeleton */}
      <div className="divide-y divide-border">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="grid grid-cols-6 gap-4 px-6 py-4">
            {/* Contact column */}
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 bg-muted-foreground/20 rounded-full animate-pulse" />
              <div className="space-y-2">
                <div className="h-4 w-20 bg-muted-foreground/20 rounded animate-pulse" />
                <div className="h-3 w-16 bg-muted-foreground/20 rounded animate-pulse" />
              </div>
            </div>
            
            {/* Other columns */}
            {Array.from({ length: 5 }).map((_, j) => (
              <div key={j} className="space-y-2">
                <div className="h-4 w-full bg-muted-foreground/20 rounded animate-pulse" />
                <div className="h-3 w-3/4 bg-muted-foreground/20 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}