import { Document, Model, model, ObjectId, PaginateModel, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";



export interface ISeason extends Document {
    description: string
    subTitle:string
    title: string
    slug: string
    isActive: boolean

}


interface ISeasonDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const seasonSchema = new Schema<ISeason>({

        title: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

      subTitle: {
                type: String,
                required: true,
                trim: true
            },


        description: {
            type: String,
            required: true,
            unique: true
        },
        isActive: {
            type: Boolean,
            required: true,
            default: false
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: { virtuals: true, versionKey: false },
    });

seasonSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_seasons' : "seasons"
    const seasonModel=  model<ISeason, ISeasonDoc<ISeason>>(collectionName, seasonSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        seasonModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return seasonModel
}
