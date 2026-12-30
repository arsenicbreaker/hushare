import type { CSSProperties } from "react";

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
}

/** Lightweight GPU-composited shimmer placeholder. */
export function Skeleton({ width, height = 16, radius = 10, className }: SkeletonProps) {
  const style: CSSProperties = {
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(radius !== undefined ? { borderRadius: radius } : {}),
  };
  return <span aria-hidden="true" className={className ? `skeleton ${className}` : "skeleton"} style={style} />;
}
