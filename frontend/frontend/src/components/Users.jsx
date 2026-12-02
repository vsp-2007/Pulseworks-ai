import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router";
import api from "../api/client.js";

const userSchema = z.object({
    name: z.string().min(1, "Name is required"),
    username: z.string().min(1, "Username is required"),
    email: z.email("Enter a valid email"),
});

const Users = () => {
    const [users, setUsers] = useState([]);
    const [editingUser, setEditingUser] = useState(null);
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        defaultValues: { name: "", username: "", email: "" },
        resolver: zodResolver(userSchema),
    });

    useEffect(() => {
        api.get("/users").then((response) => setUsers(response.data));
    }, []);

    const handleAddUser = (values) => {
        if (editingUser) {
            api.put(`/users/${editingUser.id}`, values).then((response) => {
                setUsers(users.map((user) =>
                    user.id === editingUser.id ? response.data.updatedUser : user
                ));
                setEditingUser(null);
                reset();
            });
        } else {
            api.post("/users", values).then((response) => {
                setUsers(response.data);
                reset();
            });
        }
    };

    const handleEditUser = (id) => {
        api.get(`/users/${id}`).then((response) => {
            setEditingUser(response.data);
            reset();
        });
    };

    const handleDeleteUser = (id) => {
        api.delete(`/users/${id}`).then((response) => {
            setUsers(response.data.users);
        });
    };

    return (
        <section>
            <div className="p-4">
                <h2>Users</h2>
                <form onSubmit={handleSubmit(handleAddUser)}>
                    <input
                        {...register("name")}
                        type="text"
                        placeholder="Name"
                        className="border border-gray-300 rounded px-4 py-2 mr-2"
                    />
                    {errors.name && <p role="alert">{errors.name.message}</p>}
                    <input
                        {...register("username")}
                        type="text"
                        placeholder="Username"
                        className="border border-gray-300 rounded px-4 py-2 mr-2"
                    />
                    {errors.username && <p role="alert">{errors.username.message}</p>}
                    <input
                        {...register("email")}
                        type="text"
                        placeholder="Email"
                        className="border border-gray-300 rounded px-4 py-2 mr-2"
                    />
                    {errors.email && <p role="alert">{errors.email.message}</p>}
                    <button type="submit" className="bg-teal-500 text-white px-4 py-2 rounded">
                        {editingUser ? "Update User" : "Add User"}
                    </button>
                    {editingUser && (
                        <button
                            onClick={() => {
                                setEditingUser(null);
                                reset();
                            }}
                            type="button"
                            className="bg-gray-300 px-4 py-2 rounded ml-2"
                        >
                            Cancel
                        </button>
                    )}
                </form>

                <div>
                    {users.map((user) => (
                        <div className="border border-gray-300 rounded p-3 mt-2" key={user.id}>
                            <h3>{user.name}</h3>
                            <p>{user.username}</p>
                            <p>{user.email}</p>
                            <Link
                                to={`/user/${user.id}`}
                                className="bg-cyan-600 text-white px-3 py-1 rounded mr-2"
                            >
                                Details
                            </Link>
                            <button
                                onClick={() => handleEditUser(user.id)}
                                type="button"
                                className="bg-blue-800 text-white px-3 py-1 rounded mr-2"
                            >
                                Edit
                            </button>
                            <button
                                onClick={() => handleDeleteUser(user.id)}
                                type="button"
                                className="bg-amber-500 text-white px-3 py-1 rounded"
                            >
                                Delete
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Users;
