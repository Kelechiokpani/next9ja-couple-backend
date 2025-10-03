import  gql  from "graphql-tag";
import {ObjectId} from "mongoose";
import {IWinner} from "../../models/gameResult";

const StreamingType = gql`
    extend type Query {
        GetMediaStatus(type:IMediaType! mediaId:ID!):MediaStatus
        GetMediaLiveURL:String!
        RetrieveCurrentLiveStream:String
        getAllLiveStreams(page:Int limit:Int):ILiveStreamResponse
        RetrieveCurrentLiveStreamMobile:String
    }

    extend type Mutation {
        createLiveStream(data: IStreamInput!): ID!
        startLiveStream(streamId:ID!):String
        stopLiveStream(streamId:ID!):String
        SuperAdminConfiguration(inputUrl:String!): String
        
    }

    type ILiveStreamResponse{
    docs:[ILiveDocsResponse]
    pageInfo:PageInfo
    }
    
    type ILiveDocsResponse{
        title:String
        description:String
        _id:String
        isLive:Boolean
    }
    input IStreamInput{
        title:String!
        description:String!
        seasonId:ID!
    }
    
    enum IMediaType{
        low
        high
        medium
    }
    type MediaStatus{
        name: String
        progress: Int
        quality: String
    }
`;

export default StreamingType;
