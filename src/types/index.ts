import express from 'express';
import mongoose from 'mongoose';

export interface IUser {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    fullName?: string;
    username: string;
    avatar?: string | null;
    bio?: string | null;
    id: string;
    saved: string[]; // Assuming these are post IDs
    followers: string[]; // Assuming these are user IDs
    followings: string[]; // Assuming these are user IDs
    isPrivate?: boolean;
    role?: "user" | "moderator" | "admin";
    followRequests?: string[];
}

export interface AuthUserType {
    _id: string;
    id: string;
    first_name: string;
    last_name: string;
    fullName?: string;
    email: string;
    username: string;
    avatar?: string | null;
    bio?: string | null;
    posts:  string[]; // Assuming these are post IDs
    saved: string[]; // Assuming these are post IDs
    followers: string[]; // Assuming these are user IDs
    followings: string[]; // Assuming these are user IDs
    isPrivate?: boolean;
    followRequests?: string[];
}

export interface DataStoredInToken {
  id: string;
  email: string;
}

export interface RequestWithUser extends express.Request {
    user: Pick<AuthUserType, 'id' | 'email' | '_id' | 'username'>
}

export type PaginationType = {
    page: number;
    limit: number;
    skip: number;
}

export interface IPost {
    caption: string;
    image?: string | null;
    postedBy: string | mongoose.Schema.Types.ObjectId;
    likes: string[]; // | mongoose.Schema.Types.ObjectId[];
    commentsCount: number;
    savedBy: string[]; // | mongoose.Schema.Types.ObjectId[];
    createdAt: Date;
}

export interface INotification {
    recipient: string //| mongoose.Schema.Types.ObjectId,
    sender: string //| mongoose.Schema.Types.ObjectId,
    type: string
    post: string | null //| mongoose.Schema.Types.ObjectId | null,
    comment: string |  null
    chat: string | null
    message: string | null
}

export interface NotificationType {
    io?: any
    recipient: string 
    sender: string 
    type: string,
    post: string | null
    comment: string |  null,
    chat: string | null
    message: string | null
}