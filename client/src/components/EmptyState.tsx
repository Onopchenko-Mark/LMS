// A centered illustration, message and actions for a page or list with nothing in it
const EmptyState = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => (
  <section className="flex max-w-md flex-col items-center gap-6 px-4 text-center">
    <EmptyNest />
    <div className="flex flex-col gap-2">
      <h3>{title}</h3>
      <p className="label text-lms-black-200">{text}</p>
    </div>
    <div className="flex flex-wrap items-center justify-center gap-6">{children}</div>
  </section>
);

// An empty nest, for CourseNest with nothing in it
export const EmptyNest = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 160 110" width="160" height="110" className={className} aria-hidden="true" fill="none" strokeLinecap="round">
    <ellipse cx="80" cy="100" rx="56" ry="5" fill="var(--purple-500)" opacity="0.12" />
    <path d="M20 50 Q 24 94 80 94 Q 136 94 140 50 Z" fill="#dfe3f2" />
    <ellipse cx="80" cy="50" rx="60" ry="14" fill="#c9cee6" />
    <ellipse cx="80" cy="53" rx="46" ry="8" fill="#b3b9dc" />
    <g stroke="var(--purple-500)" strokeWidth="2" opacity="0.55">
      <path d="M25 63 Q 80 86 135 63" />
      <path d="M33 76 Q 80 95 127 76" />
    </g>
    <g stroke="var(--black-200)" strokeWidth="2" opacity="0.45">
      <path d="M30 58 L 48 84" />
      <path d="M60 66 L 72 92" />
      <path d="M102 66 L 92 92" />
      <path d="M130 58 L 112 84" />
    </g>
    <ellipse cx="80" cy="50" rx="60" ry="14" stroke="var(--purple-600)" strokeWidth="2" />
    <g stroke="var(--black-200)" strokeWidth="2">
      <path d="M21 46 L 8 39" />
      <path d="M139 47 L 152 41" />
      <path d="M116 37 L 123 27" />
    </g>
  </svg>
);

export default EmptyState;
