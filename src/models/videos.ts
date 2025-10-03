import {Document, Model, model, ObjectId, PaginateModel, PipelineStage, Schema} from 'mongoose';

import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';

export enum ProcessingMediaStatus {
    pending = "pending",
    processed = "processed",
    queued = "queued",
    processing = "processing",
    failed = "failed",
    canceled = "canceled",
}

export interface IVideo extends Document {
    dateProcessed: Date
    description: string
    isActive: boolean
    mediaProcessingStatus: ProcessingMediaStatus
    rawVideoKey: string
    seasonId: ObjectId
    thumbnailUrl: string
    signedUrl: string
    slug: string
    title: string
    type: 'freemium' | 'premium'
    uploadedBy: ObjectId
    likes: number
    unlikes: number
    commentCount:number
    createdAt?:Date
    updatedAt?:Date

}

interface ISeasonDoc<T extends Document> extends Model<T> {
    aggregatePaginate: (pipeline: PipelineStage[], options: any) => Promise<any>;
}

const videoSchema = new Schema<IVideo>({
        title: {
            type: String,
            required: true,
            lowercase: true,
            trim:true
        },

        uploadedBy: {
            type: Schema.Types.ObjectId,
            required: true,
        },

        description: {
            type: String,
            required: true,
        },
        isActive: {
            type: Boolean,
            required: true,
            default: true
        },

        dateProcessed: {type: Date, default: new Date()},
        mediaProcessingStatus: {
            type: String,
            required: true,
            default: ProcessingMediaStatus.pending,
            enum: ProcessingMediaStatus
        },

        rawVideoKey: {
            type: String
        },
        seasonId: {
            type: Schema.Types.ObjectId,
        },
        signedUrl: {
            type: String,

        },
        thumbnailUrl: {
            type: String,
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        type: {
            type: String,
            enum: ['freemium', 'premium'],
            required: true
        },
        likes: {
            type: Number,
            default: 0,
        },
        unlikes: {
            type: Number,
            default: 0,
        },
        commentCount:{
            type:Number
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

videoSchema.plugin(mongooseAggregatePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_videos' : "videos"
    const videoModel = model<IVideo, ISeasonDoc<IVideo>>(collectionName, videoSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        videoModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return videoModel
}
