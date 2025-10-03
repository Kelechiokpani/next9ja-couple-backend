import { Document, Model, Schema, model, PaginateModel } from "mongoose";
import mongoosePaginate from 'mongoose-paginate-v2'

export interface ITemplate extends Document {
    slug: string;
    title: string;
    fields: string[],
    htmlBody: string;
    testSecretKey: string;
    secretKey: string;
    disabled?: boolean,
    createAt?: Date;
    updateAt?: Date;
}

interface ITemplateDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}


const TemplateSchema: Schema = new Schema({
    slug: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },

    title: {
        type: String,
        required: true,
        trim: true
    },

    fields: {
        type: Array<String>,
        required: true
    },

    htmlBody: {
        type: String,
        required: true
    },



    disabled: {
        type: Boolean,
        default: false
    },


}, {
    versionKey: false,
    timestamps: true,
    toObject: {
        virtuals: true,
    },
    toJSON: { virtuals: true, versionKey: false },
}
)

TemplateSchema.plugin(mongoosePaginate);

export default function (isTest?: boolean) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_template' : "template";
    return model<ITemplate, ITemplateDoc<ITemplate>>(collectionName, TemplateSchema, collectionName);
}