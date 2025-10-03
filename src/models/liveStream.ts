import {Document, Model, model, ObjectId, PaginateModel, PipelineStage, Schema} from 'mongoose';

import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";

export interface ILiveStream extends Document {
    title: string
    description: string
    slug: string
    isLive: boolean
    seasonId: ObjectId
    stat: any
    ffmpegLog: any
    session: string

}


interface ILiveStreamDoc<T extends Document> extends Model<T> {
    aggregatePaginate: (pipeline: PipelineStage[], options: any) => Promise<any>;
}


const liveStreamSchema = new Schema<ILiveStream>({
        title: {
            type: String,
            required: true,
        },

        description: {
            type: String,
            required: true,
        },

        isLive: {
            type: Boolean,
            required: true,
        },

        seasonId: {
            type: Schema.Types.ObjectId,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        ffmpegLog: {
            type: Schema.Types.Mixed,
        },
        session: {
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
        toJSON: {virtuals: true, versionKey: false},
    });

liveStreamSchema.plugin(mongooseAggregatePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_live_streams' : "live_streams"
    const videoModel = model<ILiveStream, ILiveStreamDoc<ILiveStream>>(collectionName, liveStreamSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        videoModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return videoModel
}
