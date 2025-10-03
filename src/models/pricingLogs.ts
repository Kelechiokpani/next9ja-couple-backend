import { Document, Model, model, ObjectId, PaginateModel, Schema, Mixed } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";



export interface IPricingLogs extends Document {
    logs: Mixed
}


interface IPricingLogsDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const pricingLogsSchema = new Schema<IPricingLogs>({
        logs: {
            type: Schema.Types.Mixed,
            required: true,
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

pricingLogsSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_pricing_logs' : "pricing_logs"
    const smsLogModel=  model<IPricingLogs, IPricingLogsDoc<IPricingLogs>>(collectionName, pricingLogsSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        smsLogModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return smsLogModel
}
