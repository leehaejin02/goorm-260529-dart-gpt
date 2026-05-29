import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LoadingSpinner } from './components/LoadingSpinner';
import { HomePage } from './pages/HomePage';

const CompanyPage = lazy(() =>
  import('./pages/CompanyPage').then((m) => ({ default: m.CompanyPage })),
);

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route
          path="company/:corpCode"
          element={
            <Suspense fallback={<LoadingSpinner />}>
              <CompanyPage />
            </Suspense>
          }
        />
      </Route>
    </Routes>
  );
}
