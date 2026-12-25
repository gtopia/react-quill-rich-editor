import React from 'react';

export type IconName =
  | 'link'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'color'
  | 'size'
  | 'background'
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'align-justify'
  | 'list'
  | 'list-ordered'
  | 'emoji'
  | 'image'
  | 'attachment'
  | 'clean'
  | 'format-painter'
  | 'strike'
  | 'blockquote'
  | 'code-block'
  | 'super'
  | 'sub'
  | 'indent-increase'
  | 'indent-decrease'
  | 'direction'
  | 'header'
  | 'font'
  | 'code'
  | 'video'
  | 'transfer'
  | 'close'
  | 'clear-circle';

interface IconProps {
  name: IconName;
  className?: string;
}

/** All icons share a 24x24 grid, 2px stroke and the same 3..21 optical bounds. */
const PATHS: Record<IconName, React.ReactNode> = {
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  bold: <path d="M6 12h9a4 4 0 0 1 0 8H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />,
  italic: (
    <>
      <path d="M19 4h-9M14 20H5" />
      <path d="M15 4 9 20" />
    </>
  ),
  underline: (
    <>
      <path d="M6 4v6a6 6 0 0 0 12 0V4" />
      <path d="M4 20h16" />
    </>
  ),
  color: (
    <>
      <path d="m15 5 4 4" />
      <path d="M4 20l3.5-.8L19 7.7a2.1 2.1 0 0 0-3-3L4.5 16.2 4 20Z" />
    </>
  ),
  size: (
    <>
      <path d="M3 18 8 5l5 13M4.8 13.5h6.4" />
      <path d="M17 10v7M13.5 13.5h7" />
    </>
  ),
  background: (
    <>
      <path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2a2 2 0 0 0 2.8 0L19 11Z" />
      <path d="m5 2 5 5M2 13h15" />
      <path d="M22 20a2 2 0 1 1-4 0c0-1.6 2-4 2-4s2 2.4 2 4Z" />
    </>
  ),
  'align-left': <path d="M3 6h18M3 12h12M3 18h18" />,
  'align-center': <path d="M3 6h18M6 12h12M3 18h18" />,
  'align-right': <path d="M3 6h18M9 12h12M3 18h18" />,
  'align-justify': <path d="M3 6h18M3 12h18M3 18h18" />,
  list: (
    <>
      <path d="M9 6h12M9 12h12M9 18h12" />
      <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  'list-ordered': (
    <>
      <path d="M10 6h11M10 12h11M10 18h11" />
      <path d="M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
    </>
  ),
  emoji: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <circle cx="9" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </>
  ),
  attachment: <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />,
  clean: (
    <>
      <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
      <path d="M22 21H7M5 11l9 9" />
    </>
  ),
  'format-painter': (
    <>
      <path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z" />
      <path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7M14.5 17.5 4.5 15" />
    </>
  ),
  strike: <path d="M16 4H9a3 3 0 0 0-2.83 4M14 12a4 4 0 0 1 0 8H6M4 12h16" />,
  blockquote: <path d="M9 7H4v6h4c0 3-1 4-3 5M20 7h-5v6h4c0 3-1 4-3 5" />,
  'code-block': (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m9 10-2 2 2 2M15 10l2 2-2 2M13 9l-2 6" />
    </>
  ),
  super: <path d="M4 19 10 5l6 14M5.5 14h9M16 5h5M18.5 2.5v5" />,
  sub: <path d="M4 15 10 5l6 10M5.5 11h9M16 19h5M18.5 16.5v5" />,
  'indent-increase': <path d="M21 12H11M21 18H11M21 6H11M3 8l4 4-4 4" />,
  'indent-decrease': <path d="M21 12H11M21 18H11M21 6H11M7 8l-4 4 4 4" />,
  direction: <path d="M4 6h16M4 12h11M4 18h16M16 9l3 3-3 3" />,
  header: <path d="M4 5v14M12 5v14M4 12h8M16 7h4M18 7v12" />,
  font: <path d="M3 19 9 5l6 14M5 14h8M15 19h6M18 12v7" />,
  code: <path d="m9 8-4 4 4 4M15 8l4 4-4 4M13 6l-2 12" />,
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10 5-3v10l-5-3z" />
    </>
  ),
  transfer: <path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  'clear-circle': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
};

/** Crisp inline SVG icons — no external icon-font dependency. */
export const Icon = React.memo(function Icon({ name, className }: IconProps) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
});
