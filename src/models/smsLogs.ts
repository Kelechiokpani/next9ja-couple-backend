import { Document, Model, model, ObjectId, PaginateModel, Schema, Mixed } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";



export interface ISmsLogs extends Document {
    description: string
    status: 'error' | 'success'
    logs: Mixed
    type:'sms' | 'mail'
}


interface ISmsLogsDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const smsLogsSchema = new Schema<ISmsLogs>({

        description: {
            type: String,
            required: true,
        },

        logs: {
            type: Schema.Types.Mixed,
            required: true,
        },
        status:{
            type: String,
            enum:['error', 'success'],
        },
        type:{
            type: String,
            enum: ['sms', 'mail'],
        }
    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: { virtuals: true, versionKey: false },
    });

smsLogsSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_sms_logs' : "sms_logs"
    const smsLogModel=  model<ISmsLogs, ISmsLogsDoc<ISmsLogs>>(collectionName, smsLogsSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        smsLogModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return smsLogModel
}
