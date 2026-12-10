import { useState } from "react";
import api from "../api/client.js";

const getErrorMessage = (error) => error.response?.data?.message || "Could not complete the request. Please try again.";

const WorkspaceManager = ({ workspace, onClose, onUpdated, onDeleted, onLeft }) => {
    const [name, setName] = useState(workspace.name);
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const isAdmin = workspace.role === "admin";

    const saveName = async (event) => {
        event.preventDefault();
        setBusy("rename");
        setError("");
        setNotice("");
        try {
            const response = await api.patch(`/workspace/${workspace._id}`, { name });
            onUpdated(response.data.workspace);
            setNotice("Workspace name updated.");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy("");
        }
    };

    const inviteMember = async (event) => {
        event.preventDefault();
        setBusy("invite");
        setError("");
        setNotice("");
        try {
            const response = await api.post(`/workspace/${workspace._id}/invites`, { email });
            const updated = {
                ...workspace,
                members: [...(workspace.members || []), response.data.member],
                memberCount: (workspace.memberCount || 0) + 1,
            };
            onUpdated(updated);
            setEmail("");
            setNotice("Member added to the workspace.");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy("");
        }
    };

    const removeMember = async (member) => {
        setBusy(member.id);
        setError("");
        setNotice("");
        try {
            await api.delete(`/workspace/${workspace._id}/members/${member.id}`);
            const updated = {
                ...workspace,
                members: workspace.members.filter((current) => current.id !== member.id),
                memberCount: Math.max(0, (workspace.memberCount || 1) - 1),
            };
            onUpdated(updated);
            setNotice(`${member.name} was removed from the workspace.`);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy("");
        }
    };

    const deleteWorkspace = async () => {
        if (!window.confirm(`Delete “${workspace.name}” and remove all of its members? This cannot be undone.`)) return;
        setBusy("delete");
        setError("");
        try {
            await api.delete(`/workspace/${workspace._id}`);
            onDeleted(workspace._id);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
            setBusy("");
        }
    };

    const leaveWorkspace = async () => {
        if (!window.confirm(`Leave “${workspace.name}”? You will need another workspace admin to invite you again.`)) return;
        setBusy("leave");
        setError("");
        try {
            await api.delete(`/workspace/${workspace._id}/leave`);
            onLeft(workspace._id);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
            setBusy("");
        }
    };

    return (
        <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/45 p-3 sm:p-6" onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) onClose();
        }}>
            <section role="dialog" aria-modal="true" aria-labelledby="workspace-manager-title" className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#C5CEDB] bg-white shadow-2xl">
                <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B7791F]">Workspace settings</p>
                        <h2 id="workspace-manager-title" className="mt-1 truncate text-lg font-bold text-[#1F3A5F]">{workspace.name}</h2>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close workspace settings" className="grid size-9 shrink-0 place-items-center rounded-lg text-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-[#C8963E]">
                        ×
                    </button>
                </header>

                <div className="space-y-6 p-5">
                    {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-[#9B2C2C]" role="alert">{error}</p>}
                    {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}

                    {isAdmin && (
                        <>
                            <form onSubmit={saveName} className="rounded-xl border border-[#E1E7EF] p-4">
                                <h3 className="font-semibold text-[#1F3A5F]">Workspace name</h3>
                                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                    <input
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        maxLength={60}
                                        minLength={2}
                                        required
                                        aria-label="Workspace name"
                                        className="h-10 min-w-0 flex-1 rounded-lg border border-[#C5CEDB] px-3 text-sm focus:outline-2 focus:outline-[#C8963E]"
                                    />
                                    <button type="submit" disabled={busy !== "" || name.trim() === workspace.name} className="h-10 rounded-lg bg-[#1F3A5F] px-4 text-sm font-semibold text-white hover:bg-[#294c78] disabled:cursor-not-allowed disabled:opacity-50">
                                        {busy === "rename" ? "Saving..." : "Save name"}
                                    </button>
                                </div>
                            </form>

                            <form onSubmit={inviteMember} className="rounded-xl border border-[#E1E7EF] p-4">
                                <h3 className="font-semibold text-[#1F3A5F]">Invite a member</h3>
                                <p className="mt-1 text-sm text-slate-500">Add someone with an existing PulseWorks account by email.</p>
                                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                        required
                                        autoComplete="email"
                                        placeholder="teammate@example.com"
                                        aria-label="Member email address"
                                        className="h-10 min-w-0 flex-1 rounded-lg border border-[#C5CEDB] px-3 text-sm focus:outline-2 focus:outline-[#C8963E]"
                                    />
                                    <button type="submit" disabled={busy !== ""} className="h-10 rounded-lg border border-[#1F3A5F] px-4 text-sm font-semibold text-[#1F3A5F] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
                                        {busy === "invite" ? "Adding..." : "Add member"}
                                    </button>
                                </div>
                            </form>
                        </>
                    )}

                    <div>
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <div>
                                <h3 className="font-semibold text-[#1F3A5F]">Members</h3>
                                <p className="mt-0.5 text-xs text-slate-500">{workspace.memberCount || 0} in this workspace</p>
                            </div>
                        </div>
                        <ul className="divide-y divide-slate-100 rounded-xl border border-[#E1E7EF]">
                            {(workspace.members || []).map((member) => (
                                <li key={member.id} className="flex items-center justify-between gap-3 p-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-800">{member.name}</p>
                                        <p className="truncate text-xs text-slate-500">{member.email}</p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${member.role === "admin" ? "bg-[#F7EEDC] text-[#8A5A13]" : "bg-slate-100 text-slate-600"}`}>
                                            {member.role === "admin" ? "Admin" : "Member"}
                                        </span>
                                        {isAdmin && member.role !== "admin" && (
                                            <button type="button" disabled={busy !== ""} onClick={() => removeMember(member)} className="rounded-md px-2 py-1 text-xs font-medium text-[#9B2C2C] hover:bg-red-50 disabled:opacity-50">
                                                {busy === member.id ? "Removing..." : "Remove"}
                                            </button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {isAdmin ? (
                        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                            <p className="text-xs leading-5 text-slate-500">Deleting removes this workspace and its memberships.</p>
                            <button type="button" disabled={busy !== ""} onClick={deleteWorkspace} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-[#9B2C2C] hover:bg-red-50 disabled:opacity-50">
                                {busy === "delete" ? "Deleting..." : "Delete workspace"}
                            </button>
                        </div>
                    ) : (
                        <div className="border-t border-slate-100 pt-4 text-right">
                            <button type="button" disabled={busy !== ""} onClick={leaveWorkspace} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-[#9B2C2C] hover:bg-red-50 disabled:opacity-50">
                                {busy === "leave" ? "Leaving..." : "Leave workspace"}
                            </button>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default WorkspaceManager;
