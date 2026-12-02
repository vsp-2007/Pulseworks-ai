import { z } from "zod";

export const registerSchema = z.object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    password: z.string()
        .min(8)
        .max(72)
        .regex(/[a-z]/, "Include a lowercase letter.")
        .regex(/[A-Z]/, "Include an uppercase letter.")
        .regex(/[0-9]/, "Include a number.")
        .regex(/[^A-Za-z0-9]/, "Include a symbol."),
    workspaceName: z.string().trim().min(2).max(80),
});

export const loginSchema = z.object({
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    password: z.string().min(1).max(72),
});

export const taskSchema = z.object({
    title: z.string().trim().min(3).max(120),
    description: z.string().max(2000).optional(),
    status: z.enum(["todo", "in_progress", "done"]).optional(),
    priority: z.enum(["low", "medium", "high"]).optional(),
    dueDate: z.union([
        z.string().date(),
        z.string().datetime(),
        z.literal(""),
        z.null(),
    ]).optional(),
    owner: z.string().trim().min(1).max(60),
}).strict();

export const taskQuerySchema = z.object({
    status: z.enum(["todo", "in_progress", "done"]).optional(),
    priority: z.enum(["low", "medium", "high"]).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(20),
}).strict();
