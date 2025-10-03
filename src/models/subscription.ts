import { Document, Model, model, ObjectId, PaginateModel, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";
import {Decimal128} from "mongodb";
import {IUnitType} from "./pricing.js";



export interface ISub extends Document {
    type: "premium" | "freemium"
    seasonId: ObjectId
    userId:ObjectId
    amount:Decimal128,
    paymentId:ObjectId,
    unit:IUnitType
    duration:number;
    startDate: Date;
    endDate: Date;
}


interface ISubDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const subSchema = new Schema<ISub>({

        type:{
            type: String,
            enum: ['premium', 'freemium' ],
            default: "freemium",
            required: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            required: true,
            index:true
        },

        seasonId: {
            type: Schema.Types.ObjectId,
            index:true,
        },

        paymentId:{
            type: Schema.Types.ObjectId,
        },

        startDate:{
            type: Date
        },

        endDate:{
            type:Date
        },
        amount:{
            type:Decimal128,
            required:true,
            default:0
        },
        unit:{
            type:String,
            enum:Object.values(IUnitType),
        },
    duration:{
            type:Number
    },

    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: { virtuals: true, versionKey: false },
    });

subSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_subscriptions' : "subscriptions"
    const submodel =  model<ISub, ISubDoc<ISub>>(collectionName, subSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        submodel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return submodel
}
