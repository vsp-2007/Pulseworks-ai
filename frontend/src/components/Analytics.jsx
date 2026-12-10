import { useEffect, useState } from "react";
import api from "../api/client.js";

const statusNames = [
    ["To Do", "To do", "border-slate-300"],
    ["In Progress", "In progress", "border-blue-300"],
    ["Done", "Done", "border-green-300"],
];
const priorityNames = [
    ["Low", "Low", "text-slate-700"],
    ["Medium", "Medium", "text-[#B7791F]"],
    ["High", "High", "text-[#9B2C2C]"],
];

const Analytics = () => {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;
        api.get("/tasks/stats")
            .then((response) => {
                if (isMounted) setStats(response.data);
            })
            .catch((requestError) => {
                if (isMounted) setError(requestError.response?.data?.message || "Could not load analytics.");
            });
        return () => { isMounted = false; };
    }, []);

    const total = stats ? Object.values(stats.byStatus).reduce((sum, count) => sum + count, 0) : 0;

    return (
        <section>
            <p className="text-sm font-medium text-[#B7791F]">Workspace overview</p>
            <h2 className="mt-1 text-3xl font-bold text-[#1F3A5F]">Analytics</h2>
            <p className="mt-1 text-sm text-slate-600">A quick view of your tasks by status and priority.</p>
            {error && <p className="mt-5 rounded-md bg-red-50 p-3 text-sm text-[#9B2C2C]" role="alert">{error}</p>}
            {!stats && !error ? (
                <p className="mt-6 rounded-xl border border-[#C5CEDB] bg-white p-8 text-slate-500">Loading analytics...</p>
            ) : stats && (
                <>
                    <div className="mt-6 rounded-xl border border-[#C5CEDB] bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">Total tasks</p>
                        <p className="mt-2 text-4xl font-bold text-[#1F3A5F]">{total}</p>
                    </div>
                    <div className="mt-5 grid gap-4 sm:grid-cols-3">
                        {statusNames.map(([key, label, border]) => (
                            <article key={key} className={`rounded-xl border-l-4 ${border} border border-[#C5CEDB] bg-white p-5 shadow-sm`}>
                                <h3 className="font-semibold text-[#1F3A5F]">{label}</h3>
                                <p className="mt-3 text-3xl font-bold">{stats.byStatus[key] || 0}</p>
                            </article>
                        ))}
                    </div>
                    <div className="mt-8">
                        <h3 className="text-lg font-semibold text-[#1F3A5F]">By priority</h3>
                        <div className="mt-3 grid gap-4 sm:grid-cols-3">
                            {priorityNames.map(([key, label, color]) => (
                                <article key={key} className="rounded-xl border border-[#C5CEDB] bg-white p-5 shadow-sm">
                                    <h4 className={`font-semibold ${color}`}>{label}</h4>
                                    <p className="mt-3 text-2xl font-bold">{stats.byPriority[key] || 0}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
};

export default Analytics;
