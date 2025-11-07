import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { NextUIProvider } from '@nextui-org/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Inicio from './pages/Inicio';
import Muestra from './pages/Muestra';
import FichaPaciente from './pages/FichaPaciente';
import Estadistica from './pages/Estadistica';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando...</div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando...</div>
      </div>
    );
  }

  return !isAuthenticated ? <>{children}</> : <Navigate to="/inicio" replace />;
}

function App() {
  return (
    <NextUIProvider>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } />
            <Route path="/register" element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            } />
            <Route path="/forgot-password" element={
              <PublicRoute>
                <ForgotPassword />
              </PublicRoute>
            } />
            <Route path="/reset-password" element={
              <PublicRoute>
                <ResetPassword />
              </PublicRoute>
            } />
            <Route path="/" element={
              <ProtectedRoute>
                <Navigate to="/inicio" replace />
              </ProtectedRoute>
            } />
            <Route path="/inicio" element={
              <ProtectedRoute>
                <Inicio />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/muestra" element={
              <ProtectedRoute>
                <Muestra />
              </ProtectedRoute>
            } />
            <Route path="/estadistica" element={
              <ProtectedRoute>
                <Estadistica />
              </ProtectedRoute>
            } />
            <Route path="/ficha-paciente/:id" element={
              <ProtectedRoute>
                <FichaPaciente />
              </ProtectedRoute>
            } />
          </Routes>
        </Router>
      </AuthProvider>
    </NextUIProvider>
  );
}

export default App;

