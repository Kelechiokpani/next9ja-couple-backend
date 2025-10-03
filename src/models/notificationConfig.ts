import { Schema, Document, model, ObjectId, PaginateModel, Model } from 'mongoose';
import eventEmitter, { RunIndexSync } from '../helpers/eventEmitter.js';
import { Decimal128 } from 'mongodb';

// Define the Notification Config Interface
export interface INotification  {
  deviceToken: string;
  deviceId: string
}
export interface INotificationConfig extends Document {
  userId: ObjectId;
  devices: Array<INotification>;
  updatedAt?: Date;
  createdAt?: Date;
}

// Define the Schema for Notification Config
const NotificationConfigSchema: Schema = new Schema({}, {
  strict:false
});

// Define a Model Interface for Notification Config
interface INotificationConfigDoc<T extends Document> extends Model<T>, PaginateModel<T> {}

// Create and Export the Notification Config Model
export default function (isTest: boolean = false) {
  if (isTest === undefined || isTest === null) throw new Error('Invalid environment');

  const collectionName = isTest ? 'test_notification_configs' : 'notification_configs';
  const notificationConfigModel = model<INotificationConfig, INotificationConfigDoc<INotificationConfig>>(collectionName, NotificationConfigSchema, collectionName);

  // Set up event handling for indexing
  eventEmitter.on(RunIndexSync, () => {
    notificationConfigModel.ensureIndexes()
      .then(() => console.log(`${collectionName}: synchronized successfully`))
      .catch((reason) => console.error(reason));
  });

  return notificationConfigModel;
}
