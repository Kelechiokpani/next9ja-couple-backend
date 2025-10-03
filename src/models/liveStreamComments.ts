import { Document, Model, model, ObjectId, Schema, PipelineStage } from 'mongoose';
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';
import eventEmitter, { RunIndexSync } from '../helpers/eventEmitter.js';

export interface IComment extends Document {
    message: string;
    seasonId: ObjectId;
    userId: ObjectId;
    streamId: ObjectId
    username:string
}

interface ICommentDoc<T extends Document> extends Model<T> {
    aggregatePaginate: (pipeline: PipelineStage[], options: any) => Promise<any>;
}

const commentSchema = new Schema<IComment>({

    message: {
        type: String,
        required: true,
        trim: true,
    },

    username: {
        type: String,
        required: true,
        trim: true,
        index:true
    },

    streamId: {
        type: Schema.Types.ObjectId,
        index: true,
    },

    seasonId: {
        type: Schema.Types.ObjectId,
        required: true,
        index: true,
    },

    userId: {
        type: Schema.Types.ObjectId,
        required: true,
        index: true,
    }

}, {
    versionKey: false,
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true, versionKey: false },
});

commentSchema.plugin(mongooseAggregatePaginate);


export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_live_comments' : 'live_comments';
    const commentModel = model<IComment, ICommentDoc<IComment>>(collectionName, commentSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        commentModel.ensureIndexes()
            .then(() => console.log(`${collectionName}: synchronized successfully`))
            .catch((reason) => console.error(reason));
    });

    return commentModel;
}
