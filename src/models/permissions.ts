import { Document, model, ObjectId, Schema, Types } from 'mongoose';
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";

export interface IPermission extends Document {
   method: string
    description: String
    title: string
    disable:boolean
    display:boolean,
    group:string,
}

const PermissionSchema = new Schema<IPermission>({
    method: {
        type: String
    },

    description: {
        type: String,
        required: true,
        index: true
    },


    title: {
        type: String,
        required: true,
        lowercase: true,
        unique: true
    },

    disable: {
        type: Boolean,
        required: true,
        default:false
    },

    group:{
        type:String
    },

    display:{
        type:Boolean
    }



}, {
    timestamps: true,
    versionKey: false,

});




export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_permissions' : "permissions";
    const permissionbModel =  model<IPermission>(collectionName, PermissionSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        permissionbModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return permissionbModel
}
