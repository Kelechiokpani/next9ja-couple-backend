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

export interface IReaction extends Document {
    userId: ObjectId;
    commentId?: ObjectId;
    replyId?: ObjectId;
    reactionType: ReactionType;
    previousState:ReactionType

}

interface IReactionDoc<T extends Document> extends Model<T>, PaginateModel<T> {}

const reactionSchema = new Schema<IReaction>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            required: true,
            index: true
        },
        commentId: {
            type: Schema.Types.ObjectId,
            index: true
        },
        replyId: {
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

reactionSchema.plugin(mongoosePaginate);
reactionSchema.index({ userId: 1, commentId: 1, replyId: 1 }, { unique: true });

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_reactions' : 'reactions';
    const reactionModel = model<IReaction, IReactionDoc<IReaction>>(collectionName, reactionSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        reactionModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });

    return reactionModel;
}
