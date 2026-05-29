import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchCompanies } from '../api/companyApi';
import type { CompanySearchResult } from '../types/company';

export function SearchBar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CompanySearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const companies = await searchCompanies(query);
        setResults(companies);
        setOpen(companies.length > 0);
        setHighlight(0);
      } catch {
        setResults([]);
        setOpen(false);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const select = useCallback(
    (item: CompanySearchResult) => {
      setQuery(item.corpName);
      setOpen(false);
      navigate(`/company/${item.corpCode}`);
    },
    [navigate],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => (h + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      select(results[highlight]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full max-w-xl">
      <div className="relative">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="기업명을 검색하세요 (예: 삼성전자)"
          className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 pl-11 text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          aria-label="기업 검색"
          autoComplete="off"
        />
        <svg
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        {loading && (
          <span className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
        )}
      </div>
      {open && results.length > 0 && (
        <ul
          className="absolute z-50 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-slate-700 bg-slate-900 shadow-xl"
          role="listbox"
        >
          {results.map((item, i) => (
            <li key={item.corpCode} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                className={`flex w-full items-center justify-between px-4 py-3 text-left transition-colors ${
                  i === highlight ? 'bg-slate-800 text-emerald-300' : 'text-slate-200 hover:bg-slate-800'
                }`}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => select(item)}
              >
                <span className="font-medium">{item.corpName}</span>
                {item.stockCode && (
                  <span className="text-xs text-slate-500">{item.stockCode}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
