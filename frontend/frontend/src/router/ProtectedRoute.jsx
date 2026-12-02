import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

const ProtectedRoute = () => {
    const { loading, error } = useAuth();
    const isAuthenticated = localStorage.getItem("token");

    if (loading) {
        return <main className="grid min-h-screen place-items-center bg-[#F3F6FA] text-[#1F3A5F]">Loading workspace...</main>;
    }
    if (error) {
        return <main className="grid min-h-screen place-items-center bg-[#F3F6FA] p-4 text-center text-[#9B2C2C]" role="alert">{error}</main>;
    }
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    return <Outlet />;
};

export default ProtectedRoute;