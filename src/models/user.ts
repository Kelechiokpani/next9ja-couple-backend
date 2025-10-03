import {Document, Model, model, ObjectId, PaginateModel, Schema} from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";
import {ISub} from "./subscription.js";


export interface IUser extends Document {
    _id:string
    username: string
    firstName: string
    lastName: string
    phoneNumber: string
    phoneVerified: boolean
    isActive: boolean
    lastLogin: Date,
    password?: string,
    email?: string,
    role: "user" | 'admin' | 'housemate' | 'staff'
    otp: string | undefined
    profilePix: string
    retries: number
    otpCreationTime: Date | ''
    otpRetryTime: Date | ''
    sub?: ISub
    stage: 'otp' | 'email'
    permissionGroups: [ObjectId]
    updatedAt: Date
    createdAT: Date
    countryId: ObjectId
    deleted: Boolean
}


interface IUserDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const userSchema = new Schema<IUser>({

        username: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
            lowercase: true,
        },

        email: {
            type: String,
            trim: true,
            unique: true,
        },

        retries: {
            type: Number,
            max: 3
        },

        phoneNumber: {
            type: String,
            required: true,
            unique: true,
            index: true
        },

        isActive: {
            type: Boolean,
            required: true,
            default: true
        },

        firstName: {
            type: String,
            index: true
        },

        permissionGroups: [{type: Schema.Types.ObjectId}],

        lastName: {
            type: String,
            index: true
        },
        password: {
            type: String
        },

        phoneVerified: {
            type: Boolean,
            default: false
        },
        stage: {
            type: String,
            enum: ['otp', 'email']
        },

        otp: {
            type: String,
        },

        otpCreationTime: {
            type: Date,
        },

        otpRetryTime: {
            type: Date
        },

        role: {
            type: String,
            enum: ['user', 'admin', 'housemate', 'staff'],
            default: 'user'
        },
        lastLogin: {
            type: Date,
        },

        profilePix: {
            type: String,
        },

        countryId: {
            type: Schema.Types.ObjectId,
        },

        deleted: {
            type: Boolean,
            default:false
        }

    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: {virtuals: true, versionKey: false},
    });

userSchema.plugin(mongoosePaginate);

userSchema.index({username: 1, phoneNumber: 1}, {unique: true})
userSchema.index({email: 1, username: 1}, {unique: true})

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_users' : "users"
    const userModel = model<IUser, IUserDoc<IUser>>(collectionName, userSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        userModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return userModel
}
