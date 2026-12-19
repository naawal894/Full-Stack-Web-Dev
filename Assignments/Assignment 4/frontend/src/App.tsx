import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import RequestDetailPage from './pages/RequestDetailPage';

export default function App() {
  const { auth } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={auth ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={auth ? <DashboardPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/requests/:id"
        element={
          auth ? <RequestDetailPage /> : <Navigate to="/login" replace />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
