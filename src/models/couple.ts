import {Document, Model, model, ObjectId, PaginateModel, Schema} from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";

export enum CoupleStatus {
    COUPLED = "coupled",
    UNCOUPLED = "uncoupled"
}
// Interface for Couple Schema
export interface ICouple extends Document {
    housemate1: ObjectId;
    housemate2: ObjectId;
    votes: number;
    status: CoupleStatus;
    coupledAt: Date;
    seasonId: ObjectId;
    uncoupledAt?: Date;
}

// Enum for Couple Status


// Interface for the Couple model
interface ICoupleDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

// Couple Schema
const coupleSchema = new Schema<ICouple>({
    housemate1: {
        type: Schema.Types.ObjectId,
        required: true
    },
    housemate2: {
        type: Schema.Types.ObjectId,
        required: true
    },
    votes: {
        type: Number,
        default: 0
    },
    seasonId:{
        type: Schema.Types.ObjectId,
        required: true
    },
    status: {
        type: String,
        enum: CoupleStatus,
        default: CoupleStatus.COUPLED
    },
    coupledAt: {
        type: Date,
        default: new Date()
    },
    uncoupledAt: {
        type: Date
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
    },
    autoIndex: true
});

coupleSchema.plugin(mongoosePaginate);


export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_couples' : "couples";
    const coupleModel = model<ICouple, ICoupleDoc<ICouple>>(collectionName, coupleSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        coupleModel.ensureIndexes()
            .then(() => console.log(`${collectionName}: synchronized successfully`))
            .catch((reason) => console.error(reason));
    });

    return coupleModel;
}
