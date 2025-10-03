import { Document, Model, model, ObjectId, PaginateModel, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";



export interface IService extends Document {
    email: string
    service: string
    disabled: boolean
    secretKey: string
    testSecretKey: string
}


interface IServiceDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const serviceSchema = new Schema<IService>({

    service: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true
    },
    disabled: {
        type: Boolean,
        required: true,
        default: false
    },

    secretKey: {
        type: String,
        required: true,
        unique: true,
        index: true
    },

    testSecretKey: {
        type: String,
        required: true,
        index: true,
        unique: true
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

serviceSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_services' : undefined
    const serviceModel=  model<IService, IServiceDoc<IService>>('services', serviceSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        serviceModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return serviceModel
}
