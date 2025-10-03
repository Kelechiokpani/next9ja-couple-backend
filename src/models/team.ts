import { Schema, Document, model, ObjectId, PaginateModel, Model } from 'mongoose';
import eventEmitter,{ RunIndexSync } from '../helpers/eventEmitter.js';



export interface IInvitedUser extends Document {
    invitedBy:ObjectId
    permissionGroups:[ObjectId]
    disable:Boolean
    otp?:string
    username:string
    phoneNumber:string
    verified:boolean
    email:string
    role:'admin' | 'staff'
}


interface IInvitedUserDoc<T extends Document> extends Model<T>, PaginateModel<T> { }

const InvitedUserSchema: Schema = new Schema<IInvitedUser>({


        invitedBy: {
            type: Schema.Types.ObjectId,
            required:true
        },



        permissionGroups:{
            type:[{type:Schema.Types.ObjectId}],
        },

        otp:{
            type:String,
        },

        email:{
            type:String,
            required:true
        },

        phoneNumber:{
            type:String,

        },

        username:{
            type:String,

        },

        disable:{
            type:Boolean,
            default:false
        },

        verified:{
            type:Boolean,
            default:false
        },
    role:{
            type:String,
        enum:['staff','admin'],
    }

    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: { virtuals: true, versionKey: false },
    }
);

InvitedUserSchema.index({ invitedBy:1,email:1 },{ unique:true })
export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_invited_users' : "invited_users";
    const invited=  model<IInvitedUser, IInvitedUserDoc<IInvitedUser>>(collectionName, InvitedUserSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        invited.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return invited
}

