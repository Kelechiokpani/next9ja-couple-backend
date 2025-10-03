import { Document, Model, model, ObjectId, PaginateModel, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import eventEmitter, { RunIndexSync } from "../helpers/eventEmitter.js";

// Episode interface
export interface IEpisode extends Document {
    title: string;
    description: string;
    seasonId: ObjectId;
    watchCount: number;
    video:ObjectId;
    loveCount: number;
    hateCount: number;
    createdAt: Date;
    updatedAt: Date;
}

// Episode model interface extending Mongoose Model and PaginateModel
interface IEpisodeModel<T extends Document> extends Model<T>, PaginateModel<T> {}

// Episode schema definition
const episodeSchema = new Schema<IEpisode>(
    {
        title: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        seasonId: {
            type: Schema.Types.ObjectId,
            required: true,
        },
        
        video:{
            type: Schema.Types.ObjectId,
        },

        watchCount: {
            type: Number,
            default: 0,
        },

        loveCount: {
            type: Number,
            default: 0,
        },
        hateCount: {
            type: Number,
            default: 0,
        },
    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: {
            virtuals: true,
            versionKey: false,
        },
    }
);

// Add pagination plugin
episodeSchema.plugin(mongoosePaginate);

// Export episode model
export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_episodes' : 'episodes';
    const episodeModel = model<IEpisode, IEpisodeModel<IEpisode>>(collectionName, episodeSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        episodeModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });

    return episodeModel;
}
