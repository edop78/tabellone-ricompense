import { useCallback, useEffect, useState } from "react";
import { AdminPage } from "./pages/AdminPage.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { PublicBoardPage } from "./pages/PublicBoardPage.tsx";

export function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
      setPathname(nextPath);
    }
  }, []);

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return <AdminPage onNavigate={navigate} />;
  }

  const publicMatch = /^\/v\/([A-Za-z0-9_-]+)\/?$/.exec(pathname);
  if (publicMatch) {
    return <PublicBoardPage token={publicMatch[1]} onNavigate={navigate} />;
  }

  return <HomePage onNavigate={navigate} />;
}
