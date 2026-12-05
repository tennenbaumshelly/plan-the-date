import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useSearchParams } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { WeddingProvider, useWedding } from '@/lib/WeddingContext';
import WeddingSelector from '@/components/wedding/WeddingSelector';
import Layout from './components/Layout';
import Login, { SetNewPassword } from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import GuestManagement from './pages/GuestManagement.jsx';
import Budget from './pages/Budget.jsx';
import Vendors from './pages/Vendors.jsx';
import Tasks from './pages/Tasks.jsx';
import Assistant from './pages/Assistant.jsx';
import Setup from './pages/Setup.jsx';
import CalendarPage from './pages/Calendar.jsx';
import Messaging from './pages/Messaging.jsx';
import Seating from './pages/Seating.jsx';
import SystemAdmin from './pages/SystemAdmin.jsx';
import Events from './pages/Events.jsx';

const Spinner = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
  </div>
);

function AfterLogin() {
  const [params] = useSearchParams();
  const next = params.get('next');
  return <Navigate to={next && next.startsWith('/') && !next.startsWith('//') ? next : '/Dashboard'} replace />;
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isAuthenticated, isPasswordRecovery } = useAuth();
  const { isLoading: isLoadingWedding, weddingState } = useWedding();

  if (isLoadingAuth) return <Spinner />;
  if (isPasswordRecovery) return <SetNewPassword />;

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  if (isLoadingWedding) return <Spinner />;
  if (weddingState === 'select') return <WeddingSelector />;

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/Dashboard" replace />} />
      <Route path="/login" element={<AfterLogin />} />
      <Route element={<Layout />}>
        <Route path="/Dashboard" element={<Dashboard />} />
        <Route path="/GuestManagement" element={<GuestManagement />} />
        <Route path="/Budget" element={<Budget />} />
        <Route path="/Vendors" element={<Vendors />} />
        <Route path="/Tasks" element={<Tasks />} />
        <Route path="/Assistant" element={<Assistant />} />
        <Route path="/Setup" element={<Setup />} />
        <Route path="/Calendar" element={<CalendarPage />} />
        <Route path="/Messaging" element={<Messaging />} />
        <Route path="/Seating" element={<Seating />} />
        <Route path="/Events" element={<Events />} />
      </Route>
      <Route path="/SystemAdmin" element={<SystemAdmin />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <WeddingProvider>
          <Router>
            <AuthenticatedApp />
          </Router>
        </WeddingProvider>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
