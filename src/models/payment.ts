import mongoose, {Document, Model, model, ObjectId, PaginateModel, Schema} from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";
import {Decimal128} from 'mongodb';
import {IUnitType} from "./pricing.js";

interface IPaymentDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

export type typeUsedFor = 'subscription' | "voting"

export enum transactionStatus {
    initialized = "initialized",
    pending = "pending",
    success = "success",
    reversal = "reversal",
    failure = "failure",
    fraud = 'fraud',
}

export interface IPaymentLogs extends Document {
    userId: ObjectId,
    seasonId: ObjectId
    usedFor: typeUsedFor;
    status: transactionStatus,
    totalAmount: Decimal128
    subEndDate: Date
    duration: number
    unit: IUnitType
}

const PaymentSchema = new Schema<IPaymentLogs>({

        userId: {
            type: Schema.Types.ObjectId,
            index: true,
            required: true,
        },

        seasonId: {
            type: Schema.Types.ObjectId,
            index: true,
            required: true,
        },
        status: {
            type: String,
            enum: transactionStatus,
            default: transactionStatus.initialized
        },

        usedFor: {
            type: String,
            enum: ['subscription', 'voting'],
        },

        totalAmount: {
            type: Decimal128,
        },
        subEndDate: Date,

        duration: {
            type: Number
        },

        unit: {
            type: String,
            enum: Object.values(IUnitType)

        },

    },
    {
        versionKey: false,
        timestamps: true,
        toJSON: {virtuals: true, versionKey: false},
    });

PaymentSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName: string = isTest ? 'test_payment_logs' : "payment_logs";
    const payment = model<IPaymentLogs, IPaymentDoc<IPaymentLogs>>(collectionName, PaymentSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        payment.syncIndexes()
            .then((value) => console.log(`${collectionName}:`, 'index sync successful'))
            .catch((reason) => console.error(reason));
    });


    return payment


}
