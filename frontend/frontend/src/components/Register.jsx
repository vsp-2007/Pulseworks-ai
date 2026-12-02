import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { useAuth } from "../context/AuthContext.jsx";

const registerSchema = z.object({
    name: z.string().trim().min(2, "Name must have at least 2 characters.").max(60),
    email: z.string().email("Enter a valid email address."),
    password: z.string()
        .min(8, "Use at least 8 characters.")
        .regex(/[a-z]/, "Include a lowercase letter.")
        .regex(/[A-Z]/, "Include an uppercase letter.")
        .regex(/[0-9]/, "Include a number.")
        .regex(/[^A-Za-z0-9]/, "Include a symbol."),
    workspaceName: z.string().trim().min(2, "Workspace name must have at least 2 characters.").max(80),
});

const Register = () => {
    const { register: createAccount } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(registerSchema),
    });

    const onSubmit = async (values) => {
        setError("");
        setSubmitting(true);
        try {
            await createAccount(values);
            navigate("/tasks");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to create your workspace. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="grid min-h-screen place-items-center bg-[#F3F6FA] p-4">
            <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-md space-y-4 rounded-xl border border-[#C5CEDB] bg-white p-7 shadow-sm">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B7791F]">PulseWorks AI</p>
                    <h1 className="mt-2 text-2xl font-bold text-[#1F3A5F]">Create your workspace</h1>
                    <p className="mt-1 text-sm text-slate-600">Your account will be the workspace administrator.</p>
                </div>
                {[
                    ["name", "Your name", "text"],
                    ["email", "Email", "email"],
                    ["workspaceName", "Workspace name", "text"],
                    ["password", "Password", "password"],
                ].map(([field, label, type]) => (
                    <div key={field}>
                        <label htmlFor={field} className="mb-1 block text-sm font-medium">{label}</label>
                        <input id={field} type={type} autoComplete={field === "password" ? "new-password" : field === "email" ? "email" : "name"} {...register(field)} aria-describedby={errors[field] ? `${field}-error` : undefined} className="w-full rounded-md border border-[#C5CEDB] px-3 py-2 focus:outline-2 focus:outline-[#C8963E]" />
                        {errors[field] && <p id={`${field}-error`} className="mt-1 text-sm text-[#9B2C2C]" role="alert">{errors[field].message}</p>}
                    </div>
                ))}
                {error && <p className="rounded-md bg-red-50 p-3 text-sm text-[#9B2C2C]" role="alert">{error}</p>}
                <button disabled={submitting} type="submit" className="w-full rounded-md bg-[#1F3A5F] px-4 py-2.5 font-semibold text-white hover:bg-[#294c78] disabled:cursor-not-allowed disabled:opacity-60">
                    {submitting ? "Creating..." : "Create workspace"}
                </button>
                <p className="text-center text-sm text-slate-600">Already registered? <Link to="/login" className="font-semibold text-[#1F3A5F] underline">Sign in</Link></p>
            </form>
        </main>
    );
};

export default Register;
