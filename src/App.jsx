import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';

// Cada área carrega sob demanda (com o próprio CSS). Os links entre áreas são <a href> comuns
// (recarregam a página), então o CSS de uma área nunca se mistura com o de outra.
const Site = lazy(() => import('./pages/Site/Site.jsx'));
const AppAluno = lazy(() => import('./pages/AppAluno/AppAluno.jsx'));
const Admin = lazy(() => import('./pages/Admin/Admin.jsx'));
const Privacidade = lazy(() => import('./pages/Privacidade/Privacidade.jsx'));

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Site />} />
        <Route path="/app/*" element={<AppAluno />} />
        <Route path="/admin/*" element={<Admin />} />
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="*" element={<Site />} />
      </Routes>
    </Suspense>
  );
}
