import {Document, Model, model, ObjectId, PaginateModel, Schema} from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2'
import eventEmitter, {RunIndexSync} from "../helpers/eventEmitter.js";


export type IUploadFor = 'housemate_pix' | 'feature_video' | 'profile_pix'

export interface IFile extends Document {
  type: string
  userId: ObjectId
  uploaded: boolean
  uploadFor: 'housemate_pix' | 'feature_video' | 'profile_pix' | 'post_upload'
  key: string
  createdAt?: Date
  updatedAt?: Date
  url?: string,
  thumbnailUrl: string
}


interface IFileDoc<T extends Document> extends Model<T>, PaginateModel<T> {
}

const fileSchema = new Schema<IFile>({

    key: {
      type: String,
      trim: true
    },

    uploadFor: {
      type: String,
      enum: ['housemate_pix', 'feature_video', 'profile_pix', 'post_upload'],
      required: true,
      default: 'housemate_pix'
    },

    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true
    },

    type: {
      type: String,
      trim: true,
      required: true
    },

    thumbnailUrl: {
      type: String,

    },
    uploaded: {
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
  });

fileSchema.plugin(mongoosePaginate);

export default function (isTest: boolean = false) {
  if (isTest === undefined || isTest === null) throw new Error('Invalid environment')
  const collectionName = isTest ? 'test_files' : "files"
  const fileModel = model<IFile, IFileDoc<IFile>>(collectionName, fileSchema, collectionName);
  eventEmitter.on(RunIndexSync, () => {
    fileModel.ensureIndexes()
      .then((value) => console.log(`${collectionName}:`, 'synchronized successfully'))
      .catch((reason) => console.error(reason));
  });


  return fileModel
}
