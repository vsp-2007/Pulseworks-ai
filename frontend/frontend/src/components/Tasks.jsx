import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { z } from "zod";
import api from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

const taskSchema = z.object({
    title: z.string().trim().min(3, "Title must be 3-120 characters.").max(120),
    description: z.string().max(2000, "Description must be at most 2,000 characters."),
    status: z.enum(["To Do", "In Progress", "Done"]),
    priority: z.enum(["Low", "Medium", "High"]),
    dueDate: z.string(),
    owner: z.string().min(1),
});

const initialValues = {
    title: "",
    description: "",
    status: "To Do",
    priority: "Medium",
    dueDate: "",
    owner: "",
};

const MAX_TASK_UPLOAD_FILES = 5;
const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const statusLabels = {
    "To Do": "To do",
    "In Progress": "In progress",
    Done: "Done",
};

const statusStyles = {
    "To Do": "bg-slate-100 text-slate-700",
    "In Progress": "bg-blue-100 text-[#2C5282]",
    Done: "bg-green-100 text-[#2F855A]",
};

const priorityStyles = {
    Low: "bg-slate-100 text-slate-700",
    Medium: "bg-amber-100 text-[#8A5A13]",
    High: "bg-red-100 text-[#9B2C2C]",
};

const sampleTasks = [
    { title: "Prepare Q4 product update", description: "Collect launch metrics and draft the update for the leadership review.", status: "In Progress", priority: "High" },
    { title: "Review onboarding feedback", description: "Group the latest customer feedback and identify recurring friction points.", status: "To Do", priority: "Medium" },
    { title: "Update API documentation", description: "Document the new task filters and add request examples.", status: "To Do", priority: "Low" },
    { title: "Approve design handoff", description: "Check the final dashboard states and send notes to engineering.", status: "Done", priority: "Medium" },
    { title: "Plan team retro", description: "Prepare a short agenda and gather topics from the team.", status: "In Progress", priority: "Low" },
    { title: "Audit workspace permissions", description: "Verify that workspace roles have the expected access.", status: "To Do", priority: "High" },
];

const safeMessage = (error) => error.response?.data?.message || "Could not complete the request. Please try again.";

const Tasks = () => {
    const { user } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [requestError, setRequestError] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [saving, setSaving] = useState(false);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [loadingSamples, setLoadingSamples] = useState(false);
    const [newTaskAttachments, setNewTaskAttachments] = useState([]);
    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(taskSchema),
        defaultValues: { ...initialValues, owner: user?.name || "" },
    });

    useEffect(() => {
        let isMounted = true;
        api.get("/tasks", { params: { page: 1, limit: 50 } })
            .then((response) => {
                if (isMounted) setTasks(response.data);
            })
            .catch((error) => {
                if (isMounted) setRequestError(safeMessage(error));
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });
        return () => { isMounted = false; };
    }, []);

    const visibleTasks = useMemo(() => tasks.filter((task) => {
        const matchesStatus = statusFilter === "all" || task.status === statusFilter;
        const searchText = search.trim().toLowerCase();
        const matchesSearch = !searchText ||
            task.title.toLowerCase().includes(searchText) ||
            task.description.toLowerCase().includes(searchText);
        return matchesStatus && matchesSearch;
    }), [tasks, statusFilter, search]);

    const submitTask = async (values) => {
        setRequestError("");
        if (newTaskAttachments.length > MAX_TASK_UPLOAD_FILES) {
            setRequestError(`Choose no more than ${MAX_TASK_UPLOAD_FILES} images.`);
            return;
        }
        if (newTaskAttachments.some((file) => file.size > MAX_ATTACHMENT_SIZE)) {
            setRequestError("Each image must be 5 MB or smaller.");
            return;
        }
        if (newTaskAttachments.some((file) => !ALLOWED_ATTACHMENT_TYPES.includes(file.type))) {
            setRequestError("Choose JPEG, PNG, WebP, or GIF images.");
            return;
        }
        setSaving(true);
        let postSaveError = "";
        const details = {
            ...values,
            dueDate: values.dueDate || null,
            owner: user.name,
        };
        try {
            const response = await api.post("/tasks", details);
            let createdTask = response.data;
            if (newTaskAttachments.length) {
                const formData = new FormData();
                newTaskAttachments.forEach((file) => formData.append("attachments", file));
                try {
                    const uploadResponse = await api.post(
                        `/tasks/${createdTask._id}/attachments`,
                        formData,
                        { timeout: 120000 }
                    );
                    createdTask = uploadResponse.data;
                } catch (attachmentError) {
                    postSaveError = `Task created, but image upload failed: ${safeMessage(attachmentError)}`;
                }
            }
            setTasks((currentTasks) => [createdTask, ...currentTasks]);
            reset({ ...initialValues, owner: user.name });
            setNewTaskAttachments([]);
            setShowCreateForm(false);
            if (postSaveError) setRequestError(postSaveError);
        } catch (error) {
            setRequestError(safeMessage(error));
        } finally {
            setSaving(false);
        }
    };

    const removeTask = async (taskId) => {
        setRequestError("");
        try {
            await api.delete(`/tasks/${taskId}`);
            setTasks((currentTasks) => currentTasks.filter((task) => task._id !== taskId));
        } catch (error) {
            setRequestError(safeMessage(error));
        }
    };

    const loadSampleTasks = async () => {
        setRequestError("");
        setLoadingSamples(true);
        const createdTasks = [];
        let failedCount = 0;
        try {
            for (const sampleTask of sampleTasks) {
                try {
                    const response = await api.post("/tasks", { ...sampleTask, owner: user.name });
                    createdTasks.push(response.data);
                } catch {
                    failedCount += 1;
                }
            }
            if (createdTasks.length) {
                setTasks((currentTasks) => [...createdTasks, ...currentTasks]);
            }
            if (failedCount) {
                setRequestError(`${createdTasks.length} sample tasks added; ${failedCount} could not be created. Please try again.`);
            }
        } finally {
            setLoadingSamples(false);
        }
    };

    return (
        <section>
            <div className="mb-4 flex items-end justify-between gap-3 border-b border-[#CBD5E1] pb-3">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#B7791F]">Workspace</p>
                    <h2 className="mt-1 text-xl font-bold text-[#1F3A5F]">Tasks dashboard</h2>
                </div>
                <div className="flex items-center gap-2">
                    <span className="hidden rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-slate-600 sm:inline">
                        {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
                    </span>
                    <button
                        type="button"
                        aria-expanded={showCreateForm}
                        aria-controls="create-task-form"
                        onClick={() => {
                            if (showCreateForm) {
                                setNewTaskAttachments([]);
                                setShowCreateForm(false);
                            } else {
                                setShowCreateForm(true);
                            }
                        }}
                        className="inline-flex h-9 items-center gap-2 rounded-md bg-[#1F3A5F] px-3 text-sm font-semibold text-white hover:bg-[#294c78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8963E]"
                    >
                        <span aria-hidden="true" className="text-lg leading-none">{showCreateForm ? "−" : "+"}</span>
                        {showCreateForm ? "Close" : "Add task"}
                    </button>
                </div>
            </div>

            {requestError && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-[#9B2C2C]" role="alert">{requestError}</p>}

            {showCreateForm && <form id="create-task-form" onSubmit={handleSubmit(submitTask)} className="mb-4 grid gap-3 rounded-lg border border-[#C5CEDB] bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
                    <div className="border-b border-slate-100 pb-3">
                        <h3 className="text-sm font-bold text-[#1F3A5F]">New task</h3>
                    </div>
                    <div>
                        <label htmlFor="title" className="mb-1 block text-sm font-medium">Title</label>
                        <input id="title" maxLength={120} {...register("title")} aria-describedby={errors.title ? "title-error" : undefined} className="w-full rounded-md border border-[#C5CEDB] px-3 py-2 focus:outline-2 focus:outline-[#C8963E]" placeholder="e.g. Prepare project proposal" />
                        {errors.title && <p id="title-error" className="mt-1 text-sm text-[#9B2C2C]" role="alert">{errors.title.message}</p>}
                    </div>
                    <div>
                        <label htmlFor="description" className="mb-1 block text-sm font-medium">Description</label>
                        <textarea id="description" rows={3} maxLength={2000} {...register("description")} className="w-full rounded-md border border-[#C5CEDB] px-3 py-2 focus:outline-2 focus:outline-[#C8963E]" placeholder="Add context or next steps" />
                        {errors.description && <p className="mt-1 text-sm text-[#9B2C2C]" role="alert">{errors.description.message}</p>}
                    </div>
                    <div>
                        <label htmlFor="task-attachments" className="mb-1 block text-sm font-medium">Attachments <span className="font-normal text-slate-500">(optional)</span></label>
                        <input
                            id="task-attachments"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            multiple
                            onChange={(event) => {
                                setNewTaskAttachments(Array.from(event.target.files || []));
                                setRequestError("");
                            }}
                            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium"
                        />
                        <p className="mt-1 text-xs text-slate-500">Up to 5 images, 5 MB each. They’ll upload after the task is created.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="status" className="mb-1 block text-sm font-medium">Status</label>
                            <select id="status" {...register("status")} className="w-full rounded-md border border-[#C5CEDB] bg-white px-3 py-2 focus:outline-2 focus:outline-[#C8963E]">
                                <option value="To Do">To do</option>
                                <option value="In Progress">In progress</option>
                                <option value="Done">Done</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="priority" className="mb-1 block text-sm font-medium">Priority</label>
                            <select id="priority" {...register("priority")} className="w-full rounded-md border border-[#C5CEDB] bg-white px-3 py-2 focus:outline-2 focus:outline-[#C8963E]">
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="dueDate" className="mb-1 block text-sm font-medium">Due date <span className="font-normal text-slate-500">(optional)</span></label>
                        <input id="dueDate" type="date" {...register("dueDate")} className="w-full rounded-md border border-[#C5CEDB] px-3 py-2 focus:outline-2 focus:outline-[#C8963E]" />
                    </div>
                    <div className="flex items-end gap-2">
                        <button disabled={saving} type="submit" className="rounded-md bg-[#1F3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#294c78] disabled:opacity-60">
                            {saving ? "Saving..." : "Add task"}
                        </button>
                    </div>
                </form>}

                <div className="min-w-0">
                    <div className="mb-3 flex flex-col gap-2 rounded-lg border border-[#C5CEDB] bg-white p-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter tasks by status">
                            {["all", "To Do", "In Progress", "Done"].map((status) => {
                                const label = status === "all" ? "All" : statusLabels[status];
                                const isActive = statusFilter === status;
                                return (
                                    <button
                                        key={status}
                                        type="button"
                                        aria-pressed={isActive}
                                        onClick={() => setStatusFilter(status)}
                                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${isActive ? "bg-[#1F3A5F] text-white" : "text-slate-600 hover:bg-slate-100"}`}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                        <label className="flex-1">
                            <span className="sr-only">Search tasks</span>
                            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks..." className="h-8 w-full rounded-md border border-[#C5CEDB] px-2.5 text-xs focus:outline-2 focus:outline-[#C8963E] lg:max-w-64" />
                        </label>
                    </div>
                    {loading ? (
                        <p className="rounded-xl border border-[#C5CEDB] bg-white p-8 text-center text-slate-500">Loading tasks...</p>
                    ) : visibleTasks.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#C5CEDB] bg-white p-10 text-center">
                            <h3 className="font-semibold text-[#1F3A5F]">{tasks.length ? "No matching tasks" : "No tasks yet"}</h3>
                            <p className="mt-2 text-sm text-slate-500">{tasks.length ? "Try a different search or status." : "Create your first task using the form."}</p>
                            {tasks.length === 0 ? (
                                <button type="button" onClick={loadSampleTasks} disabled={loadingSamples} className="mt-4 rounded-md border border-[#1F3A5F] px-3 py-2 text-sm font-semibold text-[#1F3A5F] hover:bg-slate-50 disabled:opacity-60">
                                    {loadingSamples ? "Adding examples..." : "Load 6 sample tasks"}
                                </button>
                            ) : (
                                <button type="button" onClick={() => { setSearch(""); setStatusFilter("all"); }} className="mt-4 rounded-md border border-[#C5CEDB] px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                    Clear filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid gap-3 md:grid-cols-3">
                            {visibleTasks.map((task) => (
                                <article key={task._id} className="rounded-lg border border-[#C5CEDB] bg-white p-3 shadow-sm">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <Link to={`/tasks/${task._id}`} className="wrap-break-word text-base font-semibold text-[#1F3A5F] hover:underline">{task.title}</Link>
                                            <p className="mt-2 line-clamp-3 min-h-5 wrap-break-word text-sm text-slate-600">{task.description || "No description provided."}</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[task.status]}`}>{statusLabels[task.status]}</span>
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${priorityStyles[task.priority]}`}>{task.priority} priority</span>
                                    </div>
                                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                                        <span>{task.dueDate ? `Due ${new Date(task.dueDate).toLocaleDateString()}` : "No due date"}</span>
                                        <span>By {task.owner}</span>
                                    </div>
                                    <div className="mt-3 flex gap-2">
                                        <Link to={`/tasks/${task._id}`} state={{ edit: true }} className="rounded-md border border-[#C5CEDB] px-3 py-1.5 text-xs font-medium text-[#1F3A5F] hover:bg-slate-50">Edit</Link>
                                        <button type="button" onClick={() => removeTask(task._id)} className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-[#9B2C2C] hover:bg-red-50">Delete</button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
        </section>
    );
};

export default Tasks;
