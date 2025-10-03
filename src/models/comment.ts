import { Document, Model, model, ObjectId, Schema, PipelineStage } from 'mongoose';
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';
import eventEmitter, { RunIndexSync } from '../helpers/eventEmitter.js';
import {ReactionType} from "./reactions.js";

export interface IComment extends Document {
    message: string;
    seasonId: ObjectId;
    userId: ObjectId;
    videoId: ObjectId;
    likes:number
    unlikes:number
    username:string
    deleted:boolean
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
    videoId: {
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
    },
    username: {
        type: String,
        required: true,
        trim: true,
        index:true
    },
    likes: {
        type: Number,
        default: 0,
    },
    unlikes: {
        type: Number,
        default: 0,
    },

    deleted:{
        type:Boolean,
        default:false,
        select:false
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
    const collectionName = isTest ? 'test_comments' : 'comments';
    const commentModel = model<IComment, ICommentDoc<IComment>>(collectionName, commentSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        commentModel.ensureIndexes()
            .then(() => console.log(`${collectionName}: synchronized successfully`))
            .catch((reason) => console.error(reason));
    });

    return commentModel;
}
