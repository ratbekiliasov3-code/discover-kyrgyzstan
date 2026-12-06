import type { Category } from "@/lib/types";

type P = { className?: string; style?: React.CSSProperties };

export const CheckBadge = (p: P) => (
  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M10 0l2.4 1.8 3 .1.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3 .1L10 20l-2.4-1.8-3-.1-.9-2.9L1.3 13.4l1-2.8-1-2.8 2.4-1.8.9-2.9 3-.1z" />
    <path d="M8.6 13.6 5.3 10.3l1.3-1.3 2 2 4.8-4.8 1.3 1.3z" fill="#fff" />
  </svg>
);

export const Heart = (p: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.6 1.2 5.3 3.2 1.7-2 3.1-3.2 5.3-3.2 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" />
  </svg>
);

const paths: Record<Category, React.ReactNode> = {
  tour: <path d="M3 20l6-11 4 6 3-4 5 9z" />,
  stay: <path d="M3 20v-7q9-9 18 0v7zM10 20v-5h4v5" />,
  guide: <><circle cx="12" cy="7" r="4" /><path d="M4 21c1-5 5-7 8-7s7 2 8 7" /></>,
  transfer: <><path d="M3 16V11l3-5h12l3 5v5zM3 11h18" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></>,
  exp: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />,
};

export const CatIcon = ({ cat, ...p }: P & { cat: Category }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...p}>{paths[cat]}</svg>
);

export const Logo = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="19" fill="#d52b1e" />
    <circle cx="20" cy="20" r="9" fill="none" stroke="#f6b51e" strokeWidth="2.4" />
    <path d="M13 13.5 Q20 20 13 26.5M16 12 Q22 20 16 28M27 13.5 Q20 20 27 26.5M24 12 Q18 20 24 28" stroke="#f6b51e" strokeWidth="1.8" fill="none" />
    <path d="M20 3v4M20 33v4M3 20h4M33 20h4M8 8l2.8 2.8M29.2 29.2 32 32M8 32l2.8-2.8M29.2 10.8 32 8" stroke="#f6b51e" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const Upload = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...p}><path d="M12 16V4M6 10l6-6 6 6M4 20h16" /></svg>
);
