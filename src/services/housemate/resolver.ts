import HousemateDatasource from './datasource.js';
import {IUser} from "../../models/user";
import { Request, Response } from 'express'
import {IHousemateUpdateValidation, IHousemateValidation} from "../../validation.js";
import { HousemateStatus } from "../../models/housemate.js";
import {isAuthenticated} from "../../helpers/utils.js";
import {IHousemateFullResponse} from "./type.js";

export const HousemateMutation = {
    async addHousemate(__: unknown, { data }: { data: IHousemateValidation }, context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.addHousemate.name)
        return await new HousemateDatasource().addHousemate(data);
    },

    async updateHousemate(__: unknown, { data }: { data: IHousemateUpdateValidation }, context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.updateHousemate.name)
        return await new HousemateDatasource().updateHousemate(data);
    },

    async disableOrEnableHousemate(__: unknown, { housemateId, isActive }: {housemateId:string, isActive:boolean}, context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.disableOrEnableHousemate.name)
        return await new HousemateDatasource().disableOrEnableHousemate(housemateId, isActive);
    },

    async updateHousemateEvictionStatus(__:unknown, {housemateId, status}:{status:HousemateStatus, housemateId:string},  context:{req:Request, res:Response, user:IUser}):Promise<string>{
        isAuthenticated(context.user, this.updateHousemateEvictionStatus.name)
        return await new HousemateDatasource().updateHousemateEvictionStatus(housemateId, status);
    },

    async EvictHousemate(__:unknown, {housemateId }:{ housemateId:string},  context:{req:Request, res:Response, user:IUser}):Promise<string>{
        isAuthenticated(context.user, this.EvictHousemate.name)
        return await new HousemateDatasource().EvictHousemate(housemateId);
    },
    async coupleHousemates(__:unknown, {housemateId1, housemateId2, seasonId }:{ housemateId1:string, housemateId2: string, seasonId:string},  context:{req:Request, res:Response, user:IUser}):Promise<string>{
        isAuthenticated(context.user, this.coupleHousemates.name)
        return await new HousemateDatasource().coupleHousemates(housemateId1, housemateId2, seasonId);
    },
    async unCoupleHousemates(__: unknown, { coupleId }: { coupleId:string  }, context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.unCoupleHousemates.name, true)
        return await new HousemateDatasource().unCoupleHousemates(coupleId);
    },
};

export const HousemateQuery = {
    async getHousemateById(_: unknown, {housemateId}: { housemateId:string }, context:{req:Request, res:Response, user:IUser}):Promise<IHousemateFullResponse | null> {
        isAuthenticated(context.user, this.getHousemateById.name, true)
        return await new HousemateDatasource().getHousemateById(housemateId);
    },

    async getAllHousemates(__: unknown, _:unknown, context:{req:Request, res:Response, user:IUser}):Promise<any> {
        isAuthenticated(context.user, this.getAllHousemates.name, true)
        return await new HousemateDatasource().getAllHousemates(context.req.cookies['x-token']);
    },

    async getAllSeasonsHousemates(__: unknown, { seasonId, status }: { seasonId:string, status:HousemateStatus }, context:{req:Request, res:Response, user:IUser}):Promise<IHousemateFullResponse[] | null> {
        isAuthenticated(context.user, this.getAllSeasonsHousemates.name, true)
        return await new HousemateDatasource().getAllSeasonsHousemates(seasonId, status);
    },
    async getAllCouples(__: unknown, { seasonId }: { seasonId:string  }, context:{req:Request, res:Response, user:IUser}):Promise<any> {
        isAuthenticated(context.user, this.getAllCouples.name, true)
        return await new HousemateDatasource().getAllCouples(seasonId);
    },

    async getCoupleById(__: unknown, { coupleId }: { coupleId:string  }, context:{req:Request, res:Response, user:IUser}):Promise<any> {
        isAuthenticated(context.user, this.getCoupleById.name, true)
        return await new HousemateDatasource().getCoupleById(coupleId);
    },

    async getCurrentSeasonHousemate(__: unknown, _:unknown,  context:{req:Request, res:Response, user:IUser}):Promise<any> {
        return await new HousemateDatasource().getCurrentSeasonHousemate();
    },

};
