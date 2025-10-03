import  gql  from "graphql-tag";

const HousemateType = gql`
    extend type Query {
        getAllHousemates: [IHousemateTwoResponse]!
        getHousemateById(housemateId:ID!): IHousemateResponse
        getAllSeasonsHousemates(seasonId:ID! status:IHousemateStatusEnum): [IHousemateResponse]
        getAllCouples(seasonId:ID! ): JSON
        getCoupleById(coupleId:ID! ): JSON
        getCurrentSeasonHousemate:[IHousemateResponse]
    }

    extend type Mutation {
        addHousemate(data: createHousemateInput!): String!
        disableOrEnableHousemate(housemateId: ID! isActive: Boolean!):String
        updateHousemate(data:updateHousemateInput): String!
        updateHousemateEvictionStatus(housemateId:ID! status:IHousemateStatusEnum):String!
        EvictHousemate(housemateId:ID!):String!
        coupleHousemates(seasonId:ID! housemateId2:ID! housemateId1:ID! ): String!
        unCoupleHousemates(coupleId:ID! ): String!
    }

    type CoupleResponse {
        housemate1:ID
        housemate2:ID
        uncoupledAt:DateTime
        coupledAt:DateTime
        createdAt:DateTime
        updatedAt:DateTime
        status:String
        vote:Int
        housemate1Details:IHousemateResponse
        housemate2Details:IHousemateResponse
    }

    enum IHousemateStatusEnum {
        winner
        evicted
        in_housemate
        up_for_eviction
    }
    type IHousemateResponse{
        _id:ID!
        firstName: String!
        lastName: String!
        phoneNumber: String!
        email: String!
        isActive: Boolean!
        pictures: [IPictureType]
        description:String
        socials:[ISocials]
        country: String
        city: String!
        season:ISeasonResponse!
        status:IHousemateStatusEnum
        createdAt:DateTime!
        updatedAt:DateTime!

    }
    
    
   

    type IHousemateTwoResponse{
        _id:ID!
        firstName: String!
        lastName: String!
        phoneNumber: String!
        email: String!
        isActive: Boolean!
        pictures: [IPictureType]
        description:String
        socials:[ISocials]
        country: String
        city: String!
        season:[ISeasonResponse]!
        status:IHousemateStatusEnum
        createdAt:DateTime!
        updatedAt:DateTime!

    }

    enum ISocialsEnum{
        tiktok
        twitter
        instagram
    }
    input ISocial{
        type:ISocialsEnum
        url:String
    }

    type ISocials{
        type:ISocialsEnum
        url:String
    }

    input IPicturesInput{
        key:String
        type:IPictureTypeEnum
    }
    input createHousemateInput {
        firstName: String!
        lastName: String!
        phoneNumber: String!
        email: String!
        description:String!
        socials:[ISocial]
        pictures: [IPictureTypeInput]
        country: String!
        city: String!
        seasonId:ID!
    }

    type IPictureType{
        type:IPictureTypeEnum,
        key:String
        url:String
    }
    input IPictureTypeInput{
        type:IPictureTypeEnum,
        key:String
        url:String
    }

    enum IPictureTypeEnum {
        landscape
        portrait
    }
   
    input updateHousemateInput {
        firstName: String
        lastName: String
        phoneNumber: String
        email: String
        pictures: [IPictureTypeInput]
        socials:[ISocial]
        description:String
        country: String
        city: String
        seasonId:ID!
        housemateId:ID!
    }
`;

export default HousemateType;
