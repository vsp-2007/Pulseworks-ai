import { NavLink } from "react-router";

const links = [
    { to: "/workspace", label: "Workspaces" },
    { to: "/tasks", label: "Tasks" },
    { to: "/analytics", label: "Analytics" },
    { to: "/settings", label: "Settings" },
];

const Sidebar = ({ role }) => (
    <aside className="hidden w-[170px] shrink-0 md:block">
        <nav aria-label="Workspace navigation" className="rounded-lg border border-[#C5CEDB] bg-white p-2 shadow-sm">
            {links.map(({ to, label }) => (
                <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) => `mb-1 block rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C8963E] ${
                        isActive ? "bg-[#E4EBF3] text-[#1F3A5F]" : "text-slate-600 hover:bg-slate-50"
                    }`}
                >
                    {label}
                </NavLink>
            ))}
            {role === "admin" && (
                <div className="mt-3 border-t border-slate-100 px-3 pt-3 text-[11px] font-bold uppercase tracking-wide text-[#B7791F]">
                    Admin
                </div>
            )}
        </nav>
    </aside>
);

export default Sidebar;
