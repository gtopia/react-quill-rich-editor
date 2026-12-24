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
  | 'video'
  | 'transfer'
  | 'close'
  | 'clear-circle';

interface IconProps {
  name: IconName;
  className?: string;
}

const PATHS: Record<IconName, React.ReactNode> = {
  link: (
    <>
      <path d="M9.8 6.2 7.6 8.4a2.8 2.8 0 0 0 4 4l2.2-2.2" />
      <path d="M6.2 9.8 8.4 7.6a2.8 2.8 0 0 0-4-4L2.2 5.8" />
    </>
  ),
  bold: <path d="M4.5 3h4a2.6 2.6 0 0 1 0 5.2h-4zm0 5.2h4.5a2.9 2.9 0 0 1 0 5.8H4.5z" />,
  italic: (
    <>
      <path d="M6.5 3h5M4.5 13h5" />
      <path d="M9.8 3 6.2 13" />
    </>
  ),
  underline: (
    <>
      <path d="M4 3v5.5a4 4 0 0 0 8 0V3" />
      <path d="M3 14h10" />
    </>
  ),
  color: (
    <>
      <path d="M3 11.5 8.5 6l3 3-5.5 5.5z" />
      <path d="m7.5 5.5 3-3 3.5 3.5-3 3" />
      <path d="M6 13.5h8" />
    </>
  ),
  size: (
    <>
      <path d="M3 12.5 6.5 3.5 10 12.5" />
      <path d="M4.2 9.8h4.6" />
      <path d="M11 12.5h2.5M12.25 11.25v2.5" />
    </>
  ),
  background: (
    <>
      <rect x="2.5" y="3.5" width="11" height="9" rx="1.5" />
      <path d="M4.5 9.5 7.5 6.5l2.5 2.5 1.5-1.5 1.5 1.5" />
      <path d="M5 14.5h7" />
    </>
  ),
  'align-left': <path d="M2.5 4h11M2.5 7.3h7M2.5 10.6h11M2.5 13.9h7" />,
  'align-center': <path d="M2.5 4h11M4.5 7.3h7M2.5 10.6h11M4.5 13.9h7" />,
  'align-right': <path d="M2.5 4h11M6.5 7.3h7M2.5 10.6h11M6.5 13.9h7" />,
  'align-justify': <path d="M2.5 4h11M2.5 7.3h11M2.5 10.6h11M2.5 13.9h11" />,
  list: (
    <>
      <path d="M5.5 4h8M5.5 8h8M5.5 12h8" />
      <circle cx="2.8" cy="4" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="2.8" cy="8" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="2.8" cy="12" r="0.8" fill="currentColor" stroke="none" />
    </>
  ),
  'list-ordered': (
    <>
      <path d="M6 4h7.5M6 8h7.5M6 12h7.5" />
      <path d="M2.4 3.2h1.2v2.4M2.2 9.2h1.6l-1.6 2.1h1.7" />
    </>
  ),
  emoji: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M5.8 9.6a2.8 2.8 0 0 0 4.4 0" />
      <circle cx="6.1" cy="6.5" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="9.9" cy="6.5" r="0.7" fill="currentColor" stroke="none" />
    </>
  ),
  image: (
    <>
      <rect x="2.5" y="3" width="11" height="10" rx="1.5" />
      <circle cx="6" cy="6.3" r="1.1" />
      <path d="m3.5 11.5 3.2-3 2.4 2.2 2.1-2 1.8 1.8" />
    </>
  ),
  attachment: <path d="M11.6 6.6 6.9 11.3a2.1 2.1 0 0 1-3-3l5.4-5.4a3 3 0 0 1 4.2 4.2l-5.4 5.4a3.9 3.9 0 0 1-5.5-5.5l5.1-5.1" />,
  clean: (
    <>
      <path d="M4 3.5h8" />
      <path d="m6.2 3.5-2.5 8.5h8.6l-1.3-4.5" />
      <path d="m9.5 10.5 3.5 3.5m0-3.5-3.5 3.5" />
    </>
  ),
  'format-painter': (
    <>
      <path d="M6 3h6v3.5H6z" />
      <path d="M8 6.5v2h3.5L10 13.5H7l-.4-5" />
      <path d="M12.5 8.5h1.2v2h-1.2" />
    </>
  ),
  strike: <path d="M2.5 8h11M4.8 5.2A2.4 2.4 0 0 1 7.2 4h1.6a2.4 2.4 0 0 1 2.2 1.4M4.3 10.6a2.6 2.6 0 0 0 2.5 1.6h2.4a2.4 2.4 0 0 0 2.3-1.7" />,
  blockquote: <path d="M3 4h4v4.5H5.2c-.1 1.6.4 2.6 1.8 3.2M9 4h4v4.5h-1.8c-.1 1.6.4 2.6 1.8 3.2" />,
  'code-block': (
    <>
      <rect x="2.5" y="3" width="11" height="10" rx="1.5" />
      <path d="m6 6.5-1.5 1.5L6 9.5M10 6.5l1.5 1.5L10 9.5M8.7 5.8 7.3 10.2" />
    </>
  ),
  super: <path d="M4 12.5 7 4l3 8.5M4.8 10h4.4M11 4.5h2.5M12.25 3.25v2.5" />,
  sub: <path d="M4 9.5 7 3l3 6.5M4.8 7.5h4.4M11 12.5h2.5M12.25 11.25v2.5" />,
  'indent-increase': <path d="M6 4h7.5M6 8h7.5M2.5 12h11M2.5 4.5 5 6.5 2.5 8.5" />,
  'indent-decrease': <path d="M6 4h7.5M6 8h7.5M2.5 12h11M5 4.5 2.5 6.5 5 8.5" />,
  direction: <path d="M3 4.5h10M3 8h7M3 11.5h10M11 9.5l2 2-2 2" />,
  video: (
    <>
      <rect x="2.5" y="4" width="8" height="8" rx="1.5" />
      <path d="m10.5 7 3-1.8v5.6l-3-1.8z" />
    </>
  ),
  transfer: <path d="M3 6h8m0 0-2.2-2.2M11 6l-2.2 2.2M13 10H5m0 0 2.2-2.2M5 10l2.2 2.2" />,
  close: <path d="m4 4 8 8M12 4l-8 8" />,
  'clear-circle': (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="m5.8 5.8 4.4 4.4M10.2 5.8l-4.4 4.4" />
    </>
  ),
};

/** Crisp inline SVG icons — no external icon-font dependency. */
export const Icon = React.memo(function Icon({ name, className }: IconProps) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
});
