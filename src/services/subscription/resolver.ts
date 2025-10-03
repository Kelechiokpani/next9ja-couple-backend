
import SubscriptionDatasource from './datasource.js';
import {IUser} from "../../models/user";
import { Request, Response } from 'express'
import { isAuthenticated } from "../../helpers/utils.js";
import  { ISub } from "../../models/subscription.js";
import {IVersion, PlatformEnum} from "../../models/version.js";
import {PricingValidation} from "../../validation.js";

export const SubscriptionMutation = {
    async addSubscription(__: unknown, { data }: { data: any }, context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.addSubscription.name)
        return await new SubscriptionDatasource().addSubscription(data)
    },

    async InitializePayment(__: unknown, {seasonId, pricingId}: { seasonId:string, pricingId:string }, context:{req:Request, res:Response, user:IUser}): Promise<{ ref:string, publicKey:string }> {
        isAuthenticated(context.user, this.InitializePayment.name, true)
        return await new SubscriptionDatasource().InitializePayment(seasonId, pricingId, context.user)
    },

    async createOrUpdateAppVersion(__: unknown, {data }:{data:IVersion}, context:{req:Request, res:Response, user:IUser}): Promise<IVersion | null> {
        await new PricingValidation().addOrUpdateAppVersion(data)
        isAuthenticated(context.user, this.createOrUpdateAppVersion.name)
        return await new SubscriptionDatasource().createOrUpdateAppVersion(data)
    },
};

export const SubscriptionQuery = {

    async getSubscriptionById(_: unknown, {questionId}: { questionId:string }, context:{req:Request, res:Response, user:IUser}):Promise<ISub | null> {
        isAuthenticated(context.user, this.getSubscriptionById.name)
        return await new SubscriptionDatasource().getSubscriptionById(questionId);
    },

    async getAllSubscriptions(__: unknown, {seasonId}: { seasonId:string }, context:{req:Request, res:Response, user:IUser}):Promise<ISub[] | null> {
        isAuthenticated(context.user, this.getAllSubscriptions.name)
        return await new SubscriptionDatasource().getAllSubscriptions(seasonId);
    },

    async verifyTransaction(__: unknown, { paymentRef }: { paymentRef:string }, context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.verifyTransaction.name, true)
        return await new SubscriptionDatasource().verifyTransaction(paymentRef, context.user)
    },

    async gettingAllMySubHistory(_: unknown, __: unknown, context:{req:Request, res:Response, user:IUser}){
        isAuthenticated(context.user, this.gettingAllMySubHistory.name, true)
        return await new SubscriptionDatasource().gettingAllMySubHistory(context.user._id)
    },

    async getMySeasonSubscription(_: unknown, {seasonId}: { seasonId:string }, context:{req:Request, res:Response, user:IUser}){
        isAuthenticated(context.user, this.getMySeasonSubscription.name, true)
        return await new SubscriptionDatasource().getMySeasonSubscription(seasonId, context.user._id)
    },

    async getCurrentAppVersion(_: unknown, {platform}: { platform:PlatformEnum }, context:{req:Request, res:Response, user:IUser}){
        return await new SubscriptionDatasource().getCurrentAppVersion(platform)
    },

    async getAllVersion(_: unknown, __: unknown, context:{req:Request, res:Response, user:IUser}){
        isAuthenticated(context.user, this.getAllVersion.name)
        return await new SubscriptionDatasource().getAllVersion()
    },
};

