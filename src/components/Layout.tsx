import { Link, Outlet } from 'react-router-dom';

export function Layout() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-emerald-400">DART</span>
            <span className="text-xl font-light text-slate-300">Insight AI</span>
          </Link>
          <p className="hidden text-xs text-slate-500 sm:block">
            공시 · 재무 · AI 분석
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-600">
        데이터 출처: 금융감독원 전자공시시스템(Open DART)
      </footer>
    </div>
  );
}
