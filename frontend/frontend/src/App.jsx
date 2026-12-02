import { useState } from "react";
import { Outlet, useNavigate } from "react-router";
import Sidebar from "./components/Sidebar.jsx";
import { useAuth } from "./context/AuthContext.jsx";

const App = () => {
    const { user, logout } = useAuth();
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleLogout = async () => {
        setError("");
        try {
            await logout();
            navigate("/login");
        } catch {
            setError("Could not end your session. Please try again.");
        }
    };

    return (
        <div className="min-h-screen bg-[#EDF2F7] text-[#222222]">
            <header className="h-[64px] border-b border-[#172C46] bg-[#1F3A5F] px-5 text-white sm:px-8">
                <div className="mx-auto flex h-full max-w-[1500px] items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="grid h-8 w-8 place-items-center rounded-md border border-[#D9B96E] text-xs font-bold text-[#F3D58A]">PW</div>
                        <div>
                            <h1 className="text-sm font-bold leading-tight">PulseWorks AI</h1>
                            <p className="text-[11px] text-slate-300">Team workspace</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="hidden rounded-full bg-white/10 px-3 py-1.5 text-xs text-slate-100 sm:inline">{user?.name}</span>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="h-8 rounded-md border border-white/30 px-3 text-xs font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#C8963E]"
                        >
                            Log out
                        </button>
                    </div>
                </div>
            </header>
            <div className="mx-auto flex max-w-[1500px] gap-5 px-4 py-5 sm:px-8">
                <Sidebar role={user?.role} />
                <main className="min-w-0 flex-1">
                    {error && <p className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-[#9B2C2C]" role="alert">{error}</p>}
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default App;
