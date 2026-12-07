import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { useAuth } from "../context/AuthContext.jsx";

const loginSchema = z.object({
    email: z.string().email("Enter a valid email address."),
    password: z.string().min(1, "Enter your password."),
});

const Login = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (values) => {
        setError("");
        setSubmitting(true);
        try {
            await login(values);
            navigate("/workspace");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to log in. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="grid min-h-screen place-items-center bg-[#EDF2F7] p-4">
            <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-[360px] space-y-4 rounded-lg border border-[#C5CEDB] bg-white p-6 shadow-md">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B7791F]">PulseWorks AI</p>
                    <h1 className="mt-2 text-xl font-bold text-[#1F3A5F]">Welcome back</h1>
                    <p className="mt-1 text-xs text-slate-600">Sign in to your secure workspace.</p>
                </div>
                <div>
                    <label htmlFor="email" className="mb-1 block text-xs font-semibold">Email</label>
                    <input id="email" type="email" autoComplete="email" {...register("email")} aria-describedby={errors.email ? "email-error" : undefined} className="h-9 w-full rounded-md border border-[#C5CEDB] px-3 text-sm focus:outline-2 focus:outline-[#C8963E]" />
                    {errors.email && <p id="email-error" className="mt-1 text-sm text-[#9B2C2C]" role="alert">{errors.email.message}</p>}
                </div>
                <div>
                    <label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
                    <input id="password" type="password" autoComplete="current-password" {...register("password")} aria-describedby={errors.password ? "password-error" : undefined} className="w-full rounded-md border border-[#C5CEDB] px-3 py-2 focus:outline-2 focus:outline-[#C8963E]" />
                    {errors.password && <p id="password-error" className="mt-1 text-sm text-[#9B2C2C]" role="alert">{errors.password.message}</p>}
                </div>
                {error && <p className="rounded-md bg-red-50 p-3 text-sm text-[#9B2C2C]" role="alert">{error}</p>}
                <button disabled={submitting} type="submit" className="w-full rounded-md bg-[#1F3A5F] px-4 py-2.5 font-semibold text-white hover:bg-[#294c78] disabled:cursor-not-allowed disabled:opacity-60">
                    {submitting ? "Signing in..." : "Sign in"}
                </button>
                <p className="text-center text-sm text-slate-600">
                    New to PulseWorks? <Link to="/register" className="font-semibold text-[#1F3A5F] underline">Create a workspace</Link>
                </p>
            </form>
        </main>
    );
};

export default Login;
