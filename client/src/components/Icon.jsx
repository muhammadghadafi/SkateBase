/**
 * Icon — inline SVG icon collection. No external icon library dependency.
 * Usage: <Icon name="menu" className="w-5 h-5" />
 */
export default function Icon({ name, className = '', ...props }) {
  const svg = (viewBox, inner) => (
    <svg
      className={`h-5 w-5 ${className}`}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );

  const icons = {
    menu: svg('0 0 24 24', `<line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />`),
    x: svg('0 0 24 24', `<line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />`),
    search: svg('0 0 24 24', `<circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />`),
    filter: svg('0 0 24 24', `<polygon points="22 3 2 3 10 12.46 10 19 14 19 14 12.46 22 3" />`),
    mapPin: svg('0 0 24 24', `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" />`),
    user: svg('0 0 24 24', `<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />`),
    logOut: svg('0 0 24 24', `<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />`),
    heart: svg('0 0 24 24', `<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3.05 1.32-3.5 3v-1.8A5.5 5.5 0 0 0 2 8c0 2.3 1.5 4.5 3 5.5l7 7Z" />`),
    star: svg('0 0 24 24', `<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />`),
    play: svg('0 0 24 24', `<polygon points="5 3 19 12 5 21 5 3" />`),
    link: svg('0 0 24 24', `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.73" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.73" />`),
    clock: svg('0 0 24 24', `<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />`),
    trendingUp: svg('0 0 24 24', `<polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />`),
    chevronLeft: svg('0 0 24 24', `<line x1="15" y1="18" x2="9" y2="12" /><line x1="15" y1="6" x2="9" y2="12" />`),
    chevronRight: svg('0 0 24 24', `<line x1="9" y1="18" x2="15" y2="12" /><line x1="9" y1="6" x2="15" y2="12" />`),
    more: svg('0 0 24 24', `<circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />`),
    send: svg('0 0 24 24', `<line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />`),
  };

  const icon = icons[name];
  if (!icon) return null;
  return icon;
}