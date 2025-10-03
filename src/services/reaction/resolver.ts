import ReactionDatasource, {IReactionRes} from './datasource.js';
import {IUser} from "../../models/user";
import {Request, Response} from 'express'
import {ICommentValidation, ILiveCommentValidation, IReplyValidation} from "../../validation.js";
import {isAuthenticated} from "../../helpers/utils.js";
import { IVoteResponse} from "./type.js";
import {IComment} from "../../models/comment.js";
import {IVideo} from "../../models/videos";
import {IReply} from "../../models/reply";




export const ReactMutation = {
    async addComment(__: unknown, {data}: { data: ICommentValidation }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IComment> {
        isAuthenticated(context.user, this.addComment.name, true)
        return new ReactionDatasource().addComment(data, context.user);
    },

    async addLiveComment(__: unknown, {data}: { data: ILiveCommentValidation }, context: {
        req: Request,
        res: Response,
        user: IUser}):Promise<string>{
        isAuthenticated(context.user, this.addLiveComment.name, true)
        return await new ReactionDatasource().addLiveComment(data, context.user);
    },

    async voteHousemate(__: unknown, {seasonId, housemateId}: { seasonId: string, housemateId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<string> {
        isAuthenticated(context.user, this.voteHousemate.name, true)
        return await new ReactionDatasource().voteHousemate(seasonId, housemateId, context.user._id);
    },

    // async likeOrHate(__: unknown, { commentId, replyId, type}: {  commentId:string, replyId:string, type:ReactionType }, context:{req:Request, res:Response, user:IUser}):Promise<string> {
    //     isAuthenticated(context.user, this.likeOrHate.name, true)
    //     return await new ReactionDatasource().likeOrHate( context.user._id,commentId, replyId, type);
    // },


    //Reply Section
    async addReply(__: unknown, {data}: { data: IReplyValidation }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IReply> {
        isAuthenticated(context.user, this.addReply.name, true)
        return await new ReactionDatasource().addReply(data, context.user);
    },


    //Comment Reaction
    async likeComment(__: unknown, {commentId}: { commentId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IComment> {
        isAuthenticated(context.user, this.likeComment.name, true)
        return await new ReactionDatasource().likeComment(context.user._id as string, commentId);
    },
    async unlikeComment(__: unknown, {commentId}: { commentId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IComment> {
        isAuthenticated(context.user, this.unlikeComment.name, true)
        return await new ReactionDatasource().unlikeComment(context.user._id as string, commentId);
    },

    async dislikeComment(__: unknown, {commentId}: { commentId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IComment> {
        isAuthenticated(context.user, this.dislikeComment.name, true)
        return await new ReactionDatasource().dislikeComment(context.user._id, commentId);
    },
    async unDislikeComment(__: unknown, {commentId}: { commentId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IComment> {
        isAuthenticated(context.user, this.unDislikeComment.name, true)
        return await new ReactionDatasource().unDislikeComment(context.user._id, commentId);
    },

    //Reply Reaction
    async likeReply(__: unknown, {replyId}: { replyId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IReply> {
        isAuthenticated(context.user, this.likeReply.name, true)
        return await new ReactionDatasource().likeReply(context.user._id, replyId);
    },

    async unlikeReply(__: unknown, {replyId}: { replyId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IReply> {
        isAuthenticated(context.user, this.unlikeReply.name, true)
        return await new ReactionDatasource().unlikeReply(context.user._id, replyId);
    },

    async dislikeReply(__: unknown, {replyId}: { replyId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IReply> {
        isAuthenticated(context.user, this.dislikeReply.name, true)
        return await new ReactionDatasource().dislikeReply(context.user._id, replyId);
    },

    async unDislikeReply(__: unknown, {replyId}: { replyId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IReply> {
        isAuthenticated(context.user, this.unDislikeReply.name, true)
        return await new ReactionDatasource().unDislikeReply(context.user._id, replyId);
    },


    //Video Reaction
    async likeVideo(__: unknown, {videoId}: { videoId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IVideo> {
        isAuthenticated(context.user, this.likeVideo.name, true)
        return await new ReactionDatasource().likeVideo(context.user._id, videoId);
    },

    async unlikeVideo(__: unknown, {videoId}: { videoId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IVideo> {
        isAuthenticated(context.user, this.unlikeVideo.name, true)
        return await new ReactionDatasource().unlikeVideo(context.user._id, videoId);
    },

    async dislikeVideo(__: unknown, {videoId}: { videoId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IVideo> {
        isAuthenticated(context.user, this.dislikeVideo.name, true)
        return await new ReactionDatasource().dislikeVideo(context.user._id, videoId);
    },

    async unDislikeVideo(__: unknown, {videoId}: { videoId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IVideo> {
        isAuthenticated(context.user, this.unDislikeVideo.name, true)
        return await new ReactionDatasource().unDislikeVideo(context.user._id, videoId);
    }
};

export const ReactQuery = {
    async getCommentById(_: unknown, {commentId}: { commentId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<any | null> {
        return new ReactionDatasource().getCommentById(commentId);
    },

    async getAllComments(__: unknown, {videoId, page, limit}: {
        videoId: string,
        page: number,
        limit: number
    }, context: { req: Request, res: Response, user: IUser }): Promise<any> {
        return await new ReactionDatasource().getAllComments(videoId, page, limit);
    },

    async getReactionForComment(__: unknown, {commentId}: {
        commentId: string,

    }, context: { req: Request, res: Response, user: IUser }): Promise<IReactionRes | null> {
        isAuthenticated(context.user, this.getReactionForComment.name, true)
        return await new ReactionDatasource().getReactionForComment(commentId, context.user);
    },

    async getReactionForReply(__: unknown, {replyId}: {
        replyId: string,

    }, context: { req: Request, res: Response, user: IUser }): Promise<IReactionRes | null> {
        isAuthenticated(context.user, this.getReactionForReply.name, true)
        return await new ReactionDatasource().getReactionForReply(replyId, context.user);
    },
    async getReactionForVideo(__: unknown, {videoId}: {
        videoId: string,

    }, context: { req: Request, res: Response, user: IUser }): Promise<IReactionRes | null> {
        isAuthenticated(context.user, this.getReactionForVideo.name, true)
        return await new ReactionDatasource().getReactionForVideo(videoId, context.user);
    },

    async getAllSeasonsVotes(__: unknown, {seasonId}: { seasonId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<IVoteResponse[] | []> {
        isAuthenticated(context.user, this.getAllSeasonsVotes.name)
        return await new ReactionDatasource().getAllSeasonsVotes(seasonId);
    },



    async getSingleHousemateVotes(__: unknown, {seasonId, housemateId}: {
        seasonId: string,
        housemateId: string
    }, context: { req: Request, res: Response, user: IUser }): Promise<IVoteResponse | []> {
        isAuthenticated(context.user, this.getSingleHousemateVotes.name)
        return await new ReactionDatasource().getSingleHousemateVotes(seasonId, housemateId);
    },



    async getAllReplies(_: unknown, {commentId, page, limit}: {
        commentId: string,
        page: number,
        limit: number
    }, context: { req: Request, res: Response, user: IUser }): Promise<any> {
        return await new ReactionDatasource().getAllReplies(commentId, page, limit);
    },
    async getAllLiveComments(__: unknown, _: unknown,  context:{req:Request, res:Response, user:IUser}):Promise<any> {
        return await new ReactionDatasource().getAllLiveComments();
    },
};
