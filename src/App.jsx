import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ConfirmProvider, ToastProvider } from './components/Overlay.jsx';
import MainLayout from './components/MainLayout.jsx';
import { Seal } from './components/Brand.jsx';
import { PageSkeleton } from './components/Skeletons.jsx';
import useAutoLogout from './hooks/useAutoLogout.js';

// pages are discovered at build time, so Phase 2 pages plug in automatically
const modules = import.meta.glob('./pages/*.jsx');
const page = (name) => lazy(modules[`./pages/${name}.jsx`] || modules['./pages/NotFound.jsx']);

const Login = page('Login');
const Register = page('Register');
const Forgot = page('Forgot');
const Rules = page('Rules');
const Banned = page('Banned');
const NotFound = page('NotFound');
const Home = page('Home');
const Search = page('Search');
const Write = page('Write');
const Wall = page('Wall');
const Settings = page('Settings');

function Splash() {
  return (
    <div className="splash">
      <Seal size={76} className="pulse" />
    </div>
  );
}

function AuthOnly() {
  const { user } = useAuth();
  const loc = useLocation();
  if (user) return <Navigate to={loc.state?.from || '/'} replace />;
  return <Outlet />;
}

function RequireAuth() {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (user.rulesAccepted !== '1') return <Rules />;
  return <Outlet />;
}

function Root() {
  const { ready, user } = useAuth();
  useAutoLogout();

  if (!ready) return <Splash />;
  if (user?.status === 'total banned') {
    return (
      <Suspense fallback={<Splash />}>
        <Banned />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route element={<AuthOnly />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot" element={<Forgot />} />
        </Route>
        <Route element={<MainLayout />}>
          <Route path="/rules" element={<Rules />} />
          <Route element={<RequireAuth />}>
            <Route index element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/write" element={<Write />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/u/:weiId" element={<Wall />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <BrowserRouter>
              <Root />
            </BrowserRouter>
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </SettingsProvider>
  );
}
