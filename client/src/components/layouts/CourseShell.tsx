type CourseShellProps = {
  title?: string;
  actions?: React.ReactNode; // beside the title, e.g. the instructor's status buttons
  nav: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
};

// The frame of every course tab in both views: the course title (with optional actions), the tab
// nav, the page and an optional right column. Nothing here depends on the tab, so switching tabs
// never moves it.
const CourseShell = ({ title, actions, nav, aside, children }: CourseShellProps) => (
  <div className="p-page flex flex-col gap-6">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <h2 className="min-w-0">{title}</h2>
      {actions}
    </header>
    <main
      className={`grid w-full grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-4 lg:items-start ${
        aside ? "lg:grid-cols-[12rem_minmax(0,1fr)_17rem]" : "lg:grid-cols-[12rem_minmax(0,1fr)]"
      }`}
    >
      {nav}
      <div className="flex min-w-0 flex-col items-start gap-4">{children}</div>
      {aside}
    </main>
  </div>
);

export default CourseShell;

// Course tabs: a row that scrolls sideways on small screens, a sticky column on large ones.
export const CourseNavList = ({ children }: { children: React.ReactNode }) => (
  <nav
    aria-label="Course"
    className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 py-1 max-lg:[&>*]:w-auto max-lg:[&>*]:shrink-0 lg:sticky lg:top-8 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:py-0"
  >
    {children}
  </nav>
);
