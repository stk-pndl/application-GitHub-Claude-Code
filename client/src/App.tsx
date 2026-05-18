import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Mixes from "./pages/Mixes";
import Orders from "./pages/Orders";
import Projects from "./pages/Projects";
import Schedule from "./pages/Schedule";
import Trucks from "./pages/Trucks";

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-slate-500">
        Loading…
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Schedule />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/mixes" element={<Mixes />} />
        <Route path="/trucks" element={<Trucks />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
