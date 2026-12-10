import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import api from "../api/client.js";

const getTaskEditValues = (task) => ({
    title: task.title,
    description: task.description || "",
    owner: task.owner,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
});

const TaskDetails = () => {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const [task, setTask] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [summary, setSummary] = useState(null);
    const [summarizing, setSummarizing] = useState(false);
    const [summaryError, setSummaryError] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [manuallyEditing, setManuallyEditing] = useState(false);
    const [editValues, setEditValues] = useState(null);
    const [savingTask, setSavingTask] = useState(false);
    const [editError, setEditError] = useState("");
    const [removingAttachmentId, setRemovingAttachmentId] = useState(null);
    const [customPrompt, setCustomPrompt] = useState("");

    useEffect(() => {
        let isMounted = true;
        api.get(`/tasks/${id}`)
            .then((response) => {
                if (isMounted) setTask(response.data);
            })
            .catch((requestError) => {
                if (isMounted) setError(requestError.response?.data?.message || "Could not load this task.");
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });
        return () => { isMounted = false; };
    }, [id]);

    if (loading) {
        return <p className="rounded-xl border border-[#C5CEDB] bg-white p-8 text-slate-500">Loading task...</p>;
    }

    if (error || !task) {
        return (
            <section className="rounded-xl border border-[#C5CEDB] bg-white p-6">
                <p className="text-[#9B2C2C]" role="alert">{error || "Task not found."}</p>
                <Link to="/tasks" className="mt-4 inline-block font-medium text-[#1F3A5F] underline">Back to tasks</Link>
            </section>
        );
    }

    const isEditing = manuallyEditing || Boolean(location.state?.edit);
    const formValues = editValues ?? getTaskEditValues(task);

    const uploadAttachments = async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const files = form.elements.attachments.files;
        if (!files.length) return;

        const formData = new FormData();
        Array.from(files).forEach((file) => formData.append("attachments", file));
        setUploading(true);
        setUploadError("");
        try {
            const response = await api.post(`/tasks/${id}/attachments`, formData, { timeout: 120000 });
            setTask(response.data);
            form.reset();
        } catch (requestError) {
            setUploadError(requestError.response?.data?.message || "Could not upload these images.");
        } finally {
            setUploading(false);
        }
    };

    const startEditing = () => {
        setEditValues(getTaskEditValues(task));
        setEditError("");
        setManuallyEditing(true);
    };

    const updateEditValue = (field, value) => {
        setEditValues((currentValues) => ({
            ...(currentValues ?? getTaskEditValues(task)),
            [field]: value,
        }));
    };

    const cancelEditing = () => {
        setEditValues(null);
        setManuallyEditing(false);
        if (location.state?.edit) {
            navigate(location.pathname, { replace: true, state: null });
        }
    };

    const saveTask = async (event) => {
        event.preventDefault();
        setSavingTask(true);
        setEditError("");
        try {
            const response = await api.put(`/tasks/${id}`, {
                ...formValues,
                dueDate: formValues.dueDate || null,
            });
            setTask(response.data);
            setSummary(null);
            cancelEditing();
        } catch (requestError) {
            setEditError(requestError.response?.data?.message || "Could not save this task.");
        } finally {
            setSavingTask(false);
        }
    };

    const removeAttachment = async (attachment) => {
        if (!window.confirm(`Remove "${attachment.originalName}" from this task?`)) return;

        setRemovingAttachmentId(attachment._id);
        setUploadError("");
        try {
            const response = await api.delete(`/tasks/${id}/attachments/${attachment._id}`);
            setTask(response.data);
        } catch (requestError) {
            setUploadError(requestError.response?.data?.message || "Could not remove this image.");
        } finally {
            setRemovingAttachmentId(null);
        }
    };

    const summarizeTask = async () => {
        setSummarizing(true);
        setSummaryError(null);
        setSummary(null);
        try {
            const response = await api.post(`/ai/analyse/${id}`, {
                customPrompt: customPrompt.trim(),
            });
            setSummary({ taskId: id, result: response.data.result });
        } catch (requestError) {
            setSummaryError({
                taskId: id,
                message: requestError.response?.data?.message || "Could not summarize this task.",
            });
        } finally {
            setSummarizing(false);
        }
    };

    return (
        <>
            <article className="rounded-xl border border-[#C5CEDB] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                    <Link to="/tasks" className="text-sm font-medium text-[#1F3A5F] underline">← Back to tasks</Link>
                    {!isEditing && (
                        <div className="flex flex-col items-end gap-2">
                            <button type="button" onClick={startEditing} className="rounded-md border border-[#C5CEDB] px-3 py-1.5 text-sm font-medium text-[#1F3A5F] hover:bg-slate-50">
                                Edit task
                            </button>
                            <button
                                type="button"
                                onClick={summarizeTask}
                                disabled={summarizing}
                                className="rounded-md bg-[#1F3A5F] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#162b47] disabled:opacity-60"
                            >
                                {summarizing ? "Summarizing..." : "Summarize task"}
                            </button>
                            <div className="mt-2 w-full max-w-md text-left">
                                <label htmlFor="custom-ai-prompt" className="mb-1 block text-xs font-medium text-slate-600">
                                    Custom prompt (optional)
                                </label>
                                <textarea
                                    id="custom-ai-prompt"
                                    value={customPrompt}
                                    onChange={(event) => setCustomPrompt(event.target.value)}
                                    rows={3}
                                    maxLength={2000}
                                    placeholder="Leave empty to use the default task summary prompt"
                                    className="w-full rounded-md border border-[#C5CEDB] px-3 py-2 text-sm text-slate-700"
                                />
                            </div>
                            {summaryError?.taskId === id && <p className="max-w-64 text-right text-sm text-[#9B2C2C]" role="alert">{summaryError.message}</p>}
                        </div>
                    )}
                </div>
                {isEditing ? (
                    <form onSubmit={saveTask} className="mt-6 grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label htmlFor="edit-title" className="mb-1 block text-sm font-medium">Title</label>
                            <input
                                id="edit-title"
                                name="title"
                                value={formValues.title}
                                onChange={(event) => updateEditValue("title", event.target.value)}
                                minLength={3}
                                maxLength={120}
                                required
                                className="w-full rounded-md border border-[#C5CEDB] px-3 py-2"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label htmlFor="edit-description" className="mb-1 block text-sm font-medium">Description</label>
                            <textarea
                                id="edit-description"
                                name="description"
                                value={formValues.description}
                                onChange={(event) => updateEditValue("description", event.target.value)}
                                maxLength={2000}
                                rows={4}
                                className="w-full rounded-md border border-[#C5CEDB] px-3 py-2"
                            />
                        </div>
                        <div>
                            <label htmlFor="edit-owner" className="mb-1 block text-sm font-medium">Owner</label>
                            <input
                                id="edit-owner"
                                name="owner"
                                value={formValues.owner}
                                onChange={(event) => updateEditValue("owner", event.target.value)}
                                required
                                className="w-full rounded-md border border-[#C5CEDB] px-3 py-2"
                            />
                        </div>
                        <div>
                            <label htmlFor="edit-due-date" className="mb-1 block text-sm font-medium">Due date</label>
                            <input
                                id="edit-due-date"
                                name="dueDate"
                                type="date"
                                value={formValues.dueDate}
                                onChange={(event) => updateEditValue("dueDate", event.target.value)}
                                className="w-full rounded-md border border-[#C5CEDB] px-3 py-2"
                            />
                        </div>
                        <div>
                            <label htmlFor="edit-status" className="mb-1 block text-sm font-medium">Status</label>
                            <select
                                id="edit-status"
                                name="status"
                                value={formValues.status}
                                onChange={(event) => updateEditValue("status", event.target.value)}
                                className="w-full rounded-md border border-[#C5CEDB] bg-white px-3 py-2"
                            >
                                <option value="To Do">To do</option>
                                <option value="In Progress">In progress</option>
                                <option value="Done">Done</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="edit-priority" className="mb-1 block text-sm font-medium">Priority</label>
                            <select
                                id="edit-priority"
                                name="priority"
                                value={formValues.priority}
                                onChange={(event) => updateEditValue("priority", event.target.value)}
                                className="w-full rounded-md border border-[#C5CEDB] bg-white px-3 py-2"
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                            </select>
                        </div>
                        {editError && <p className="text-sm text-[#9B2C2C] sm:col-span-2" role="alert">{editError}</p>}
                        <div className="flex gap-2 sm:col-span-2">
                            <button type="submit" disabled={savingTask} className="rounded-md bg-[#1F3A5F] px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
                                {savingTask ? "Saving..." : "Save changes"}
                            </button>
                            <button type="button" onClick={cancelEditing} disabled={savingTask} className="rounded-md border border-[#C5CEDB] px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60">
                                Cancel
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <p className="mt-6 text-sm font-medium text-[#B7791F]">{task.priority} priority · {task.status}</p>
                        <h2 className="mt-2 warp-break-words text-3xl font-bold text-[#1F3A5F]">{task.title}</h2>
                        <p className="mt-5 whitespace-pre-wrap warp-break-words text-slate-700">{task.description || "No description provided."}</p>
                        <dl className="mt-8 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                            <div><dt className="text-xs uppercase tracking-wide text-slate-500">Owner</dt><dd className="mt-1 font-medium">{task.owner}</dd></div>
                            <div><dt className="text-xs uppercase tracking-wide text-slate-500">Due date</dt><dd className="mt-1 font-medium">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Not set"}</dd></div>
                            <div><dt className="text-xs uppercase tracking-wide text-slate-500">Created</dt><dd className="mt-1 font-medium">{new Date(task.createdAt).toLocaleDateString()}</dd></div>
                        </dl>
                    </>
                )}
                <section className="mt-8 border-t border-slate-100 pt-5">
                    <h3 className="text-lg font-semibold text-[#1F3A5F]">Attachments</h3>
                    <form onSubmit={uploadAttachments} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <input
                            type="file"
                            name="attachments"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            multiple
                            required
                            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium"
                        />
                        <button
                            type="submit"
                            disabled={uploading}
                            className="shrink-0 rounded-md bg-[#1F3A5F] px-4 py-2 text-sm font-medium text-white hover:bg-[#162b47] disabled:opacity-60"
                        >
                            {uploading ? "Uploading..." : "Upload images"}
                        </button>
                    </form>
                    <p className="mt-2 text-xs text-slate-500">Up to 5 images per upload, 5 MB each, and 20 per task. JPEG, PNG, WebP, or GIF.</p>
                    {uploadError && <p className="mt-2 text-sm text-[#9B2C2C]" role="alert">{uploadError}</p>}
                    {task.attachments?.length > 0 && (
                        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {task.attachments.map((attachment) => (
                                <div key={attachment._id} className="overflow-hidden rounded-lg border border-[#C5CEDB]">
                                    <a href={attachment.url} target="_blank" rel="noreferrer">
                                        <img src={attachment.url} alt={attachment.originalName} loading="lazy" className="h-36 w-full object-cover" />
                                        <span className="block truncate px-2 py-1.5 text-xs text-slate-600">{attachment.originalName}</span>
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => removeAttachment(attachment)}
                                        disabled={removingAttachmentId !== null}
                                        className="w-full border-t border-[#C5CEDB] px-2 py-1.5 text-xs font-medium text-[#9B2C2C] hover:bg-red-50 disabled:opacity-60"
                                    >
                                        {removingAttachmentId === attachment._id ? "Removing..." : "Remove"}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </article>
            {summary?.taskId === id && summary.result && (
                <article className="mt-4 rounded-xl border border-[#C5CEDB] bg-white p-6 shadow-sm" aria-live="polite">
                    <h3 className="text-lg font-semibold text-[#1F3A5F]">Task summary</h3>
                    <p className="mt-3 whitespace-pre-wrap text-slate-700">{summary.result}</p>
                </article>
            )}
        </>
    );
};

export default TaskDetails;
