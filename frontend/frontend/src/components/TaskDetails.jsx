import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import api from "../api/client.js";

const TaskDetails = () => {
    const { id } = useParams();
    const [task, setTask] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;
        api.get(`/tasks/${id}`)
            .then((response) => {
                if (isMounted) setTask(response.data.task);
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

    return (
        <article className="rounded-xl border border-[#C5CEDB] bg-white p-6 shadow-sm">
            <Link to="/tasks" className="text-sm font-medium text-[#1F3A5F] underline">← Back to tasks</Link>
            <p className="mt-6 text-sm font-medium capitalize text-[#B7791F]">{task.priority} priority · {task.status.replace("_", " ")}</p>
            <h2 className="mt-2 break-words text-3xl font-bold text-[#1F3A5F]">{task.title}</h2>
            <p className="mt-5 whitespace-pre-wrap break-words text-slate-700">{task.description || "No description provided."}</p>
            <dl className="mt-8 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div><dt className="text-xs uppercase tracking-wide text-slate-500">Owner</dt><dd className="mt-1 font-medium">{task.owner}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-slate-500">Due date</dt><dd className="mt-1 font-medium">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Not set"}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-slate-500">Created</dt><dd className="mt-1 font-medium">{new Date(task.createdAt).toLocaleDateString()}</dd></div>
            </dl>
        </article>
    );
};

export default TaskDetails;
