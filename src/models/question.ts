import { Document, Model, model, ObjectId, PaginateModel, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";
import {Decimal128} from "mongodb";

export interface IQuestion extends Document {
    question: string
    options: [string]
    answer: string
    disabled:boolean
    seasonId:ObjectId
    published: boolean
    amount:Decimal128
    startDate:Date
    endDate:Date

}

interface IQuestionDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const questionSchema = new Schema<IQuestion>({

        question: {
            type: String,
            required: true,
            trim: true
        },

        answer: {
            type: String,
            required: true,
            trim: true,
            lower:true
        },

        seasonId:{
          type:Schema.Types.ObjectId,
        },
        options: {
            type: [String],
            required: true,
        },
        disabled: {
            type: Boolean,
            required: true,
            default: false
        },
        startDate:{
            type:Date
        },
    amount:{
            type:Decimal128
    },

        endDate:{
            type:Date
        },

        published: {
            type: Boolean,
            required: true,
            default: false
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

questionSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_questions' : "questions"
    const questionModel =  model<IQuestion, IQuestionDoc<IQuestion>>(collectionName, questionSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        questionModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return questionModel
}
