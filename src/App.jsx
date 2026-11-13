import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import MapView from "./pages/mapa";
import ListView from "./pages/ListView";
import DeviceDetail from "./pages/DeviceDetail";
import RiskAnalysisDashboard from "./pages/RiskAnalysisDashboard";

// React Router reutiliza la misma instancia de DeviceDetail cuando solo
// cambia :id (misma ruta) — forzamos un remount por dispositivo con `key`
// para que su estado local (modo edición, formulario de reporte abierto)
// nunca arrastre datos del dispositivo anterior.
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
            <Route path="/" element={<MapView />} />
            <Route path="/lista" element={<ListView />} />
            <Route path="/riesgos" element={<RiskAnalysisDashboard />} />
            <Route path="/dispositivo/:id" element={<DeviceDetailRoute />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App
