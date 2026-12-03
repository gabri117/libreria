import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SessionProvider } from './context/SessionContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import { POSPage } from './pages/POSPage';
import { DashboardPage } from './pages/DashboardPage';
import { SalesHistoryPage } from './pages/SalesHistoryPage';
import { CashHistoryPage } from './pages/CashHistoryPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { InventoryAdjustmentsPage } from './pages/InventoryAdjustmentsPage';
import { AuditLogPage } from './pages/AuditLogPage';
import InventoryPage from './pages/InventoryPage';
import ClientsPage from './pages/ClientsPage';
import CatalogsPage from './pages/CatalogsPage';
import UsersPage from './pages/UsersPage';
import LoginPage from './pages/LoginPage';
import { ProtectedRoute } from './components/ProtectedRoute';

import Layout from './components/Layout';

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <SessionProvider>
            <CartProvider>
              {/* Configuración global de notificaciones */}
              <Toaster
                position="bottom-right"
                toastOptions={{
                  style: {
                    background: '#0b1526',
                    color: '#f8fafc',
                    border: '1px solid #1e2d4a',
                    borderRadius: '0.75rem',
                  },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#fff',
                  },
                },
                error: {
                  duration: 4000,
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />

            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute children={<Layout />} />} >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/ventas" element={<SalesHistoryPage />} />
                <Route path="/caja" element={<CashHistoryPage />} />
                <Route path="/pos" element={<POSPage />} />
                <Route
                  path="/inventario"
                  element={
                    <ProtectedRoute requiredRole="Administrador">
                      <InventoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/clientes" element={<ClientsPage />} />
                <Route
                  path="/catalogos"
                  element={
                    <ProtectedRoute requiredRole="Administrador">
                      <CatalogsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Rutas de Administrador */}
                <Route
                  path="/compras"
                  element={
                    <ProtectedRoute requiredRole="Administrador">
                      <PurchasesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ajustes"
                  element={
                    <ProtectedRoute requiredRole="Administrador">
                      <InventoryAdjustmentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/usuarios"
                  element={
                    <ProtectedRoute requiredRole="Administrador">
                      <UsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/auditoria"
                  element={
                    <ProtectedRoute requiredRole="Administrador">
                      <AuditLogPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Redirección por defecto */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
        </SessionProvider>
      </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
