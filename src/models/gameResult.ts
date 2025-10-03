import { Document, Model, model, ObjectId, PaginateModel, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import eventEmitter, { RunIndexSync } from '../helpers/eventEmitter.js';

export enum IWinner {
    Winner= 'winner',
    Participant= 'participant'
};
export interface IGameResult extends Document {
    userId: ObjectId;
    answer:string;
    seasonId: ObjectId;
    questionId: ObjectId;
    winner:IWinner
}

interface IGameResultDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const gameResultSchema = new Schema<IGameResult>({
    userId: {
        type: Schema.Types.ObjectId,
        required: true
    },
    answer: {
        type: String,
        required: true
    },
    seasonId: {
        type: Schema.Types.ObjectId,
        required: true,
    },

    questionId: {
        type: Schema.Types.ObjectId,
        required: true,
    },
    winner:{
        type:String,
        enum: Object.values(IWinner),
        default: IWinner.Participant,
    }
}, {
    versionKey: false,
    timestamps: true,
    toObject: {
        virtuals: true,
    },
    toJSON: {
        virtuals: true,
        versionKey: false,
    },
});

gameResultSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_game_results' : 'game_results';
    const gameResultModel = model<IGameResult, IGameResultDoc<IGameResult>>(collectionName, gameResultSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        gameResultModel.ensureIndexes()
            .then(() => console.log(`${collectionName}: synchronized successfully`))
            .catch((reason) => console.error(reason));
    });

    return gameResultModel;
}
