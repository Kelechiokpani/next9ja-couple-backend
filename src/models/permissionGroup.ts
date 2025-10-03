import { Document, model, ObjectId, Schema, Types } from 'mongoose';
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";

export interface IPermissionGroup extends Document {
    permissions: ObjectId[]
    title: string
    disable:boolean
    description:string
}

const PermissionSchema = new Schema<IPermissionGroup>({
    permissions: {
        type: [{ type: Schema.Types.ObjectId}],
    },

    description: {
        type:String,
        required:true,
    },

    title: {
        type: String,
        required: true,
        unique: true
    },

    disable: {
        type: Boolean,
        required: true,
        default:false
    },


}, {
    timestamps: true,
    versionKey: false,

});

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_permission_groups' : "permission_groups";
    const permissionbModel =  model<IPermissionGroup>(collectionName, PermissionSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        permissionbModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return permissionbModel
}
