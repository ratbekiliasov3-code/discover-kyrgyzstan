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
  rent: <><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3M16 7l3 3" /></>,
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
    <circle cx="20" cy="20" r="20" fill="#0f5a4d" />
    <circle cx="20" cy="20" r="9.5" fill="none" stroke="#e8b43a" strokeWidth="2.2" />
    <path d="M12.6 14Q20 20 12.6 26M27.4 14Q20 20 27.4 26M16.2 11.6Q22.4 20 16.2 28.4M23.8 11.6Q17.6 20 23.8 28.4" stroke="#e8b43a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  </svg>
);

export const Upload = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...p}><path d="M12 16V4M6 10l6-6 6 6M4 20h16" /></svg>
);

const ui = (d: React.ReactNode) => (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{d}</svg>
);
export const SearchI = ui(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></>);
export const HeartI = ui(<path d="M12 20s-7-4.3-9-8.7C1.7 7.8 3.7 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.900 3-3 5-3 3.3 0 5.3 3.3 4 6.8C19 15.700 12 20 12 20z" />);
export const GlobeI = ui(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.500 2.500 2.500 14.5 0 17M12 3.5c-2.500 2.500-2.500 14.5 0 17" /></>);
export const UserI = ui(<><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20c.8-4 4-5.5 7.5-5.5s6.7 1.5 7.5 5.5" /></>);
export const FilterI = ui(<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>);
export const AllI = ui(<><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>);
/** "AI" drawn as letters, so the planner is recognisable at a glance. */
export const RouteI = ui(<path d="M3.5 18.5 9 5.5l5.5 13M5.6 13.8h6.8M19.5 5.5v13" />);
export const BizI = ui(<><rect x="4" y="8" width="16" height="11" rx="2" /><path d="M9 8V6a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0115 6v2M4 13h16" /></>);
export const ArrowI = ui(<path d="M5 12h14M13 6l6 6-6 6" />);
export const PinI = ui(<><path d="M12 21s-6.5-5.5-6.5-11a6.5 6.5 0 0113 0c0 5.5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>);

export const TripI = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);

export const CartI = ui(<><path d="M3.5 5h2.2l2 9.5h9l1.8-6.5H6.4" /><circle cx="9" cy="19" r="1.4" /><circle cx="17" cy="19" r="1.4" /></>);
export const HelpI = ui(<><circle cx="12" cy="12" r="8.5" /><path d="M12 8v5M12 16.2v.1" /></>);
export const OutI = ui(<path d="M14 5H6v14h8M10 12h10M17 9l3 3-3 3" />);
export const ChevL = ui(<path d="M15 6l-6 6 6 6" />);
export const ChevR = ui(<path d="M9 6l6 6-6 6" />);
export const CloseI = ui(<path d="M6 6l12 12M18 6L6 18" />);

/** Ram-horn ornament (kochkor muiuz), used above a few section titles. */
export const Orn = (p: P) => (
  <svg viewBox="0 0 72 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="orn" {...p}>
    <path d="M0 6h24M48 6h24" />
    <path d="M36 9c-2 0-3-1.4-3-3s1.6-3.2 3.6-2.4M36 9c2 0 3-1.4 3-3s-1.6-3.2-3.6-2.4" />
    <path d="M28 6c0-2 1.5-3 3-3M44 6c0-2-1.5-3-3-3M28 6c0 2 1.5 3 3 3M44 6c0 2-1.5 3-3 3" />
  </svg>
);
