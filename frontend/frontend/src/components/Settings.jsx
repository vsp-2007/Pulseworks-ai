import { useAuth } from "../context/AuthContext.jsx";

const Settings = () => {
    const { user } = useAuth();

    return (
        <section>
            <p className="text-sm font-medium text-[#B7791F]">Workspace preferences</p>
            <h2 className="mt-1 text-3xl font-bold text-[#1F3A5F]">Settings</h2>
            <div className="mt-6 max-w-2xl rounded-xl border border-[#C5CEDB] bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-[#1F3A5F]">Your profile</h3>
                <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div><dt className="text-xs uppercase tracking-wide text-slate-500">Name</dt><dd className="mt-1 font-medium">{user?.name}</dd></div>
                    <div><dt className="text-xs uppercase tracking-wide text-slate-500">Email</dt><dd className="mt-1 break-all font-medium">{user?.email}</dd></div>
                    <div><dt className="text-xs uppercase tracking-wide text-slate-500">Role</dt><dd className="mt-1 font-medium capitalize">{user?.role}</dd></div>
                    <div><dt className="text-xs uppercase tracking-wide text-slate-500">Workspace ID</dt><dd className="mt-1 break-all font-mono text-sm">{user?.workspaceId}</dd></div>
                </dl>
                <p className="mt-6 border-t border-slate-100 pt-4 text-sm text-slate-600">
                    Passwords are stored as bcrypt hashes. Your session is held in an HttpOnly cookie and is not available to browser JavaScript.
                </p>
            </div>
        </section>
    );
};

export default Settings;
