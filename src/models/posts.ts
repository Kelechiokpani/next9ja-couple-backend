import {Document, Model, model, Schema, PipelineStage, ObjectId} from 'mongoose';
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';
import eventEmitter, { RunIndexSync } from '../helpers/eventEmitter.js';


export enum ITypeEnum {
  Post='post',
  Ads='ads'

}

// Define the interface for Post document
export interface IPost extends Document {
  userId: Schema.Types.ObjectId;
  message: string;
  likes:number
  unlikes:number
  uploads: ObjectId[];
  deleted:boolean
  views?:number
  type:ITypeEnum
  startDate:Date
  stopDate:Date
  timePerDay:number
  perUserPerDay:number
  expectedTotalView:number
}


// Define the interface for the Post Model with pagination
interface IPostModel extends Model<IPost> {
  aggregatePaginate(pipeline: PipelineStage[], options: any): Promise<any>;
}

// Define the Post schema
const postSchema = new Schema<IPost>({
  userId:{
    type: Schema.Types.ObjectId,
    required:true,
  },

  type:{
    type: String,
    enum:ITypeEnum,
    default:ITypeEnum.Post
  },

  startDate:{
    type:Date
  },

  stopDate:{
    type:Date
  },

  timePerDay:{
    type:Number
  },
  perUserPerDay:{
    type:Number
  },

  deleted: {
    type:Boolean,
    default:false
  },
  expectedTotalView:{
    type:Number,
  },


}, {
  strict:false,
  timestamps:true
});

// Add pagination plugin to the schema
postSchema.plugin(mongooseAggregatePaginate);

// Function to get the Post model
export default function getPostModel(isTest: boolean = false): IPostModel {
  if (isTest === undefined || isTest === null) {
    throw new Error('Invalid environment');
  }

  const collectionName = isTest ? 'test_posts' : 'posts';
  const postModel = model<IPost, IPostModel>(collectionName, postSchema, collectionName);

  eventEmitter.on(RunIndexSync, () => {
    postModel.ensureIndexes()
      .then(() => console.log(`${collectionName}: synchronized successfully`))
      .catch((reason) => console.error(`Index synchronization failed: ${reason}`));
  });

  return postModel;
}
