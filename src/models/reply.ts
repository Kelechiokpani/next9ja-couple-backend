import {Document, Model, model, ObjectId, PaginateModel, PipelineStage, Schema} from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import eventEmitter, { RunIndexSync } from "../helpers/eventEmitter.js";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

export interface IReply extends Document {
    message: string;
    commentId: ObjectId;
    userId: ObjectId;
    replyId:ObjectId,
    likes:number,
    unlikes:number
    username:string
    replyToUsername:string
}


interface IReplyDoc<T extends Document> extends Model<T> {
    aggregatePaginate: (pipeline: PipelineStage[], options: any) => Promise<any>;
}

const replySchema = new Schema<IReply>({
    message: {
        type: String,
        required: true,
        trim: true
    },
    commentId: {
        type: Schema.Types.ObjectId,
        index: true
    },
    replyId:{
        type: Schema.Types.ObjectId,
        index:true
    },
    userId: {
        type: Schema.Types.ObjectId,
        required: true,
        index: true
    },
    likes: {
        type: Number,
        default: 0,
    },
    unlikes: {
        type: Number,
        default: 0,
    },
    username: {
        type: String,
        required: true,
        trim: true,
        index:true
    },
    replyToUsername: {
        type: String,
        required: true,
        trim: true,
        index:true
    },
}, {
    versionKey: false,
    timestamps: true,
    toObject: {
        virtuals: true
    },
    toJSON: {
        virtuals: true,
        versionKey: false
    }
});

replySchema.plugin(mongooseAggregatePaginate);

export default function(isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_replies' : 'replies';
    const replyModel = model<IReply, IReplyDoc<IReply>>(collectionName, replySchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        replyModel.ensureIndexes()
            .then(() => console.log(`${collectionName}: synchronized successfully`))
            .catch((reason) => console.error(reason));
    });

    return replyModel;
}
