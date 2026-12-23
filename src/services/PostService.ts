import { Post } from "../models/post.ts"
import { User } from "../models/user.ts"
import { type IPost } from "../types/index.ts"
import { createNotification } from "./notificationService.ts"
import { canViewUserContent } from "./relationshipService.ts";

export const storePost = async (data: Pick<IPost, 'caption' | 'image' | 'postedBy'>) => {
    return await Post.create(data)
}

export const countAllPosts = async () => {
    return await Post.countDocuments();
}

export const countAllUserPosts = async (userId: string) => {
    return await Post.countDocuments({ postedBy: userId });
}

export const fetchAllPostsWithPagination = async (skip: number, limit: number) => {
    return await Post.find()
        .populate("postedBy", "username id first_name last_name")
        .populate("likes", "username id first_name last_name")
        .sort({ createdAt: -1})
        .skip(skip)
        .limit(limit)
}

export const fetchPostsByAuthors = async (authorIds: string[], skip: number, limit: number) =>
    Post.find({ postedBy: { $in: authorIds } })
        .populate("postedBy", "username id first_name last_name")
        .populate("likes", "username id first_name last_name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

export const countPostsByAuthors = async (authorIds: string[]) =>
    Post.countDocuments({ postedBy: { $in: authorIds } });

export const fetchUserPostsWithPagination = async (userId: string, skip: number, limit: number) => {
    return await Post.find({ postedBy: userId})
        .populate("postedBy", "username id first_name last_name")
        .sort({ createdAt: -1})
        .skip(skip)
        .limit(limit)
}

export const countFeedPosts = async (userIds: string[]) => {
    return await Post.countDocuments({ postedBy: { $in: userIds } });
}

export const fetchFeedPosts = async (userIds: string[], skip: number, limit: number) => {
    return await Post.find({ 
            postedBy:{
                $in: userIds
            }
        })
        .populate("postedBy", "username id first_name last_name")
        .populate("likes", "username id first_name last_name")
        .populate("savedBy", "username id first_name last_name")
        .sort({ createdAt: -1})
        .skip(skip)
        .limit(limit)
}

export const fetchPost = async (id: string) => {
    return await Post.findById(id)
        .populate("postedBy", "username id first_name last_name")
        .populate("likes", "username id first_name last_name")
        .populate("savedBy", "username id first_name last_name");
}

export const editPost = async (id: string, authorId: string, data: Pick<IPost, 'caption' | 'image'>) => {
    return await Post.findOneAndUpdate(
        { _id: id, postedBy: authorId },
        data,
        { returnDocument: "after", runValidators: true }
    ).populate("postedBy", "username id first_name last_name")
}

export const deletePostByIdAndAuthor = async (id: string, author_id: string) => {
    return await Post.findOneAndDelete({
        _id: id,
        postedBy: author_id
    })
}

export const likeUnlikePostSystem = async (postId: string, userId: string, io?: unknown) => {
    const existingPost = await Post.findById(postId).select("postedBy likes");

    if (!existingPost) {
        return { error: true, message: "Post not found!" };
    }

    if (!(await canViewUserContent(existingPost.postedBy.toString(), userId))) {
        return { error: true, message: "Post not found!" };
    }

    const alreadyLiked = existingPost.likes.some((id) => id.toString() === userId);

    if (alreadyLiked) {
        await Post.findByIdAndUpdate(postId, { $pull: { likes: userId } });
        return { error: false, message: "Post Unliked successfully" };
    }

    await Post.findByIdAndUpdate(postId, { $addToSet: { likes: userId } });

    await createNotification({
        io,
        recipient: existingPost.postedBy.toString(),
        sender: userId,
        type: "LIKE",
        post: postId,
        comment: null,
        chat: null,
        message: null,
    });

    return { error: false, message: "Post Liked successfully" };
}

export const saveUnsavePostSystem = async (postId: string, userId: string) => {
    const user = await User.findById(userId);

    if (!user) {
        return { error: true, message: "User not found!" };
    }

    const post = await Post.findById(postId);

    if (!post) {
        return { error: true, message: "Post not found!" };
    }

    if (!(await canViewUserContent(post.postedBy.toString(), userId))) {
        return { error: true, message: "Post not found!" };
    }

    const alreadySaved = user.saved.some((id) => id.toString() === postId);

    if (alreadySaved) {
        await Promise.all([
            User.findByIdAndUpdate(userId, { $pull: { saved: postId } }),
            Post.findByIdAndUpdate(postId, { $pull: { savedBy: userId } }),
        ]);
        return { error: false, message: "Post Unsaved" };
    }

    await Promise.all([
        User.findByIdAndUpdate(userId, { $addToSet: { saved: postId } }),
        Post.findByIdAndUpdate(postId, { $addToSet: { savedBy: userId } }),
    ]);

    return { error: false, message: "Post Saved" };
}

export const updatePostCommentsCount = async (postId: string) => {
    await Post.findByIdAndUpdate(
        postId,
        {
            $inc:{
                commentsCount:1
            }
        }
    );

}


export const deletePostsByUserId = async (userId: string) => {
    await Post.deleteMany({ postedBy: userId });
}