import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 60
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        passwordHash: {
            type: String,
            required: true,
            select: false
        },
        role: {
            type: String,
            enum: ["admin", "member"],
            default: "member"
        },
        workspaceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
            index: true
        },
        failedLoginCount: {
            type: Number,
            default: 0
        },
        lockUntil: {
            type: Date
        },
        isActive: {
            type: Boolean,
            default: true
        },
    },
    { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;
