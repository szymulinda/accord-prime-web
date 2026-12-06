import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-5 text-atb-black">
      <div className="w-full max-w-lg text-center">
        <h1 className="mb-3 text-4xl font-bold tracking-tight">404</h1>
        <p className="mb-8 text-lg text-black/60">Nie znaleziono strony</p>
        <nav className="mb-8 grid gap-3 text-left" aria-label="Usługi ATB-BUD">
          <a className="rounded border border-black/10 px-4 py-3 font-semibold hover:bg-atb-soft/20" href="/nadzor-inwestorski-opole">
            Nadzór inwestorski Opole
          </a>
          <a className="rounded border border-black/10 px-4 py-3 font-semibold hover:bg-atb-soft/20" href="/roboty-budowlane-opole">
            Roboty budowlane Opole
          </a>
          <a className="rounded border border-black/10 px-4 py-3 font-semibold hover:bg-atb-soft/20" href="/kosztorysy-budowlane-opole">
            Kosztorysy budowlane Opole
          </a>
        </nav>
        <a className="inline-flex min-h-12 items-center justify-center rounded bg-atb-green px-5 font-bold text-white" href="tel:+48605680745">
          tel. 605 680 745
        </a>
        <div className="mt-6">
          <a className="font-semibold text-atb-green underline" href="/">
            Strona główna
          </a>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
