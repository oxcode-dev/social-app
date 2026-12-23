import express from 'express';
import { fetchPost } from '../services/PostService.ts';
import { 
    deleteCommentPost, fetchComment, storePostComment, likeComment, unLikeComment,
    countCommentsByPostId, fetchCommentsByPostId,
    countCommentReplies,
    fetchCommentReplies,
} from '../services/commentRepository.ts';

import { type PaginationType } from '../types/index.ts';
import { createNotification } from '../services/notificationService.ts';
import { canViewUserContent } from "../services/relationshipService.ts";

const canViewComment = async (comment: any, viewerId: string) => {
    if (!comment) return false;
    const postId = String(comment.post?._id || comment.post);
    const post = await fetchPost(postId);
    if (!post) return false;
    return canViewUserContent(String((post.postedBy as any)._id || post.postedBy), viewerId);
};

export const addComments = async (req: express.Request | any, res: express.Response) => {
    const postId = req.params.id as string;

    const auth = req.user;

    const text = req.body.text as string;

    const post = await fetchPost(postId);

    if(!post) {
        return res.status(404).json({
            status: "error",
            success: false,
            message: "Post not found!",
        })
    }

    if (!(await canViewUserContent(String((post.postedBy as any)._id || post.postedBy), String(auth.id)))) {
        return res.status(404).json({ success: false, message: "Post not found" });
    }

    
    let response = await storePostComment({
        post: postId, 
        user: auth.id, 
        text,
        parentCommentId: null
    });

    await createNotification({
        io: req.app.get("io"),
        //@ts-ignore
        recipient: post?.postedBy,
        sender: auth.id, 
        type: "COMMENT",
        post: post.id,
        message: `${auth.username} commented on your post.`
    });

    return res.status(200).json({
        success: true,
        message: "Comment Added",
        comment: response,
    });
}

export const getPostComments = async (req: any, res: express.Response) => {
    const postId = req.params.id as string;

    const post = await fetchPost(postId);
    if (!post || !(await canViewUserContent(String((post.postedBy as any)._id || post.postedBy), String(req.user.id)))) {
        return res.status(404).json({ success: false, message: "Post not found" });
    }

    const { page, limit, skip } = req as PaginationType;

    const totalCount = await countCommentsByPostId(postId);
    const comments = await fetchCommentsByPostId(postId, skip, limit);

    let data = {
        comments: comments, 
        status: "success",
        message: "Posts retrieved successfully",
        metadata: {
            page: page,
            perPage: limit,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
        }
    }

    res.status(200).json(data);
}

export const getComment = async (req: express.Request | any, res: express.Response) => {
    const commentId = req.params.id as string;

    const comment = await fetchComment(commentId);

    if(!comment) {
        return res.status(404).json({
            status: "error",
            message: "Comment not found!",
        })
    }

    if (!(await canViewComment(comment, String(req.user.id)))) {
        return res.status(404).json({ success: false, message: "Comment not found" });
    }

    let data = {
        comment: comment, 
        status: "success",
        message: "Comment retrieved successfully",
    }

    res.status(200).json(data);
}

export const deleteComment = async (req: express.Request | any, res: express.Response) => {
    const commentId = req.params.id as string;

    const auth = req.user;

    const comment = await fetchComment(commentId);
    if (!(await canViewComment(comment, String(auth.id)))) {
        return res.status(404).json({ success: false, message: "Comment not found" });
    }

    const deleted = await deleteCommentPost(commentId, auth.id);

    if (!deleted) {
        return res.status(404).json({ success: false, message: "Comment not found or access denied" });
    }

    return res.status(200).json({
        success: true,
        message: "Comment Deleted Successfully!"
    })
}

export const likePostComment = async (req: express.Request | any, res: express.Response) => {
    const commentId = req.params.id as string;
    const auth = req.user;

    if (!(await canViewComment(await fetchComment(commentId), String(auth.id)))) {
        return res.status(404).json({ success: false, message: "Comment not found" });
    }

    await likeComment(commentId, auth.id);

    return res.status(200).json({
        success: true,
        message: "Comment Liked Successfully!"
    })
}

export const unLikePostComment = async (req: express.Request | any, res: express.Response) => {
    const commentId = req.params.id as string;
    const auth = req.user;

    if (!(await canViewComment(await fetchComment(commentId), String(auth.id)))) {
        return res.status(404).json({ success: false, message: "Comment not found" });
    }

    await unLikeComment(commentId, auth.id);

    return res.status(200).json({
        success: true,
        message: "Comment Unliked Successfully!"
    })
}

export const replyToComment = async (req: express.Request | any, res: express.Response) => {
    const commentId = req.params.id as string;

    const auth = req.user;

    const text = req.body.text as string;

    const comment = await fetchComment(commentId);

    if(!comment) {
        return res.status(404).json({
            status: "error",
            message: "Post not found!",
        })
    }

    if (!(await canViewComment(comment, String(auth.id)))) {
        return res.status(404).json({ success: false, message: "Comment not found" });
    }

    const postId = typeof comment.post === "object" && comment.post && "_id" in comment.post
        ? String((comment.post as any)._id)
        : String(comment.post);

    await storePostComment({
        post: postId,
        user: auth.id,
        text,
        parentCommentId: commentId
    });

    await createNotification({
        io: req.app.get("io"),
        recipient: typeof comment.user === "object" && comment.user && "_id" in comment.user
            ? String((comment.user as any)._id)
            : String(comment.user),
        sender: auth.id,
        type: "COMMENT_REPLY",
        post: postId,
        comment: commentId,
        message: `${auth.username} replied to your comment.`,
        chat: null,
    });

    return res.status(200).json({
        success: true,
        message: "Comment Added"
    });
}

export const getCommentReplies = async (req: any, res: express.Response) => {
    const commentId = req.params.id as string;

    if (!(await canViewComment(await fetchComment(commentId), String(req.user.id)))) {
        return res.status(404).json({ success: false, message: "Comment not found" });
    }

    const { page, limit, skip } = req as PaginationType;    

    const totalCount = await countCommentReplies(commentId);
    const replies = await fetchCommentReplies(commentId, skip, limit);

    let data = {
        replies: replies, 
        status: "success",
        message: "Comment replies retrieved successfully",
        metadata: {
            page: page,
            perPage: limit,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
        }
    }

    res.status(200).json(data);
}