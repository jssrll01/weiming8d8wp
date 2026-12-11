export function Skeleton({ w = '100%', h = 16, r, className = '', style }) {
  return <span className={`skeleton ${className}`} style={{ display: 'block', width: w, height: h, borderRadius: r, ...style }} aria-hidden="true" />;
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="card stack" style={{ '--gap': 'var(--s-3)' }} aria-hidden="true">
      <div className="row">
        <Skeleton w={36} h={36} r="50%" />
        <div className="grow stack" style={{ '--gap': 'var(--s-2)' }}>
          <Skeleton w="45%" h={12} />
          <Skeleton w="25%" h={10} />
        </div>
      </div>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} w={i === lines - 1 ? '60%' : '100%'} h={12} />
      ))}
    </div>
  );
}

export function ListSkeleton({ count = 3 }) {
  return (
    <div className="stack" style={{ '--gap': 'var(--s-4)' }} aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="page" aria-busy="true">
      <div className="stack" style={{ '--gap': 'var(--s-5)' }}>
        <Skeleton w="42%" h={28} />
        <Skeleton w="68%" h={14} />
        <ListSkeleton count={3} />
      </div>
    </div>
  );
}
