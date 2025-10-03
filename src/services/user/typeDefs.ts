import  gql  from "graphql-tag";

const UserType = gql`
    extend type Query {
        getUserProfile: IUser!
        getAllDefaultPermissions:[IPermission]
        getAllPermissionGroups:[PermissionGroup]
        getPermissionGroupById(permissionGroupId:ID!):PermissionGroup
        getAllStaff(role:IRoleEnum):JSON
        getAllInvitedMember:JSON
        getUserById(userId:ID!):JSON
    }

    
    extend type Mutation {
        userRegistration(data: createUserInput!): ILoginRes!
        userLogin(data: ILogin!): IResponse!
        resendInvite(inviteId: String): String!
        verifyLoginOtp(otp:String! userId:ID!):IResponse
        disableOrEnableUser(userId: ID! isActive: Boolean!):String
        updateUser(data:updateUserInput): String!
        mobileLogin(otp:String!  userId:ID!): IMobileResponse!
        completeInvite(data:ICompleteInvite!):String!
        sendInvite(data:InviteInput!):String!
        logOut:String!
        createPermissionGroup(title:String! permissions:[ID!] description:String!):String!
        updatePermissionGroup(permissionGroupId:ID! permissions:[String] descriptions:String title:String):String!
        assignPermissionGroupToUser(permissionGroupId:ID! userId:ID!):String!
        resendOtp(userId:String!):OtpResTime!
        mobilePasswordLogin(usernameOrPhoneNumber:String! password:String!):IMobileResponse
        resetPassword(emailOrPhone:String! channel:OtpChannel!):ILoginRes!
        completeResetPassword(userId:ID! otp:String! password:String!):String!
        updateUserRoleAndPermission(permissions:[String]! role:String userId:ID!):String!
        deleteUser:String
        CheckPassword2FA(password:String!):Boolean
    }
    
    enum OtpChannel{
        email
        phone
    }
    

    type IPermission{
        _id:ID!
        description: String
        title: String
        disable:Boolean
    }

type OtpResTime{
    message:String!
    error:Boolean,
    time:Int
}
    enum IRoleEnum{
        user
        staff
        admin
    }
    type IStaffResponse {
        _id:ID!
        email: String
        lastLogin: DateTime
        phoneNumber:String
        username: String
        role:IRoleEnum
        phoneVerified: Boolean
        isActive:Boolean
        createdAt:DateTime
        updatedAt:DateTime
    }

    type PermissionGroup {
        _id: ID!
        title: String!
        description:String!
        disable: Boolean!
        permissions: [IPermission!]!
        updatedAt:DateTime
        createdAt:DateTime
    }

    enum IRoleType{
        admin
        staff

    }
    input InviteInput{
        email:String!
        role:IRoleType!
        permissionGroups:[String]
    }

    input ICompleteInvite{
        firstName:String!
        lastName:String!
        otp:String!
        phoneNumber:String!
        username:String!
        password:String!
        inviteId:String!
    }
    type IResponse{
        message:String!
        error:Boolean!
        accessToken:String
        stage: String
        userId: String
        username:String
    }

   type InvitedUser {
       _id:ID
        invitedBy:ID
        permission:[String]
        disable:Boolean
        username:String
        phoneNumber:String
        email:String
        role:IRole2
       createdAt: DateTime
       updatedAt: DateTime
    }


    type IMobileResponse{
        message:String!
        error:Boolean!
        accessToken:String
        stage: String
        userId: String
        username:String
    }

    input ILogin{
        usernameOrPhoneNumber:String!
        password:String!
    }

    type ILoginRes{
        message:String!
        error:Boolean!
        userId:ID
    }

    type IUser {
        _id: ID!
        username: String!
        lastName:String
        firstName:String
        role:IRole
        isActive: Boolean!
        phoneNumber: String!
        phoneVerified: Boolean!
        sub:ISub
        profilePix:String
        lastLogin: DateTime
        createdAt: DateTime
        updatedAt: DateTime
    }

    type ISub{
        type:String
        seasonId:ID
        userId:ID
        createdAt: DateTime
        updatedAt: DateTime

    }

    enum IGender{
        male
        female
    }

    enum IRole{
        admin
        user
        housemate
        staff
    }
    input createUserInput {
        phoneNumber: String!
        username:String!
        password:String!
        countryCode:String!
    }

    input updateUserInput {
        userId: ID!
        email:String
        firstName: String
        lastName:String
        username:String
        profilePix: String

    }
    enum IRole2{
        admin
        staff
    }
    

    type PermissionGroup {
        _id: ID
        permissions: [IPermission]
        description: String
        title: String
        disable: Boolean
        createdAt: DateTime
        updatedAt: DateTime
    }


    type User {
    _id: ID
    username: String
    firstName: String
    lastName: String
    phoneNumber: String
    email: String
    role:String
    permissionGroups: [PermissionGroup]
    isActive: Boolean
    lastLogin: DateTime
    profilePix: String
        
    }

`;

export default UserType;
