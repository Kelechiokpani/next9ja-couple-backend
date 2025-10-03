import SeasonDatasource from './datasource.js';
import {IUser} from "../../models/user";
import {Request, Response} from 'express'
import {ISeason} from "../../models/season.js";
import {IAddPricing, ISeasonValidation, IUpdatePricing, IVideoProcessingValidation} from "../../validation.js";
import {isAuthenticated} from "../../helpers/utils.js";
import {IContentTypes, IContentTypesImage} from "../../helpers/fileUpload.js";
import {IFile, IUploadFor} from "../../models/fileTemp.js";

import {FileResponse, IPricingResponse, StatisticsResult} from "./type";

import {ProcessingMediaStatus} from "../../models/videos";


export const SeasonMutation = {
    async addSeason(__: unknown, {data}: { data: ISeasonValidation }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<string> {
        isAuthenticated(context.user, this.addSeason.name)
        return await new SeasonDatasource().addSeason(data);
    },

    async updateSeason(__: unknown, {title, seasonId, subTitle, description}: {
        title: string,
        seasonId: string,
        subTitle:string
        description: string
    }, context: { req: Request, res: Response, user: IUser }): Promise<string> {
        isAuthenticated(context.user, this.updateSeason.name)
        return await new SeasonDatasource().updateSeason({title, seasonId, description})
    },

    async disableOrEnableSeason(__: unknown, {seasonId, isActive}: { seasonId: string, isActive: boolean }, context: {
        req: Request,
        res: Response,
        user: IUser
    }) {
        isAuthenticated(context.user, this.disableOrEnableSeason.name)
        return await new SeasonDatasource().disableOrEnableSeason(seasonId, isActive);
    },



    async addPricing(__: unknown, {data}: { data: IAddPricing }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<string> {
        isAuthenticated(context.user, this.addPricing.name)
        return await new SeasonDatasource().addPricing(data);
    },
    async updatePricing(__: unknown, {data}: { data: IUpdatePricing }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<string> {
        isAuthenticated(context.user, this.updatePricing.name)
        return await new SeasonDatasource().updatePricing(data);
    },

    async processUploadVideo(_: unknown, {data}: { data: IVideoProcessingValidation }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<string> {
        isAuthenticated(context.user, this.processUploadVideo.name)
        return await new SeasonDatasource().processUploadVideo(data);
    },
    async requestFileUploadMobile(__: unknown, {fileType}: {
        fileType: keyof typeof IContentTypesImage,
        userId: string
    }, context: { req: Request, res: Response, user: IUser }): Promise<string> {
        isAuthenticated(context.user, this.requestFileUploadMobile.name, true)
        return await new SeasonDatasource().requestFileUploadMobile(fileType, context.user._id as string);
    },

    async retryVideoProcessing(__: unknown, {videoId}: {
        videoId: string
    }, context: { req: Request, res: Response, user: IUser }): Promise<string> {
        isAuthenticated(context.user, this.retryVideoProcessing.name, true)
        return await new SeasonDatasource().retryVideoProcessing(videoId);
    },


};

export const SeasonQuery = {

    async requestFileUpload(__: unknown, {fileType, userId, uploadFor}: {
        fileType: keyof typeof IContentTypes,
        userId: string,
        uploadFor: IUploadFor
    }, context: { req: Request, res: Response, user: IUser }): Promise<string> {
        isAuthenticated(context.user, this.requestFileUpload.name)
        return await new SeasonDatasource().requestFileUpload(fileType, userId, uploadFor);
    },
    async getSeasonById(_: unknown, {seasonId}: { seasonId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<ISeason | null> {
        return await new SeasonDatasource().getSeasonById(seasonId);
    },

    async getAllSeasons(__: unknown, _: unknown, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<ISeason[] | null> {
        // isAuthenticated(context.user, this.getAllSeasons.name, true)
        return await new SeasonDatasource().getAllSeasons();
    },

    async getHousematePictures(__: unknown, {housemateId}: { housemateId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<any[]> {
        isAuthenticated(context.user, this.getHousematePictures.name, true)
        return await new SeasonDatasource().getMyFiles(housemateId, context?.req?.cookies['n-token']);
    },

    async getSingleFile(__: unknown, {fileId}: { fileId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<FileResponse> {
        isAuthenticated(context.user, this.getSingleFile.name, true)
        return await new SeasonDatasource().getSingleFile(fileId, context?.req?.cookies['n-token']);
    },

    async getPricingById(_: unknown, {pricingId}: { pricingId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<any> {
        isAuthenticated(context.user, this.getPricingById.name, true)
        return await new SeasonDatasource().getPricingById(pricingId);
    },

    async getPricingBySeason(_: unknown, {seasonId}: { seasonId: string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<any[]> {
        isAuthenticated(context.user, this.getPricingBySeason.name, true)
        return await new SeasonDatasource().getPricingBySeason(seasonId);
    },

    async DashboardStatistics(_: unknown, __: unknown, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<StatisticsResult> {
        isAuthenticated(context.user, this.getPricingBySeason.name)
        return await new SeasonDatasource().DashboardStatistics();
    },


    async getAllSeasonsVideo(__: unknown, {seasonId, page, limit, status }: { seasonId:string, page:number, limit:number,status :ProcessingMediaStatus }, context:{req:Request, res:Response, user:IUser}):Promise<any> {
        return await new SeasonDatasource().getAllSeasonsVideo(seasonId, page, limit, status );
    },
    async SeasonSpecificStatistics(_: unknown, {seasonId}: { seasonId:string }, context: {
        req: Request,
        res: Response,
        user: IUser
    }): Promise<StatisticsResult> {
        isAuthenticated(context.user, this.SeasonSpecificStatistics.name)
        return await new SeasonDatasource().SeasonSpecificStatistics(seasonId);
    },

    async getVideoById(__: unknown, { videoId}: { videoId:string }, context:{req:Request, res:Response, user:IUser}):Promise<any> {
        return await new SeasonDatasource().getVideoById(videoId);
    },

    async getVideoByIdDashboard(__: unknown, { videoId}: { videoId:string }, context:{req:Request, res:Response, user:IUser}):Promise<any> {
        return await new SeasonDatasource().getVideoByIdDashboard(videoId);
    },

   async getAllPremiumSeasonsVideo(_: unknown, {seasonId, page, limit}: { seasonId:string, page:number, limit:number }, context: {
        req: Request,
        res: Response,
        user: IUser
    }) {
        isAuthenticated(context.user, this.getAllPremiumSeasonsVideo.name)
        return await new SeasonDatasource().getAllPremiumSeasonsVideo(seasonId, page, limit, context.user._id as string);
    },

   async getAllFreemiumSeasonsVideo(_: unknown, {seasonId, page, limit}: { seasonId:string, page:number, limit:number }, context: {
        req: Request,
        res: Response,
        user: IUser
    }) {
        return await new SeasonDatasource().getAllFreemiumSeasonsVideo(seasonId, page, limit);
    },

    async getPricingChangeLogs(_: unknown, {seasonId, page, limit}: {seasonId:string, page:number, limit:number }, context: {
        req: Request,
        res: Response,
        user: IUser
    }){
        return await new SeasonDatasource().getPricingChangeLogs(seasonId, page, limit)
    }



};
