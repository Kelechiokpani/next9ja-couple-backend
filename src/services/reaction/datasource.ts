import {ICommentValidation, ILiveCommentValidation, IReplyValidation, SeasonValidation} from '../../validation.js';
import Base from '../../base.js';
import {ErrorHandlers} from '../../helpers/errorHandlers.js';
import __Comment, {IComment} from "../../models/comment.js";
import __Vote from "../../models/vote.js";
import __Housemate, {IHousemate} from "../../models/housemate.js";
import {IVoteResponse} from "./type.js";
import mongoose, {ObjectId, PipelineStage} from "mongoose";
import __Reply, {IReply} from '../../models/reply.js'
import __Season from '../../models/season.js'
import __Video, {IVideo} from '../../models/videos.js'
import __Reaction, {ReactionType} from '../../models/reactions.js'
import __VideoReaction from '../../models/reactionLiveVideo.js'
import {IUser} from "../../models/user";
import __Stream from "../../models/liveStream.js"
import __LiveStreamComment from '../../models/liveStreamComments.js'


export interface IReactionRes {
    username: string,
    reaction: string
}

class CommentDatasource extends Base {
    async addComment(data: ICommentValidation, user: IUser): Promise<IComment> {
        await new SeasonValidation().addComment(data)

        const currentSeason = await __Season().findOne({isActive: true})
        if (!currentSeason) throw new ErrorHandlers().ValidationError("Unable to process comment")

        const video = await __Video().findOne({_id: data.videoId})
        if (!video) throw new ErrorHandlers().ValidationError("Unable to process comment")

        return await this.handleMongoError(__Comment().create({
            ...data,
            seasonId: currentSeason._id,
            userId: user._id,
            username: user.username,
        })) as IComment

    }
    async deleteComment( commendId:string, user: IUser): Promise<string> {
        const deleted =  await __Comment().updateOne({
            _id:commendId,
            userId: user._id,

        }, {$set:{deleted:true}})
        if(deleted.matchedCount > 0) return "Comment Deleted"
        throw new ErrorHandlers().ValidationError("Unable to delete comment")

    }

    async addLiveComment(data: ILiveCommentValidation, user: IUser): Promise<string> {

        await new SeasonValidation().addLiveComment(data)
        const {username, _id} = user

        const currentSeason = await __Season().findOne({isActive: true})
        if (!currentSeason) throw new ErrorHandlers().ValidationError("Unable to process comment")

        const liveStream = await __Stream().findOne({isLive: true})
        if (!liveStream) throw new ErrorHandlers().ValidationError("Unable to process live comment")

        await this.handleMongoError(__LiveStreamComment().create({
            ...data,
            streamId: liveStream._id,
            seasonId: currentSeason._id,
            userId: _id,
            username
        }))
        return 'message sent'
    }

    async addReply(data: IReplyValidation, user: IUser): Promise<IReply> {
        await new SeasonValidation().addReply(data)

        if (data.replyId) {
            const reply = await __Reply().findOne({_id: data.replyId})
            if (!reply) throw new ErrorHandlers().ValidationError("Unable to process reply")

            return await this.handleMongoError(__Reply().create({
                ...data,
                commentId: reply.commentId,
                userId: user._id,
                username: user.username,
                replyToUsername:reply.username
            })) as IReply

        } else {
            const comment = await __Comment().findOne({_id: data.commentId})
            if (!comment) throw new ErrorHandlers().ValidationError("Unable to process reply")


            return await this.handleMongoError(__Reply().create({
                ...data,
                userId: user._id,
                username: user.username
            })) as IReply
        }

    }

    async getAllComments(videoId: string, page: number = 1, limit: number = 20) {
        const options = {
            limit: limit > 100 ? 100 : limit,
            page,
            sort: {createdAt: -1},
        };
        const pipeline: PipelineStage[] = [
            {
                "$match": {videoId: new mongoose.Types.ObjectId(videoId)}
            },
            {
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "user"
                }
            },
            {
                $unwind: {
                    path: "$user",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "reactions",
                    let: {
                        commentId: "$_id",
                        userId: "$userId"
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {
                                            $eq: [
                                                "$commentId",
                                                "$$commentId"
                                            ]
                                        },
                                        {
                                            $eq: ["$userId", "$$userId"]
                                        }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                reactionType: 1
                            }
                        }
                    ],
                    as: "reaction"
                }
            },
            {
                $unwind: {
                    path: "$reaction",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 1,
                    message: 1,
                    videoId: 1,
                    likes: 1,
                    unlikes: 1,
                    username: "$user.username",
                    userId: "$user._id",
                    createdAt: {
                        $toString: "$createdAt"
                    },
                    updatedAt: {
                        $toString: "$updatedAt"
                    }
                }
            }
        ]

        const commentModel = __Comment();
        const aggregate = commentModel.aggregate(pipeline).allowDiskUse(true);
        const result = await commentModel.aggregatePaginate(aggregate as any, options);
        return {
            docs: result.docs,
            pageInfo: {
                hasNextPage: result.hasNextPage,
                hasPrevPage: result.hasPrevPage,
                totalPages: result.totalPages,
                nextPage: result.nextPage,
                prevPage: result.prevPage,
                totalDocs: result.totalDocs,
            },
        };
    }

    async getAllLiveComments() {
        const stream = await __Stream().findOne({isLive: true})
        return __LiveStreamComment().find({streamId: stream?._id}).limit(200)
            .sort({createdAt: -1})
    }

    async getAllReplies(commentId: string, page: number = 1, limit: number = 20) {
        const options = {
            limit: limit > 100 ? 100 : limit,
            page,
            sort: {createdAt: -1},
        };

        const pipeline: PipelineStage[] = [
            {
                "$match": {commentId: new mongoose.Types.ObjectId(commentId)}
            },
            {
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "user"
                }
            },
            {
                $unwind: {
                    path: "$user",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "replies",
                    localField: "replyId",
                    foreignField: "_id",
                    as: "parentReply"
                }
            },
            {
                $unwind: {
                    path: "$parentReply",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "parentReply.userId",
                    foreignField: "_id",
                    as: "parentReply.user"
                }
            },
            {
                $unwind: {
                    path: "$parentReply.user",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "reactions",
                    let: {replyId: "$_id", userId: "$userId"},
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {$eq: ["$replyId", "$$replyId"]},
                                        {$eq: ["$userId", "$$userId"]}
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                reactionType: 1
                            }
                        }
                    ],
                    as: "reaction"
                }
            },
            {
                $unwind: {
                    path: "$reaction",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: {$toString: "$_id"},
                    message: 1,
                    replyId: 1,
                    likes: 1,
                    unlikes: 1,
                    username: "$user.username",
                    userId: "$user._id",
                    replyToUsername: {
                        $cond: {
                            if: {$gt: [{$ifNull: ["$replyId", []]}, 0]},
                            then: "$parentReply.user.username",
                            else: null
                        }
                    },
                    createdAt: {$toString: "$createdAt"},
                    updatedAt: {$toString: "$updatedAt"},
                    reaction: "$reaction.reactionType"
                }
            }
        ]
        const replyModel = __Reply();
        const aggregate = replyModel.aggregate(pipeline).allowDiskUse(true);
        const result = await replyModel.aggregatePaginate(aggregate as any, options);
        return {
            docs: result.docs,
            pageInfo: {
                hasNextPage: result.hasNextPage,
                hasPrevPage: result.hasPrevPage,
                totalPages: result.totalPages,
                nextPage: result.nextPage,
                prevPage: result.prevPage,
                totalDocs: result.totalDocs,
            },
        };
    }

    async getCommentById(commentId: any): Promise<any | null> {

        const pipeline = [
            {
                "$match": {
                    "_id": new mongoose.Types.ObjectId(commentId)
                }
            },
            {
                "$lookup": {
                    "from": "users",
                    "localField": "userId",
                    "foreignField": "_id",
                    "as": "user"
                }
            },
            {
                "$unwind": "$user"
            },
            {
                "$project": {
                    "_id": {"$toString": "$_id"},
                    "user": {
                        "userId": "$user._id",
                        "username": "$user.username",
                        "phoneNumber": "$user.phoneNumber",
                        "role": "$user.role",
                    },
                    "message": "$message",
                    "createdAt": {"$toString": "$createdAt"},
                    "updatedAt": {"$toString": "$updatedAt"}
                }
            }
        ]
        const [data]: any = await __Comment().aggregate(pipeline).allowDiskUse(true).exec();
        return data;
    }

    async getReactionForReply(replyId: string, user: IUser): Promise<IReactionRes | null> {
        const reply = await __Reaction().findOne({replyId, userId: user._id});
        if (!reply) return null;
        return {username: user.username, reaction: reply?.reactionType}
    }

    async getReactionForComment(commentId: string, user: IUser): Promise<IReactionRes | null> {
        const comment = await __Reaction().findOne({commentId, userId: user._id});
        if (!comment) return null;
        return {username: user.username, reaction: comment?.reactionType}
    }

    async getReactionForVideo(videoId: string, user: IUser): Promise<IReactionRes | null> {
        const video = await __VideoReaction().findOne({videoId, userId: user._id});
        if (!video) return null;
        return {username: user.username, reaction: video.reactionType}
    }


    //Vote Casting
    async voteHousemate(seasonId: string, housemateId: string, userId: string): Promise<string> {
        const isHousemate: IHousemate | null = await __Housemate().findOne({_id: housemateId, seasonId});
        if (!isHousemate) throw new ErrorHandlers().UserInputError("Invalid operation")

        const voted = await this.handleMongoError(__Vote().create({seasonId, housemateId, userId, vote: 1}))
        if (!voted) throw new ErrorHandlers().UserInputError("Unable to cast vote at the moment, please try again.")

        const updated = await __Housemate().updateOne({seasonId, _id: housemateId}, {$inc: {totalVotes: 1}})
        if (!updated) throw new ErrorHandlers().UserInputError("Unable to cast vote at the moment, please try again.")
        return "Vote casted"


    }

    async getAllSeasonsVotes(seasonId: string): Promise<IVoteResponse[] | []> {
        const housemate: IHousemate[] | null = await __Housemate().find({seasonId}, {
            firstName: 1,
            lastName: 1,
            totalVotes: 1
        });

        if (!housemate) return []

        return housemate.map((item: IHousemate) => {
            return {
                housemateId: item._id,
                firstName: item.firstName,
                lastName: item.lastName,
                totalVotes: item.totalVotes
            }
        })
    }

    async getSingleHousemateVotes(seasonId: string, housemateId: string): Promise<IVoteResponse | []> {
        const housemate: IHousemate | null = await __Housemate().findOne({seasonId}, {
            firstName: 1,
            lastName: 1,
            totalVotes: 1
        });

        if (!housemate) return []

        const {_id, firstName, lastName, totalVotes} = housemate
        const data = {
            housemateId: _id,
            firstName,
            lastName,
            totalVotes
        }
        return data
    }

    //Liking
    async likeComment(userId: string, commentId: string,): Promise<IComment> {
        const comment = await __Comment().findById(commentId);
        if (!comment) {
            throw new ErrorHandlers().ValidationError('Comment not found');
        }
        let reaction = await __Reaction().findOne({userId, commentId});

        if (reaction && reaction.reactionType === ReactionType.LIKE) {
            throw new ErrorHandlers().ValidationError('You have already liked this comment');
        }

        if (!reaction) {
            reaction = await __Reaction().create({userId, commentId, reactionType: ReactionType.LIKE});
        } else {
            if (reaction.reactionType === ReactionType.DISLIKE) {
                comment.unlikes -= 1;
            }
            reaction.previousState = reaction.reactionType;
            reaction.reactionType = ReactionType.LIKE;
        }

        comment.likes += 1;
        await reaction.save();
        await comment.save();

        return comment

    };

    async likeReply(userId: string, replyId: string,): Promise<IReply> {

        const reply = await __Reply().findById(replyId);
        if (!reply) {
            throw new ErrorHandlers().ValidationError('Reply not found');
        }
        let reaction = await __Reaction().findOne({userId, replyId});

        if (reaction && reaction.reactionType === ReactionType.LIKE) {
            throw new ErrorHandlers().ValidationError('You have already liked this reply');
        }

        if (!reaction) {
            reaction = await __Reaction().create({userId, replyId, reactionType: ReactionType.LIKE});
        } else {
            if (reaction.reactionType === ReactionType.DISLIKE) {
                reply.unlikes -= 1;
            }
            reaction.previousState = reaction.reactionType;
            reaction.reactionType = ReactionType.LIKE;
        }

        reply.likes += 1;
        await reaction.save();
        await reply.save();

        return reply

    };

    async likeVideo(userId: string, videoId: string,): Promise<IVideo> {
        try {
            const video = await __Video().findById(videoId);
            if (!video) {
                throw new ErrorHandlers().ValidationError('Video not found');
            }
            let reaction = await __VideoReaction().findOne({userId, videoId});

            if (reaction && reaction.reactionType === ReactionType.LIKE) {
                throw new ErrorHandlers().ValidationError('You have already liked this video');
            }

            if (!reaction) {
                reaction = await __VideoReaction().create({userId, videoId, reactionType: ReactionType.LIKE});
            } else {
                if (reaction.reactionType === ReactionType.DISLIKE) {
                    video.unlikes -= 1;
                }
                reaction.previousState = reaction.reactionType;
                reaction.reactionType = ReactionType.LIKE;
            }

            video.likes += 1;
            await reaction.save();
            await video.save();

            return video
        } catch (error) {

            throw error
        }
    };

    //Unliking
    async unlikeComment(userId: string, commentId: string): Promise<IComment> {

        const comment = await __Comment().findById(commentId);
        if (!comment) throw new ErrorHandlers().ValidationError('Comment not found');

        const reaction = await __Reaction().findOne({userId, commentId});

        if (!reaction || reaction.reactionType !== ReactionType.LIKE) throw new ErrorHandlers().ValidationError('You have not liked this comment');

        comment.likes -= 1;
        reaction.previousState = reaction.reactionType;
        reaction.reactionType = ReactionType.NEUTRAL;

        await reaction.save();
        await comment.save();

        return comment

    };

    async unlikeReply(userId: string, replyId: string): Promise<IReply> {

        const reply = await __Reply().findById(replyId);
        if (!reply) throw new ErrorHandlers().ValidationError('Reply not found');

        const reaction = await __Reaction().findOne({userId, replyId});

        if (!reaction || reaction.reactionType !== ReactionType.LIKE) throw new ErrorHandlers().ValidationError('You have not liked this reply');

        reply.likes -= 1;
        reaction.previousState = reaction.reactionType;
        reaction.reactionType = ReactionType.NEUTRAL;

        await reaction.save();
        await reply.save();

        return reply

    };

    async unlikeVideo(userId: string, videoId: string): Promise<IVideo> {

        const video = await __Video().findById(videoId);
        if (!video) throw new ErrorHandlers().ValidationError('Video not found');

        const reaction = await __VideoReaction().findOne({userId, videoId});

        if (!reaction || reaction.reactionType !== ReactionType.LIKE) throw new ErrorHandlers().ValidationError('You have not liked this video');

        video.likes -= 1;
        reaction.previousState = reaction.reactionType;
        reaction.reactionType = ReactionType.NEUTRAL;

        await reaction.save();
        await video.save();

        return video

    };

    //Dislike
    async dislikeComment(userId: string, commentId: string): Promise<IComment> {


        const comment = await __Comment().findById(commentId);
        if (!comment) throw new ErrorHandlers().ValidationError('Message not found');

        let reaction = await __Reaction().findOne({userId, commentId});

        if (reaction && reaction.reactionType === ReactionType.DISLIKE) {
            throw new ErrorHandlers().ValidationError('You have already disliked this comment');
        }

        if (!reaction) {
            reaction = await __Reaction().create({userId, commentId, reactionType: ReactionType.DISLIKE});
        } else {
            if (reaction.reactionType === ReactionType.LIKE) {
                comment.likes -= 1;
            }
            reaction.previousState = reaction.reactionType;
            reaction.reactionType = ReactionType.DISLIKE;
        }

        comment.unlikes += 1;
        await reaction.save();
        await comment.save();

        return comment

    };

    async dislikeReply(userId: string, replyId: string) {


        const reply = await __Reply().findById(replyId);
        if (!reply) throw new ErrorHandlers().ValidationError('Reply not found');

        let reaction = await __Reaction().findOne({userId, replyId});

        if (reaction && reaction.reactionType === ReactionType.DISLIKE) {
            throw new ErrorHandlers().ValidationError('You have already disliked this reply');
        }

        if (!reaction) {
            reaction = await __Reaction().create({userId, replyId, reactionType: ReactionType.DISLIKE});
        } else {
            if (reaction.reactionType === ReactionType.LIKE) {
                reply.likes -= 1;
            }
            reaction.previousState = reaction.reactionType;
            reaction.reactionType = ReactionType.DISLIKE;
        }

        reply.unlikes += 1;
        await reaction.save();
        await reply.save();

        return reply

    };

    async dislikeVideo(userId: string, videoId: string): Promise<IVideo> {

        const video = await __Video().findById(videoId);
        if (!video) throw new ErrorHandlers().ValidationError('Video not found');

        let reaction = await __VideoReaction().findOne({userId, videoId});

        if (reaction && reaction.reactionType === ReactionType.DISLIKE) {
            throw new ErrorHandlers().ValidationError('You have already disliked this video');
        }

        if (!reaction) {
            reaction = await __VideoReaction().create({userId, videoId, reactionType: ReactionType.DISLIKE});
        } else {
            if (reaction.reactionType === ReactionType.LIKE) {
                video.likes -= 1;
            }
            reaction.previousState = reaction.reactionType;
            reaction.reactionType = ReactionType.DISLIKE;
        }

        video.unlikes += 1;
        await reaction.save();
        await video.save();

        return video

    };


    //UnDislike
    async unDislikeComment(userId: string, commentId: string): Promise<IComment> {


        const comment = await __Comment().findById(commentId);
        if (!comment) {
            throw new ErrorHandlers().ValidationError('Comment not found');
        }

        const reaction = await __Reaction().findOne({userId, commentId});

        if (!reaction || reaction.reactionType !== ReactionType.DISLIKE) {
            throw new ErrorHandlers().ValidationError('You have not disliked this comment');
        }

        comment.unlikes -= 1;
        reaction.previousState = reaction.reactionType;
        reaction.reactionType = ReactionType.NEUTRAL;

        await reaction.save();
        await comment.save();
        return comment


    };

    async unDislikeReply(userId: string, replyId: string): Promise<IReply> {


        const reply = await __Reply().findById(replyId);
        if (!reply) {
            throw new ErrorHandlers().ValidationError('Reply not found');
        }

        const reaction = await __Reaction().findOne({userId, replyId});

        if (!reaction || reaction.reactionType !== ReactionType.DISLIKE) {
            throw new ErrorHandlers().ValidationError('You have not disliked this reply');
        }

        reply.unlikes -= 1;
        reaction.previousState = reaction.reactionType;
        reaction.reactionType = ReactionType.NEUTRAL;

        await reaction.save();
        await reply.save();
        return reply


    };

    async unDislikeVideo(userId: string, videoId: string): Promise<IVideo> {


        const video = await __Video().findById(videoId);
        if (!video) {
            throw new ErrorHandlers().ValidationError('Video not found');
        }

        const reaction = await __VideoReaction().findOne({userId, videoId});

        if (!reaction || reaction.reactionType !== ReactionType.DISLIKE) {
            throw new ErrorHandlers().ValidationError('You have not disliked this video');
        }

        video.unlikes -= 1;
        reaction.previousState = reaction.reactionType;
        reaction.reactionType = ReactionType.NEUTRAL;

        await reaction.save();
        await video.save();
        return video


    };


}

export default CommentDatasource