'use client';

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-md bg-line-soft ${className}`} />;
}

export default Skeleton;
