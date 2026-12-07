import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
    },
    owner: {
        type: String,
        required: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ["To Do", "In Progress", "Done"],
        default: "To Do",
    },
    priority: {
        type: String,
        enum: ["Low", "Medium", "High"],
        default: "Medium",
    },
    dueDate: {
        type: Date,
        default: null,
    },
    description: {
        type: String,
        default: "",
    },
    taskvisibility: {
        type : String,
        enum : ["Private","Public"],
        default : "Private"
    },
    workspace : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "workspace",
        required : false
    },

    
    attachments: [{
        url: {
            type: String,
            required: true,
        },
        publicId: {
            type: String,
            required: true,
        },
        originalName: {
            type: String,
            required: true,
        },
    }],
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
}, { timestamps: true });

//const Task = mongoose.model("Task", taskSchema,"Tasks");
const Task = mongoose.model("Tasks", taskSchema, "tasks");

export default Task;
