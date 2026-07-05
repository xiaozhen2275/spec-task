import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { ConsoleReporter, NOOP_REPORTER, type Reporter } from './reporter';

const ReporterContext = createContext<Reporter>(NOOP_REPORTER);

export function ReporterProvider({
  reporter,
  children,
}: {
  reporter?: Reporter;
  children: ReactNode;
}) {
  const value = useMemo(() => reporter ?? new ConsoleReporter(), [reporter]);
  return <ReporterContext.Provider value={value}>{children}</ReporterContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReporter(): Reporter {
  return useContext(ReporterContext);
}
