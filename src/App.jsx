import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import { theme } from "./config/theme";

// ─── Code Splitting: lazy-load de rutas secundarias ────────────
const MapView = lazy(() => import("./pages/mapa"));
const ListView = lazy(() => import("./pages/ListView"));
const DeviceDetail = lazy(() => import("./pages/DeviceDetail"));
const RiskAnalysisDashboard = lazy(() => import("./pages/RiskAnalysisDashboard"));
const PersonalDashboard = lazy(() => import("./pages/PersonalDashboard"));
const TareasDashboard = lazy(() => import("./pages/TareasDashboard"));

// Fallback visual mientras se carga un chunk
function PageLoader() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 40,
        fontFamily: theme.fontFamily,
        color: theme.textSecondary,
      }}
    >
      Cargando…
    </div>
  );
}

// React Router reutiliza la misma instancia de DeviceDetail cuando solo
// cambia :id (misma ruta) — forzamos un remount por dispositivo con `key`
// para que su estado local nunca arrastre datos del anterior.
function DeviceDetailRoute() {
  const { id } = useParams();
  return <DeviceDetail key={id} />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Suspense fallback={<PageLoader />}><MapView /></Suspense>} />
            <Route path="/lista" element={<Suspense fallback={<PageLoader />}><ListView /></Suspense>} />
            <Route path="/riesgos" element={<Suspense fallback={<PageLoader />}><RiskAnalysisDashboard /></Suspense>} />
            <Route path="/tareas" element={<Suspense fallback={<PageLoader />}><TareasDashboard /></Suspense>} />
            <Route
              path="/personal"
              element={
                <AdminRoute>
                  <Suspense fallback={<PageLoader />}><PersonalDashboard /></Suspense>
                </AdminRoute>
              }
            />
            <Route path="/dispositivo/:id" element={<Suspense fallback={<PageLoader />}><DeviceDetailRoute /></Suspense>} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App
