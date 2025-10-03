import {Schema, Document, model, ObjectId, PaginateModel, Model} from 'mongoose';
import eventEmitter, {RunIndexSync} from '../helpers/eventEmitter.js';
import { Decimal128 } from 'mongodb';
export enum  IUnitType {
    'min'='min',
    hour= 'hour' ,
    day= 'day' ,
    week= 'week',
    month= 'month',
    year= 'year'
}

export interface IPricing extends Document {
    _id?:ObjectId
    seasonId: ObjectId
    type: "premium"
    amount: Decimal128
    discount: number
    disable: boolean
    unit: IUnitType
    duration: number,
    updatedAt?:Date
    createdAt?:Date
}


interface IPricingDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const IPricingSchema: Schema = new Schema({
        seasonId: {
            type: Schema.Types.ObjectId,
            required: true
        },

        type: {
            type: String,
            enum: ['premium'],
            default: 'premium'
        },

        amount: {
            type: Decimal128,
        },
        discount: {
            type: Number,
            max: 1,
            min: 0,
        },
        duration: {
            type: Number,
        },
        unit: {
            type: String,
            enum:IUnitType
        },

        disable: {
            type: Boolean,
            default: false
        },
    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: {virtuals: true, versionKey: false},
    }
);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_pricings' : "pricings";
    const pricing = model<IPricing, IPricingDoc<IPricing>>(collectionName, IPricingSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        pricing.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return pricing
}

