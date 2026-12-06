import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "social_user",
        required: true
    },

    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "social_user",
        required: true
    },

    type: {
        type: String,
        enum: [
            "FOLLOW",
            "LIKE",
            "COMMENT",
            "COMMENT_REPLY",
            "CHAT",
            "MENTION"
        ],
        required: true
    },

    post: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "social_post"
    },

    comment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "social_post_comments"
    },

    chat: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "social_chats"
    },

    message: {
        type: String,
        required: false
    },

    isRead: {
        type: Boolean,
        default: false
    }

},{
    timestamps:true
});

notificationSchema.index({
    recipient:1,
    createdAt:-1
});

notificationSchema.set('toObject', { virtuals: true });
notificationSchema.set('toJSON', { virtuals: true });

export const Notification = mongoose.model('social_notifications', notificationSchema);
