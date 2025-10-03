import {Document, Model, model, ObjectId, PaginateModel, Schema} from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";


interface ISocials {
    type: 'instagram' | 'tiktok' | 'twitter',
    url: string
}

export enum HousemateStatus {
    IN_HOUSEMATE = "in_housemate",
    EVICTED = "evicted",
    WINNER = "winner",
    UP_FOR_EVICTION = "up_for_eviction",
}

export interface IHousemate extends Document {
    firstName: string
    lastName: string
    phoneNumber: string
    email: string
    description: string
    isActive: boolean
    status: HousemateStatus
    socials: ISocials[]
    pictures: IPicture[]
    country: string
    city: string
    totalVotes: number
    seasonId: ObjectId
    isCoupled:boolean

}
export enum IPictureEnum {
    Portrait = 'portrait',
    Landscape = 'landscape'

}
export interface IPicture {
    key:string,
    type:IPictureEnum
}


interface IHousemateDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const PictureSchema = new Schema<IPicture>({
    type: {
        type: String,
        enum: IPictureEnum,
        default: IPictureEnum.Portrait
    },
    key: {
        type: String
    },
})

const housemateSchema = new Schema<IHousemate>({

        phoneNumber: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        email: {
            type: String,
            required: true,
            index: true
        },

        isActive: {
            type: Boolean,
            required: true,
            default: true
        },

        status: {
            type: String,
            required: true,
            enum: HousemateStatus,
            default: HousemateStatus.IN_HOUSEMATE,
        },

        firstName: {
            type: String,
            index: true
        },

        lastName: {
            type: String,
            index: true
        },

        socials: {
            type: [{
                type: {
                    type: String,
                    enum: ['instagram', 'tiktok', 'twitter'],
                },
                url: {
                    type: String
                },
            }],
        },

        pictures: [PictureSchema],
        description: {
            type: String,
        },

        country: {
            type: String,
            required: true,
        },

        city: {
            type: String,
            required: true,
        },

        seasonId: {
            type: Schema.Types.ObjectId,
            required: true
        },

        totalVotes: {
            type: Number,
            default: 0
        },
        isCoupled:{type:Boolean,

        }

    },
    {
        versionKey: false,
        timestamps: true,
        toObject: {
            virtuals: true,
        },
        toJSON: {virtuals: true, versionKey: false},
        autoIndex: true
    });

housemateSchema.plugin(mongoosePaginate);
housemateSchema.index({seasonId: 1, phoneNumber: 1}, {unique: true})
housemateSchema.index({email: 1, seasonId: 1}, {unique: true})

export default function (isTest: boolean = false) {
    if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
    const collectionName = isTest ? 'test_housemates' : "housemates"
    const householdModel = model<IHousemate, IHousemateDoc<IHousemate>>(collectionName, housemateSchema, collectionName);
    eventEmitter.on(RunIndexSync, () => {
        householdModel.ensureIndexes()
            .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
            .catch((reason) => console.error(reason));
    });


    return householdModel
}
