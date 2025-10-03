import  gql  from "graphql-tag";
import {ObjectId} from "mongoose";

const SubscriptionType = gql`
    extend type Query {
        getAllSubscriptions(seasonId:ID!): [ISubResponse]
        getSubscriptionById(subId:ID!): ISubResponse
        verifyTransaction(paymentRef: ID!): String!
        gettingAllMySubHistory:[ISubResponseFull]
        getMySeasonSubscription(seasonId:ID):[ISubResponse]
        getCurrentAppVersion(platform:PlatformEnum):IVersionResponse
        getAllVersion:[IVersionResponse]
      
    }

    extend type Mutation {
        addSubscription(data: JSON!): String!
        InitializePayment(seasonId:ID! pricingId:ID!):IPaymentResponse
        createOrUpdateAppVersion(data:IAppVersionInput):IVersionResponse
    }

    type IPaymentResponse{
        ref:String
        publicKey:String
    }
    
    enum ISubTypeEnum {
        premium
        freemium
    }
    
    enum PlatformEnum{
        ios
        android
    }
    
    input IAppVersionInput{
        platform:PlatformEnum
        version:String
        forceUpdate:Boolean
        minimumVersion:String
    }

    type IVersionResponse{
        platform:PlatformEnum
        version:String
        minimumVersion:String
        forceUpdate:Boolean
        updatedAt:DateTime
        createdAt:DateTime
        
    }
    
    type ISubResponse{
        _id:ID
        userId: ID
        amount:String
        type:ISubTypeEnum
        seasonId:ID
        unit:UnitEnum
        duration:Int
        endDate:DateTime
        startDate:DateTime

    }

    type ISubResponseFull{
        _id:ID
        userId: ID
        amount:String
        type:ISubTypeEnum
        endDate:DateTime
        unit:UnitEnum
        duration:Int
        startDate:DateTime
        paymentDetails:JSON
        seasonDetails:JSON

    }
`;

export default SubscriptionType;
