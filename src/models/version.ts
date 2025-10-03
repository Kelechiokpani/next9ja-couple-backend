import mongoose, { Schema, Document } from 'mongoose';

// Define the platform enum
export enum PlatformEnum {
    IOS = "ios",
    ANDROID = "android"
}

// Define the interface for the document
export interface IVersion extends Document {
    platform: PlatformEnum;
    version: string;
    forceUpdate: boolean;
    minimumVersion: string;
    createdAt?: Date;
    updatedAt?: Date;
}

// Define the Mongoose schema
const versionSchema: Schema = new Schema({
    platform: {
        type: String,
        enum: PlatformEnum,
        required: true,
        default:PlatformEnum.ANDROID
    },
    version: {
        type: String,
        required: true
    },

    forceUpdate: {
        type: Boolean,
        default: false
    },

    minimumVersion: {
        type: String,
        required: true,
        default: '1.0.0'
    }

}, {
    timestamps: true
});


const AppVersion = mongoose.model<IVersion>('app_version', versionSchema);
export default AppVersion;
