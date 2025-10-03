import { Document, Model, model, ObjectId, PaginateModel, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";



export interface IVote extends Document {
    vote: number
    seasonId: ObjectId
    housemateId:ObjectId
}


interface IVoteDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const voteSchema = new Schema<IVote>({

        vote:{
            type: Number,
            default: 0,
            required: true,
        },

        housemateId: {
            type: Schema.Types.ObjectId,
            required: true,
            index:true
        },

        seasonId: {
            type: Schema.Types.ObjectId,
            required: true,
            index:true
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

voteSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_votes' : "votes"
    const voteModel =  model<IVote, IVoteDoc<IVote>>(collectionName, voteSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        voteModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return voteModel
}
