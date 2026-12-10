import { Link } from "react-router";

const NotFound = () => (
    <main className="grid min-h-screen place-items-center bg-[#F3F6FA] p-4 text-center">
        <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B7791F]">PulseWorks AI</p>
            <h1 className="mt-3 text-3xl font-bold text-[#1F3A5F]">Page not found</h1>
            <p className="mt-2 text-slate-600">The page you are looking for does not exist.</p>
            <Link to="/login" className="mt-5 inline-block rounded-md bg-[#1F3A5F] px-4 py-2 font-semibold text-white">Go to sign in</Link>
        </div>
    </main>
);

export default NotFound;
