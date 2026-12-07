import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "./index.css";
import App from "./App.jsx";
import Analytics from "./components/Analytics.jsx";
import Login from "./components/login.jsx";
import NotFound from "./components/NotFound.jsx";
import Register from "./components/Register.jsx";
import Settings from "./components/Settings.jsx";
import TaskDetails from "./components/TaskDetails.jsx";
import Tasks from "./components/Tasks.jsx";
import Workspace from "./components/Workspace.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./router/ProtectedRoute.jsx";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route element={<ProtectedRoute />}>
                        <Route element={<App />}>
                            <Route index element={<Navigate to="/workspace" replace />} />
                            <Route path="workspace" element={<Workspace />} />
                            <Route path="tasks" element={<Tasks />} />
                            <Route path="tasks/:id" element={<TaskDetails />} />
                            <Route path="analytics" element={<Analytics />} />
                            <Route path="settings" element={<Settings />} />
                        </Route>
                    </Route>
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    </StrictMode>
);
