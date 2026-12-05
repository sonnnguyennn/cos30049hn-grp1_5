"use client";

import SideNav from "../ui/dashboard/sidenav";
import { createTheme, ThemeProvider } from "@mui/material/styles";

const theme = createTheme({
  typography: { fontFamily: "var(--font-inter), Arial, sans-serif" },
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <div className="flex min-h-screen flex-col md:h-screen md:flex-row md:overflow-hidden">
        <SideNav />
        <div className="page-content min-w-0 grow px-4 py-5 md:overflow-y-auto md:px-6 md:py-7 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </div>
      </div>
    </ThemeProvider>
  );
}
