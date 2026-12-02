import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        workspaceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
            index: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 120,
        },
        description: {
            type: String,
            default: "",
            maxlength: 2000,
        },
        status: {
            type: String,
            enum: ["todo", "in_progress", "done"],
            default: "todo",
        },
        priority: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium",
        },
        dueDate: {
            type: Date,
        },
        owner: {
            type: String,
            required: true,
            trim: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    { timestamps: true }
);

taskSchema.index({ workspaceId: 1, status: 1 });


//const Task = mongoose.model("Task", taskSchema,"Tasks");
const Task = mongoose.model("Task", taskSchema);
export default Task;
