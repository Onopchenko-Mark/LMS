type CourseShellProps = {
  title?: string;
  nav: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
};

// The frame of every course tab in both views: the course title, the tab nav, the page and an
// optional right column. Nothing here depends on the tab, so switching tabs never moves it.
// The title stops short of the site navigation, which floats top right on large screens.
const CourseShell = ({ title, nav, aside, children }: CourseShellProps) => (
  <div className="p-page flex flex-col gap-10">
    <h2 className="lg:max-w-[calc(74vw-5rem)]">{title}</h2>
    <main
      className={`grid w-full grid-cols-[minmax(0,1fr)] gap-8 lg:items-start ${
        aside ? "lg:grid-cols-[13rem_minmax(0,1fr)_16rem]" : "lg:grid-cols-[13rem_minmax(0,1fr)]"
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
  <nav className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 py-2 max-lg:[&>*]:w-auto max-lg:[&>*]:shrink-0 lg:sticky lg:top-8 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:py-0">
    {children}
  </nav>
);
