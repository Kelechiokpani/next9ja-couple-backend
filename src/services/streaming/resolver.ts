
import StreamingDatasource from './datasource.js';
import {IUser} from "../../models/user";
import { Request, Response } from 'express'
import {isAuthenticated} from "../../helpers/utils.js";

export type IMediaType = "medium" | "low" | "high"
export const StreamingMutation = {
    async createLiveStream(__: unknown, { data }: { data: {title:string, description:string, seasonId:string} }, context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.createLiveStream.name)
        return await new StreamingDatasource().createLiveStream(data)
    },

    async startLiveStream(__: unknown, { streamId }:  {streamId:string} , context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.startLiveStream.name)
        return await new StreamingDatasource().startLiveStream(streamId)
    },

    async stopLiveStream(__: unknown, { streamId }:  {streamId:string} , context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.stopLiveStream.name)
        return await new StreamingDatasource().stopLiveStream(streamId)
    },

    async SuperAdminConfiguration(__: unknown, { inputUrl }:  {inputUrl:string} , context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.SuperAdminConfiguration.name)
        return await new StreamingDatasource().SuperAdminConfiguration(inputUrl)
    },
};

export const StreamingQuery =  {
    async GetMediaStatus(__: unknown, {type, mediaId}: { type:IMediaType, mediaId:string }, context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.GetMediaStatus.name, true)
        return await new StreamingDatasource().GetMediaStatus(type, mediaId)
    },


    async GetMediaLiveURL(__: unknown,_:unknown, context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.GetMediaLiveURL.name, true)
        return await new StreamingDatasource().GetMediaLiveURL()
    },

    async RetrieveCurrentLiveStream(_: unknown,__:unknown, context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.RetrieveCurrentLiveStream.name, true)
        return await new StreamingDatasource().RetrieveCurrentLiveStream()
    },

    async RetrieveCurrentLiveStreamMobile(_: unknown,__:unknown, context:{req:Request, res:Response, user:IUser}) {
        return await new StreamingDatasource().RetrieveCurrentLiveStreamMobile()
    },

    async getAllLiveStreams(_: unknown, {page, limit}: { page:number, limit:number }, context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.getAllLiveStreams.name, )
        return await new StreamingDatasource().getAllLiveStreams(page, limit)
    },


}
