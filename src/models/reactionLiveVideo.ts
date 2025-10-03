import { Document, Schema, model, Model, PaginateModel, ObjectId } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import eventEmitter, { RunIndexSync } from '../helpers/eventEmitter.js';

export enum ReactionType {
    LIKE = 'like',
    UNLIKE = 'unlike',
    DISLIKE='dislike',
    UNDISLIKE='undislike',
    NEUTRAL='neutral'
}

export interface IVIdeoReaction extends Document {
    userId: ObjectId;
    videoId?:ObjectId;
    reactionType: ReactionType;
    previousState:ReactionType

}

interface IVideoReactionDoc<T extends Document> extends Model<T>, PaginateModel<T> {}

const videoReactionSchema = new Schema<IVIdeoReaction>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            required: true,
            index: true
        },
        videoId: {
            type: Schema.Types.ObjectId,
            index: true,
        },
        reactionType: {
            type: String,
            enum: ReactionType,
            required: true
        },
        previousState:{
            type:String,
            enum:ReactionType
        }
    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true
        },
        toJSON: {
            virtuals: true,
            versionKey: false
        },
        autoIndex: true
    }
);

videoReactionSchema.plugin(mongoosePaginate);
videoReactionSchema.index({ userId: 1, videoId:1 }, { unique: true });

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_reaction_to_video' : 'reaction_to_video';
    const videoReactionModel = model<IVIdeoReaction, IVideoReactionDoc<IVIdeoReaction>>(collectionName, videoReactionSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        videoReactionModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });

    return videoReactionModel;
}
