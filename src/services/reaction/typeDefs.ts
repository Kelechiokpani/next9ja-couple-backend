import  gql  from "graphql-tag";
import {IReactionRes} from "./datasource";

const CommentType = gql`
    scalar DateTime
    extend type Query {
        getAllComments(videoId:ID! page:Int Limit:Int): PaginatedComments
        getCommentById(commentId:ID!):Comment
        getSingleHousemateVotes(housemateId:ID! seasonId:ID!): VoteResponse
        getAllSeasonsVotes(seasonId:ID!): [VoteResponse]
        getAllReplies(commentId:ID! page:Int limit:Int):PaginatedReplies
        getReactionForReply(replyId:ID!):IReactionRes
        getReactionForComment(commentId:ID!):IReactionRes
        getReactionForVideo(videoId:ID!):IReactionRes
        getAllLiveComments:[LiveCommentResponse]

    }


    extend type Mutation {
        addComment(data: createCommentInput!): CommentResponse!
        voteHousemate(seasonId:String housemateId:String): String!
        #        likeOrHate(commentId:ID replyId:ID  type:IReactionEnum! ): String!
        addReply(data:IReplyInput):ReplyResponse!
        addLiveComment(data:ILiveCommentInput!):CommentResponse!

        likeComment(commentId:String):CommentResponse!
        unlikeComment(commentId:String):CommentResponse!
        dislikeComment(commentId:String):CommentResponse!
        unDislikeComment(commentId:String):CommentResponse!

        likeReply(replyId:String):ReplyResponse!
        unlikeReply(replyId:String):ReplyResponse!
        dislikeReply(replyId:String):ReplyResponse!
        unDislikeReply(replyId:String):ReplyResponse!

        likeVideo(videoId:String):ISeasonVideoResponse!
        unlikeVideo(videoId:String):ISeasonVideoResponse!
        dislikeVideo(videoId:String):ISeasonVideoResponse!
        unDislikeVideo(videoId:String):ISeasonVideoResponse!
    }

    input ILiveCommentInput{
        message:String!
    }

    type ReplyResponse {
        _id: ID
        message: String
        username: String
        likes:Int
        unlikes:Int
        userId:ID
        reaction:IReaction
        replyToUsername:String
        createdAt: DateTime
        updatedAt: DateTime
    }


    type IReactionRes{
        username:String
        reaction:IReaction
    }

    enum IReaction{
        like
        dislike
        unlike
        undislike
        neutral
    }
    type CommentResponse {
        _id: ID
        videoId: ID
        message: String
        likes:Int
        unlikes:Int
        userId:ID
        username:String
        createdAt: DateTime
        updatedAt: DateTime
    }

    type LiveCommentResponse {
        _id: ID
        streamId: ID
        message: String
        username:String
        createdAt: DateTime
        updatedAt: DateTime
    }

    input IReplyInput{
        commentId:ID
        message:String!
        replyId:ID
    }

    enum IReactionEnum{
        like
        hate
    }

    type VoteResponse{
        firstName:String
        lastName:String
        housemateId:ID
        totalVotes:Int
        createdAt:DateTime
        updatedAt:DateTime
    }

    type ICommentResponse{
        _id:ID!
        username:String
        message: String
        createdAt:DateTime
        updatedAt:DateTime

    }


    type IComUser {
        userId: ID!
        username: String!
        phoneNumber: String!
        role: String!
    }

    type Comment {
        _id: ID!
        message:String!
        user: IComUser!
        createdAt: DateTime!
        updatedAt: DateTime!
    }
    input createCommentInput {
        videoId:ID!
        message: String!
    }

    type PageInfo {
        hasNextPage: Boolean
        hasPrevPage: Boolean
        totalPages: Int
        nextPage: Int
        prevPage: Int
        totalDocs: Int
    }

    type PaginatedComments {
        docs: [CommentResponse]
        pageInfo: PageInfo
    }

    type PaginatedReplies {
        docs: [ReplyResponse]
        pageInfo: PageInfo
    }


`;

export default CommentType;
