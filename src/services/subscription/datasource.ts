import {
    IQuestionUpdateValidation, IQuestionValidation,
    QuestionValidation,
} from '../../validation.js';
import Base from '../../base.js';
import {ErrorHandlers} from '../../helpers/errorHandlers.js';
import __Subscription, {ISub} from "../../models/subscription.js";
import {IUser} from "../../models/user";
import __Payment, {IPaymentLogs, transactionStatus} from "../../models/payment.js";
import __Pricing, {IPricing} from "../../models/pricing.js";
import {Decimal128} from "mongodb";
import PaystackService from "../../helpers/paystack.js";
import mongoose from "mongoose";
import {PAYSTACK_PUBLIC_KEY} from "../../config/config.js";
import AppVersion, {IVersion, PlatformEnum} from "../../models/version.js";


class SubscriptionDatasource extends Base {
    async addSubscription(data: IQuestionValidation): Promise<string> {
        await new QuestionValidation().createQuestion(data);
        await this.handleMongoError(__Subscription().create(data))
        return 'Added successfully'
    }

    async getAllSubscriptions(seasonId: string): Promise<ISub[] | null> {
        const data: ISub[] | null = await __Subscription().find({seasonId});
        return data;
    }

    async getMySeasonSubscription(seasonId: string, userId:string){
        const data: ISub[] | null = await __Subscription().find({userId, seasonId})
        if(!data || !data.length) return null

       const formatedData:any[] =  data.map((item:ISub)=>  {
        return {
            seasonId: item.seasonId,
            userId: item.userId,
            paymentId: item.paymentId,
            startDate: item.startDate,
            endDate: item.endDate,
            type: item.type,
            amount:item.amount.toString()
        }})

        return formatedData
    }

    async getSubscriptionById(questionId: string): Promise<ISub | null> {
        const data: ISub | null = await __Subscription().findOne({_id: questionId});
        return data;
    }

    async InitializePayment(seasonId: string, pricingId: string, user: IUser): Promise<{ ref:string, publicKey:string }> {
        const pricing: IPricing | null = await __Pricing().findOne({_id: pricingId});
        if (!pricing) throw new ErrorHandlers().ValidationError('Unable to perform this operation');

        const {amount, unit, discount, duration} = pricing
        const {totalAmount, endDate} = this.calculateSubscription(unit, amount.toString(), discount, duration)

        const {_id} = await this.handleMongoError(__Payment().create({
            seasonId,
            userId: user._id,
            totalAmount,
            subEndDate: endDate,
            unit,
            duration

        }));
        if (!_id) throw new ErrorHandlers().ValidationError('Unable to initialize payment, try again.');
        return { ref: _id, publicKey:PAYSTACK_PUBLIC_KEY as string }


    }

    async verifyTransaction(paymentRef: string, user: IUser): Promise<string> {

        const isTransaction: IPaymentLogs | null = await __Payment().findOne({_id: paymentRef});
        if (!isTransaction) throw new ErrorHandlers().ValidationError('Unable to perform this operation');

        if (isTransaction.status === transactionStatus.success) return "Payment completed successfully.";
        const incomingPayStackData = await new PaystackService().verifyTransaction(paymentRef)
        const amount = Number(isTransaction.totalAmount.toString()) * 100
        let updateStatus: transactionStatus;
        if (incomingPayStackData.status === transactionStatus.success && amount === incomingPayStackData.amount) {
            await this.updatePaymentStatus(paymentRef, transactionStatus.success);
            const decimal = Decimal128.fromString(isTransaction.totalAmount.toString());
            const now: Date = new Date()
            const formatedPay: Record<string, any> = {
                seasonId: isTransaction.seasonId,
                userId: isTransaction.userId,
                paymentId: isTransaction._id,
                startDate: now,
                endDate: isTransaction.subEndDate,
                amount: decimal,
                type: 'premium',
                unit:isTransaction.unit,
                duration:isTransaction.duration
            }
            await this.handleMongoError(__Subscription().create(formatedPay))
            return 'Subscription successfully added'
        }
        let incomingStatus = incomingPayStackData.status
        const fraudMessage: string = "Payment manipulation detected";
        updateStatus = incomingStatus === 'reversed' ? transactionStatus.reversal
            : incomingPayStackData.amount < Number(isTransaction.totalAmount.toString()) ? transactionStatus.fraud : transactionStatus.pending;
        await this.updatePaymentStatus(paymentRef, updateStatus);
        return `${updateStatus === transactionStatus.fraud ? fraudMessage : "Transaction processing"}`
    }

    async updatePaymentStatus(paymentId: string,  status: transactionStatus) {
        return __Payment().updateOne({_id: paymentId}, {$set: {status}});
    }

    async gettingAllMySubHistory(userId: string ) {
        const pipeline = [
            {
                $match: {
                    userId:new mongoose.Types.ObjectId(userId),
                     }
            },
            {
                $lookup: {
                    from: 'payments',
                    localField: 'paymentId',
                    foreignField: '_id',
                    as: 'paymentDetails'
                }
            },
            {
                $lookup: {
                    from: 'seasons',
                    localField: 'seasonId',
                    foreignField: '_id',
                    as: 'seasonDetails'
                }
            },
            {
                $unwind: {path: '$paymentDetails', preserveNullAndEmptyArrays: true}
            },
            {
                $unwind: {path: '$seasonDetails', preserveNullAndEmptyArrays: true}
            },
            {
                $addFields: {
                    amount: { $toString: '$amount' }
                }
            }
        ]
        return await __Subscription().aggregate(pipeline).allowDiskUse(true).exec()
    }

    async  createOrUpdateAppVersion(data:IVersion): Promise<IVersion | null> {
        try {
            const filter = { platform: data.platform };
            const update = {
                ...data,
                updatedAt: new Date()
            };
            const options = { new: true, upsert: true };

            const updatedVersion = await AppVersion.findOneAndUpdate(filter, update, options);
            return updatedVersion;
        } catch (error) {
           throw new ErrorHandlers().ValidationError('Error creating or updating app version:');
        }
    }

    async getCurrentAppVersion(platform:PlatformEnum):Promise<IVersion | null>{
        return AppVersion.findOne({platform:platform}).sort({updatedAt:-1}).limit(1)
    }
    async getAllVersion(){
        return AppVersion.find({})
    }

}

export default SubscriptionDatasource