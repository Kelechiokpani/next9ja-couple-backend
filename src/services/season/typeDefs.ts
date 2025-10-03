import  gql  from "graphql-tag";
import {ObjectId} from "mongoose";
import {ProcessingMediaStatus} from "../../models/videos";

const SeasonType = gql`
    scalar JSON
    extend type Query {
        getAllSeasons: [ISeasonResponse]!
        getSeasonById(seasonId:ID!): ISeasonResponse
        getHousematePictures(housemateId:ID!):[IFileResponse]
        getSingleFile(fileId:ID!): myFiles
        getPricingBySeason(seasonId:ID!):[IPricingResponse]
        getPricingById(pricingId:ID!):IPricingResponse
        getAllSeasonsVideo(seasonId:ID! page:Int limit:Int status:ProcessingMediaStatus):PaginatedVideosResult
        DashboardStatistics:StatisticsResult
        SeasonSpecificStatistics(seasonId:ID!):JSON
        requestFileUpload(fileType:fileEnum userId:ID! uploadFor:IUploadFor): ID!
        getVideoById(videoId:ID!):ISeasonVideoResponse
        getAllFreemiumSeasonsVideo(seasonId:ID! page:Int Limit:Int):PaginatedVideosResult
        getAllPremiumSeasonsVideo(seasonId:ID! page:Int Limit:Int):PaginatedVideosResult
        getVideoByIdDashboard(videoId:ID!):ISeasonVideoResponse
        getPricingChangeLogs(seasonId:ID! page:Int limit:Int):JSON
    }

    
    extend type Mutation {
        addSeason(data: createSeasonInput!): String!
        disableOrEnableSeason(seasonId: ID! isActive: Boolean!):String
        updateSeason(seasonId:ID! title:String subTitle:String description:String): String!
        addPricing(data: IPricingInput!): String!
        updatePricing(data:IUpdatePricingInput):String!
        processUploadVideo(data:IVideoUpload):String!
        requestFileUploadMobile(fileType:fileEnumImages):ID!
        retryVideoProcessing(videoId:String!):String!
    }



    type PaginatedVideosResult{
        docs:[ISeasonVideoResponse]
        pageInfo:PageInfo
    }
   
    type IFileResponse{
        key:String
        url:String
        type:IPictureType
    }
    
    input IVideoUpload{
        title:String
        description:String
        rawVideoKey:[String],
        type:IVideoType
        seasonId:ID
    }

    
    
    type myFiles{
        _id:ID
        type: String
        userId: ID
        key:String
        uploaded:Boolean
        uploadFor:IUploadFor
        createdAt:DateTime
        updatedAt:DateTime
        fileUrl:String
    }
    
    enum IUploadFor{
        housemate_pix
        feature_video
        profile_pix
    }
    
    enum IVideoType{
    premium
    freemium
    }
    type requestFileUpload {
        _id: ID!
        url: String!
        fields: requestFileUploadFields!
    }


    type requestFileUploadFields {
        key: String!
        bucket: String!
        acl: String!
        XAmzAlgorithm: String!
        XAmzCredential: String!
        XAmzDate: String!
        Policy: String!
        XAmzSignature: String!
    }
    enum fileEnum{
        pdf
        jpg
        png
        jpeg
        mp4
        mov
        vmv
        mp3
        gif
        xls
        xlsx
    }
    enum fileEnumImages{
        jpg
        png
        jpeg
    }
    
    type ISeasonResponse{
        _id:ID!
        description: String
        title: String
        subTitle:String
        slug: String
        isActive: Boolean
        createdAt:DateTime
        updatedAt:DateTime
        
    }
  
    input createSeasonInput {
        title: String!
        subTitle:String
        description:String!
    }

    input updateSeasonInput {
        seasonId: ID!
        title: String!
        description: String!
    }

    enum UnitEnum {
        min
        hour
        day 
        week
        month
        year
    }
    
    input IPricingInput{
        seasonId: ID!
        amount:Float!
        discount: Float!
        unit: UnitEnum!
        duration: Int!
    }

    input IUpdatePricingInput{
        pricingId:ID!
        amount:Float
        discount: Float
        unit: UnitEnum
        duration: Int
    }


    type IPricingResponse{
        _id:ID!
        seasonId: ID
        amount: Float
        discount: Float
        unit: UnitEnum
        duration: Int
        disable:Boolean
        createdAt:DateTime
        updatedAt:DateTime
    }
    enum ProcessingMediaStatus {
    pending
    processed
    queued
    processing
    failed 
    canceled
    }
    type ISeasonVideoResponse {
        _id:ID
        title:String
        description:String
        type:IVideoType
        seasonId:ID
        dateProcessed: DateTime
        isActive: Boolean
        mediaProcessingStatus:ProcessingMediaStatus
        signedUrl: String
        thumbnailUrl:String
        likes:Int
        unlikes:Int
        reaction:IReactionType
        rawVideoKey:String
        createdAt:DateTime
        UpdatedAt:DateTime
    }

    enum IReactionEnum{
        like
        dislike
        unlike
        undislike
        neutral
    }
    type IReactionType {
    reactionType: IReactionEnum
    user:String
    }

    type UserRole {
        type: String
        total: Int
    }

    type VideoUpload {
        type: String
        total: Int
    }

    type HousemateStatus {
        status: String
        count: Int
    }

    type Housemate {
        title: String
        totalHousemate: Int
        statuses: JSON
    }

    type PaymentStatus {
        status: String
        totalAmount: JSON
        count: Int
    }

    type Payment {
        usedFor: String
        totalIncome: JSON
        statuses: JSON
    }

    type VoteSeason {
        seasonId: ID
        totalVotes: Int
    }

    type Vote {
        date: String
        totalVotes: Int
        seasons: [VoteSeason]
    }

    type LoveHate {
        seasonId: ID
        seasonTitle: String
        totalLove: Int
        totalHate: Int
    }

    type LoveHateEpisode {
        episodeId: ID
        episodeTitle: String
        totalLove: Int
        totalHate: Int
    }
    type TotalCouples {
        type: String
        total: Int
    }
    
    type TotalCouplesPerSeason {
        type: String
        seasonId: ID
        totalCouples: Int
        totalVotes: Int
    }
    
    type StatisticsData {
        userRoles: [UserRole]
        videosUpload: [VideoUpload]
        housemate: [Housemate]
        payment: [Payment]
        voteCasted: [Vote]
        loveAndHateCount: [LoveHate]
        loveAndHavePerEpisode: [LoveHateEpisode]
        totalCouples: TotalCouples
        totalCouplesPerSeason: [TotalCouplesPerSeason]
    }

    type StatisticsResult {
        message: String
        data: StatisticsData
        error: String
    }
`;

export default SeasonType;
