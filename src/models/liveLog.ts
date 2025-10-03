import { Document, Model, model, Schema } from 'mongoose';
import eventEmitter, { RunIndexSync } from "../helpers/eventEmitter.js";

export interface IUserStream extends Document {
    ip: string;
    date: Date;
    count: number;
}

interface IUserStreamDoc extends Model<IUserStream> {
}

const userStreamSchema = new Schema<IUserStream>({
    ip: { type: String, required: true },
    date: { type: Date, required: true },
    count: { type: Number, default: 1 },
}, { timestamps: true });

const UserStream = model<IUserStream, IUserStreamDoc>('UserStream', userStreamSchema);

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment');
    const collectionName = isTest ? 'test_user_streams' : 'user_streams';
    const userModel = model<IUserStream, IUserStreamDoc>(collectionName, userStreamSchema, collectionName);

    eventEmitter.on(RunIndexSync, () => {
        userModel.ensureIndexes()
            .then(() => console.log(`${collectionName}: synchronized successfully`))
            .catch((reason) => console.error(reason));
    });

    return userModel;
}
