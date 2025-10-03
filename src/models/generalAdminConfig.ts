import { Schema, Document, model, PaginateModel,  } from 'mongoose';

export interface IConfig extends Document {
    inputUrl: string;
}

interface IConfigModel extends PaginateModel<IConfig> {}


const IConfigSchema: Schema = new Schema({
    inputUrl: {
        type: String,
        required: true,
    }
}, {
    versionKey: false,
    timestamps: true,
    toObject: {
        virtuals: true,
    },
    toJSON: {
        virtuals: true,
        versionKey: false
    },
});

const ConfigModel: IConfigModel = model<IConfig, IConfigModel>('configurations', IConfigSchema);

export default ConfigModel;
