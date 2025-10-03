import {model, Schema, Document, ObjectId} from "mongoose";

export interface ISeasonCountry extends Document {
    seasonId: ObjectId
    countryId: ObjectId
    isActive: boolean
}

const seasnCountrySchema = new Schema<ISeasonCountry>(
    {
        seasonId: {
            type: Schema.Types.ObjectId,
            required: true,
            index: true,
            trim:true
        },
        countryId: {
            type: Schema.Types.ObjectId,
            index: true,
            trim:true
        },
        isActive: {
            type: Boolean,
            default: true,
        }
    },
    {
        versionKey: false,
        timestamps: true,
    }

);
seasnCountrySchema.index({ seasonId: 1, countryId: 1 }, { unique: true });
export default model<ISeasonCountry>("season_countries", seasnCountrySchema);

