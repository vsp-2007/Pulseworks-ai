import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import api from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import WorkspaceChat from "./WorkspaceChat.jsx";
import WorkspaceManager from "./WorkspaceManager.jsx";

const workspaceSchema = z.object({
    name: z.string().trim().min(2, "Use at least 2 characters.").max(60, "Workspace names can be up to 60 characters."),
});

const getErrorMessage = (error) => error.response?.data?.message || "Could not complete the request. Please try again.";

const Workspace = () => {
    const { user } = useAuth();
    const [workspaces, setWorkspaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [activeChat, setActiveChat] = useState(null);
    const [managedWorkspace, setManagedWorkspace] = useState(null);
    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(workspaceSchema),
        defaultValues: { name: "" },
    });

    useEffect(() => {
        let isMounted = true;
        api.get("/workspace")
            .then((response) => {
                if (isMounted) setWorkspaces(response.data.workspaces);
            })
            .catch((requestError) => {
                if (isMounted) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });
        return () => { isMounted = false; };
    }, []);

    const createWorkspace = async ({ name }) => {
        setError("");
        setSaving(true);
        try {
            const response = await api.post("/workspace", { name });
            setWorkspaces((current) => [response.data.workspace, ...current]);
            reset();
            setShowForm(false);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="space-y-6">
            <header className="flex flex-col gap-4 border-b border-[#CBD5E1] pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B7791F]">PulseWorks / Workspace</p>
                    <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#1F3A5F]">Your workspaces</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                        A shared home for your team’s projects, people, and day-to-day work.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        setShowForm((visible) => !visible);
                        setError("");
                    }}
                    aria-expanded={showForm}
                    aria-controls="create-workspace-form"
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1F3A5F] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#294c78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8963E]"
                >
                    <span aria-hidden="true" className="text-lg leading-none">{showForm ? "−" : "+"}</span>
                    {showForm ? "Close" : "New workspace"}
                </button>
            </header>

            <div className="grid gap-4 sm:grid-cols-3">
                <article className="rounded-xl border border-[#C5CEDB] bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">Workspaces</p>
                    <p className="mt-3 text-3xl font-bold text-[#1F3A5F]">{loading ? "—" : workspaces.length}</p>
                    <p className="mt-1 text-xs text-slate-500">Available to your account</p>
                </article>
                <article className="rounded-xl border border-[#C5CEDB] bg-white p-5 shadow-sm sm:col-span-2">
                    <div className="flex h-full items-center gap-4">
                        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#E4EBF3] text-[#1F3A5F]" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.7">
                                <path d="M4 7.5h6l2 2h8v8.25A1.25 1.25 0 0 1 18.75 19h-13.5A1.25 1.25 0 0 1 4 17.75V7.5Z" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M4 9.5h16" strokeLinecap="round" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="font-semibold text-[#1F3A5F]">One clear place to collaborate</h3>
                            <p className="mt-1 text-sm leading-5 text-slate-600">Create a workspace for a team, client, or project and keep its work organized.</p>
                        </div>
                    </div>
                </article>
            </div>

            {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-[#9B2C2C]" role="alert">{error}</p>}

            {showForm && (
                <form id="create-workspace-form" onSubmit={handleSubmit(createWorkspace)} className="rounded-xl border border-[#C5CEDB] bg-white p-5 shadow-sm">
                    <div className="max-w-xl">
                        <h3 className="text-lg font-semibold text-[#1F3A5F]">Create a workspace</h3>
                        <p className="mt-1 text-sm text-slate-600">Give your workspace a name your team will recognize.</p>
                        <label htmlFor="workspace-name" className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">Workspace name</label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                                id="workspace-name"
                                maxLength={60}
                                placeholder="e.g. Product team"
                                {...register("name")}
                                aria-describedby={errors.name ? "workspace-name-error" : undefined}
                                className="h-10 min-w-0 flex-1 rounded-lg border border-[#C5CEDB] px-3 text-sm focus:outline-2 focus:outline-[#C8963E]"
                            />
                            <button type="submit" disabled={saving} className="h-10 rounded-lg bg-[#1F3A5F] px-4 text-sm font-semibold text-white hover:bg-[#294c78] disabled:cursor-not-allowed disabled:opacity-60">
                                {saving ? "Creating..." : "Create workspace"}
                            </button>
                        </div>
                        {errors.name && <p id="workspace-name-error" className="mt-1.5 text-sm text-[#9B2C2C]" role="alert">{errors.name.message}</p>}
                    </div>
                </form>
            )}

            <div>
                <div className="mb-3 flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-[#1F3A5F]">All workspaces</h3>
                        <p className="mt-0.5 text-sm text-slate-500">Workspaces you created or have access to.</p>
                    </div>
                </div>
                {loading ? (
                    <p className="rounded-xl border border-[#C5CEDB] bg-white p-8 text-center text-sm text-slate-500">Loading workspaces...</p>
                ) : workspaces.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#C5CEDB] bg-white px-6 py-12 text-center">
                        <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#E4EBF3] text-[#1F3A5F]" aria-hidden="true">
                            <span className="text-2xl">＋</span>
                        </div>
                        <h4 className="mt-4 font-semibold text-[#1F3A5F]">Start with your first workspace</h4>
                        <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">Create a dedicated space for a team or project. You can create another one whenever you need it.</p>
                        <button type="button" onClick={() => setShowForm(true)} className="mt-5 rounded-lg border border-[#1F3A5F] px-4 py-2 text-sm font-semibold text-[#1F3A5F] hover:bg-slate-50">
                            Create workspace
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {workspaces.map((workspace, index) => {
                            const initials = workspace.name
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((word) => word[0])
                                .join("")
                                .toUpperCase();
                            const colors = ["bg-[#E4EBF3] text-[#1F3A5F]", "bg-[#F7EEDC] text-[#8A5A13]", "bg-[#E5F2ED] text-[#2F6B54]"];
                            return (
                                <article key={workspace._id} className="rounded-xl border border-[#C5CEDB] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className={`grid size-11 shrink-0 place-items-center rounded-xl text-sm font-bold ${colors[index % colors.length]}`} aria-hidden="true">{initials}</div>
                                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${workspace.role === "admin" ? "bg-[#F7EEDC] text-[#8A5A13]" : "bg-slate-100 text-slate-600"}`}>
                                            {workspace.role === "admin" ? "Admin" : "Member"}
                                        </span>
                                    </div>
                                    <h4 className="mt-5 break-words text-lg font-bold text-[#1F3A5F]">{workspace.name}</h4>
                                    <p className="mt-1 text-sm text-slate-500">{workspace.memberCount} {workspace.memberCount === 1 ? "member" : "members"}</p>
                                    <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                                        <span className="grid size-6 place-items-center rounded-full bg-[#1F3A5F] text-[10px] font-bold text-white" aria-hidden="true">
                                            {(user?.name || "U").slice(0, 1).toUpperCase()}
                                        </span>
                                        <span>Workspace member</span>
                                    </div>
                                    <div className="mt-4 grid grid-cols-2 gap-2">
                                        <button type="button" onClick={() => setManagedWorkspace(workspace)} className="h-9 rounded-lg border border-[#C5CEDB] text-sm font-semibold text-[#1F3A5F] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#C8963E]">
                                            Manage
                                        </button>
                                        <button type="button" onClick={() => setActiveChat(workspace)} className="h-9 rounded-lg bg-[#1F3A5F] text-sm font-semibold text-white hover:bg-[#294c78] focus-visible:outline-2 focus-visible:outline-[#C8963E]">
                                            Live chat
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
            {activeChat && <WorkspaceChat workspace={activeChat} onClose={() => setActiveChat(null)} />}
            {managedWorkspace && (
                <WorkspaceManager
                    workspace={managedWorkspace}
                    onClose={() => setManagedWorkspace(null)}
                    onUpdated={(updatedWorkspace) => {
                        setWorkspaces((current) => current.map((item) => item._id === updatedWorkspace._id ? updatedWorkspace : item));
                        setManagedWorkspace(updatedWorkspace);
                    }}
                    onDeleted={(workspaceId) => {
                        setWorkspaces((current) => current.filter((item) => item._id !== workspaceId));
                        setManagedWorkspace(null);
                    }}
                    onLeft={(workspaceId) => {
                        setWorkspaces((current) => current.filter((item) => item._id !== workspaceId));
                        setManagedWorkspace(null);
                    }}
                />
            )}
        </section>
    );
};

export default Workspace;
