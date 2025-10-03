import {Document } from "mongoose";
import GeneralController from "./helpers/generalController.js";
import MongooseErrorUtils from "./helpers/mongoErrorHandling.js";
import {IUnitType} from "./models/pricing.js";
import {ErrorHandlers} from "./helpers/errorHandlers.js";
import moment from 'moment'
import axiosInstance from "./mediaHandshake/axiosInstance.js";
import {LIVE_STREAMING_BASE_URL} from "./config/config.js";
import {v4 as uuid} from "uuid"
import __Notification, {INotification} from './models/notificationConfig.js'
const { messaging } = fireBaseAdmin
import fireBaseAdmin from "firebase-admin";
import { ObjectId } from 'mongodb';



export default class Base extends GeneralController {
    async handleMongoError(mongo: Promise<Document>): Promise<Document> {
        return new Promise((resolve, reject) => {
            mongo.then((data) => resolve(data))
                .catch((reason) => {
                    reject(MongooseErrorUtils.handleMongooseError(reason));
                });
        });
    }

    isValidPhone(phoneNumber: string) {
        const phoneRegex = /^[0-9]+(\.[0-9]+)?$/g;
        return phoneRegex.test(phoneNumber)
    };

    streamingAPI(token?: string) {
        axiosInstance.interceptors.response.use(function (response) {
            return response
        }, function (error:any) {
            console.log(error)
            return Promise.reject(new ErrorHandlers().ValidationError(error?.response?.data?.message || error?.response?.data?.responseMessage));
        })

        return axiosInstance
    }

    liveStreamingAPI() {
        axiosInstance.defaults.baseURL = LIVE_STREAMING_BASE_URL
        axiosInstance.interceptors.response.use(function (response) {
            return response
        }, function (error:any) {
            console.log(error)
            return Promise.reject(new ErrorHandlers().ValidationError(error?.response?.data?.message || error?.response?.data?.responseMessage));
        })


        return axiosInstance
    }


    generateOTP(): string {
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        return otp;
    }


    calculateSubscription(unit: IUnitType, amount: string, discount: number, duration: number): {
            endDate: Date,
            totalAmount: number
            } {
            const now = moment();
            let totalAmount: string;
            const newUnit = {
                [IUnitType.min]: 'minutes',
                [IUnitType.hour]: 'hours',
                [IUnitType.day]: 'days',
                [IUnitType.week]: 'weeks',
                [IUnitType.month]: 'months',
                [IUnitType.year]: 'years',
            } as const


            const endDate = now.clone().add(duration, newUnit[unit] );

            if (discount > 0) {
                totalAmount = this.bankersRound(Number(amount) * duration * (1 - discount))
            } else {
                totalAmount = this.bankersRound( Number(amount) * duration)
            }
            return {endDate: endDate.toDate(), totalAmount: Number(totalAmount)};
    }

    bankersRound(number: number): string {
        // Function to check if a number is exactly halfway between two integers
        const isHalfway = (num: number) => Math.abs(num - Math.round(num)) === 0.5;

        let rounded: number;
        if (isHalfway(number)) {
            // If the number is halfway, determine if the integer part is even
            if (Math.floor(number) % 2 === 0) {
                rounded = Math.floor(number);
            } else {
                rounded = Math.ceil(number);
            }
        } else {
            // For non-halfway numbers, use standard rounding and apply two decimal rounding here
            rounded = Math.round(number * 100) / 100;
        }

        // Format the rounded number to always have two decimal places
        return rounded.toFixed(2);
    }


    calculateFinalAmount(price: number, decimalFee: number, flatFee: number, feeCap: number, feeWaiverThreshold: number, feeWaiverAmount: number): number {
        const applicableFees = (decimalFee * price) + flatFee;

        if (price < feeWaiverThreshold) {
            return price;
        } else {
            if (applicableFees > feeCap) {
                return price + feeCap;
            } else {
                return ((price + flatFee) / (1 - decimalFee)) + 0.01;
            }
        }
    }



     generateUniqueId():string {
        return uuid();
    }


    /**
     * Send notifications in batches to multiple devices excluding the actor.
     * @param title Title of the notification
     * @param message Body of the notification
     * @param excludeUserId ID of the user to exclude from receiving the notification
     * @param imageUrl Optional image URL
     * @param data Optional additional data
     */
    async sendNotificationToAllUsers(
      title: string,
      message: string,
      excludeUserId: string,
      imageUrl?: string,
      data?: Record<string, any>
    ) {
        // Step 1: Get device tokens excluding the user who performed the action
        const deviceTokens = await this.getDeviceTokensExcludingActor(excludeUserId);

        // Step 2: Batch device tokens to send notifications in chunks
        const batchSize = 500; // Max allowed tokens per Firebase message is 500
        const batchPromises = []; // Array to store all promises

        for (let i = 0; i < deviceTokens.length; i += batchSize) {
            const batchTokens = deviceTokens.slice(i, i + batchSize);

            const messagePayload = {
                notification: {
                    title: title,
                    body: message,
                    imageUrl: imageUrl
                },
                tokens: batchTokens, // Send to the current batch of tokens
                data: this.convertValuesToString(data) || {} // Ensure all data values are strings
            };

            // Add each send operation as a promise to the array
            const batchPromise = messaging().sendEachForMulticast(messagePayload)
              .then((response:any) => {
                  // console.log(`Batch ${i / batchSize + 1}: Notification sent successfully to ${response.successCount} devices`);
                  if (response.failureCount > 0) {
                      // console.error(`Batch ${i / batchSize + 1}: Failed to send to ${response.failureCount} devices`);
                  }
              })
              .catch((error:any) => {
                  console.error(`Error sending batch ${i / batchSize + 1}:`, error);
              });

            batchPromises.push(batchPromise);
        }

        // Step 3: Fire off all batches concurrently
        await Promise.all(batchPromises); // Wait for all batches to complete (non-blocking in each iteration)

        // console.log("All notification batches sent.");
    }

    async getDeviceTokensExcludingActor(excludeUserId: string): Promise<string[]> {
        // Assuming you have a users collection where devices (with device tokens) are stored
        const users = await __Notification().find({
            userId: { $ne: excludeUserId }, // Exclude the actor
        });

        // Aggregate device tokens
        let deviceTokens: string[] = [];
        for (const user of users) {
            const userDeviceTokens = user?.devices?.map((device: INotification) => device.deviceToken) || [];
            deviceTokens = [...deviceTokens, ...userDeviceTokens];
        }

        return deviceTokens;
    }
    /**
     * Recursively converts all values in an object or array to strings.
     * Handles special types like ObjectId and Date.
     *
     * @param input - The object, array, or value to convert.
     * @returns The object with all values converted to strings.
     */
    convertValuesToString(input: any): any {
        if (input instanceof ObjectId) {
            return input.toString();
        } else if (input instanceof Date) {
            return input.toISOString();
        } else if (typeof input === 'object' && input !== null) {
            if (Array.isArray(input)) {
                return input.map((item) => this.convertValuesToString(item));
            } else {
                const newObj: { [key: string]: any } = {};
                for (const key in input) {
                    if (Object.prototype.hasOwnProperty.call(input, key)) {
                        newObj[key] = this.convertValuesToString(input[key]);
                    }
                }
                return newObj;
            }
        } else {
            return String(input);
        }
    }

}
