import axios, {AxiosResponse} from 'axios';
import {PAYSTACK_BASE_URL, PAYSTACK_SECRET_KEY} from "../config/config.js";
import {ErrorHandlers} from "./errorHandlers.js";
import {Request} from 'express'
import {Decimal128} from "mongodb";
import __Subscription from "../models/subscription.js";
import __Payment, {IPaymentLogs, transactionStatus} from "../models/payment.js";

class PaystackService {

    async processWebhook(payload: { event: string, data: any }): Promise<void> {
        const reference = payload.data.reference;
        switch (payload.event) {
            case 'charge.success':
                return this.processData(payload.data)
            case 'charge.failed':
                await __Payment().updateOne({_id: reference}, {$set: {status: transactionStatus.fraud}});
                break;
            default:
                console.log("Unable to process webhook")
                break;
        }
    }

    async verifyTransaction(reference: string) {
        try {
            const response: AxiosResponse<any> = await axios.get(`${PAYSTACK_BASE_URL}/transaction/verify/${reference}`, {
                headers: {
                    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
                    'Content-Type': 'application/json'
                }
            });
            console.log(response);
            return response.data.data;
        } catch (error) {
            console.log(error)
            throw new ErrorHandlers().ValidationError('Failed to verify transaction');
        }
    }

    async processData(data: Record<string, any>) {

        const isTransaction: IPaymentLogs | null = await __Payment().findOne({_id: data.reference});
        if (!isTransaction) return console.log(JSON.stringify(data), null, 2);

        const decimal = Decimal128.fromString(isTransaction.totalAmount.toString());
        const now: Date = new Date()
        const formatedPay: Record<string, any> = {
            seasonId: isTransaction.seasonId,
            userId: isTransaction.userId,
            paymentId: isTransaction._id,
            startDate: now,
            endDate: isTransaction.subEndDate,
            amount: decimal,
            type: 'premium'
        }
        await __Subscription().create(formatedPay)

    }

}

export default PaystackService;
