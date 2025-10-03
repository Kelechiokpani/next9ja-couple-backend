import {
    IAddPricing,
    ISeasonValidation,
    IUpdatePricing,
    IUpdateSeason, IVideoProcessingValidation,
    PricingValidation,
    SeasonValidation
} from '../../validation.js';
import Base from '../../base.js';
import {ErrorHandlers} from '../../helpers/errorHandlers.js';
import __Season, {ISeason} from "../../models/season.js";
import {IContentTypes, IContentTypesImage} from "../../helpers/fileUpload.js";
import __UploadSchema, {IFile, IUploadFor} from "../../models/fileTemp.js";
import __Housemate, {IHousemate} from '../../models/housemate.js'
import __Pricing, {IPricing} from "../../models/pricing.js";
import __VideoUpload, {ProcessingMediaStatus} from '../../models/videos.js'
import {createPresignedUrl} from "../../api/uploadMiddleware.js";
import {FileResponse, StatisticsResult} from "./type";
import __UserSchema from '../../models/user.js'
import __Payment from '../../models/payment.js'
import __Vote from '../../models/vote.js'
import __Subscription from '../../models/subscription.js'
import {
    commentsPerSeasonPipeline, housemateEvictionStatisticsPipeline,
    housematePerSeasonPipeline, loveHatePerEpisodePipeline, loveHatePerSeasonPipeline,
    paymentPerSeasonPipeline, seasonVideoStatisticsPipeline, totalCouplesPerSeasonPipeline, totalCouplesPipeline,
    userRolePipeline,
    videoUploadedPipeline,
    voteCastedPerDayAndSeasonPipeline, votesPerSeasonPipeline
} from "../../helpers/statisticsPipeline.js";
import __Video from '../../models/videos.js'
import __Episode from '../../models/episode.js'
import __Couple from '../../models/couple.js'
import __Comment from '../../models/comment.js'
import mongoose from "mongoose";
import __LogPricing from '../../models/pricingLogs.js'
import {emitMediaUploadNotification} from "../../api/completeUpload.js";

const pricingPipeline = {
    seasonId: 1,
    _id: 1,
    type: 1,
    discount: 1,
    unit: 1,
    amount: 1,
    duration: 1,
    disable: 1,
    createdAt: 1,
    updatedAt: 1,
}

class SeasonDatasource extends Base {
    async addSeason(data: ISeasonValidation): Promise<string> {
        const slug: string = this.createNameSlug(data.title)
        await new SeasonValidation().createSeason(data);
        await this.handleMongoError(__Season().create({...data, slug}))
        return 'Season created successfully'
    }

    async getAllSeasons(): Promise<ISeason[] | null> {
        const data: ISeason[] | null = await __Season().find({});
        return data;
    }

    async getSeasonById(seasonId: any): Promise<ISeason | null> {
        const data: ISeason | null = await __Season().findOne({_id: seasonId});
        return data;
    }

    async updateSeason(data: IUpdateSeason): Promise<string> {
        const {seasonId, ...body} = data
        let slug: string | undefined
        if (data.title) {
            slug = this.createNameSlug(data.title)
        }
        const updated = await __Season().updateOne({_id: data.seasonId}, {$set: {...body, slug}});
        if (updated.matchedCount <= 0) throw new ErrorHandlers().ValidationError('Unable to perform this operation');
        return "Season updated successfully"
    }

    async disableOrEnableSeason(seasonId: string, isActive: boolean): Promise<string> {

        if (isActive) await __Season().updateMany({isActive: true}, {isActive: false});
        const isUpdated: any = await __Season().updateOne({_id: seasonId}, {$set: {isActive}});
        if (isUpdated.matchedCount > 0) return `Season ${isActive ? 'enabled ' : 'disabled'} successfully.`
        throw new ErrorHandlers().ValidationError('Unable to perform this operation');
    }

    async requestFileUpload(contentType: keyof typeof IContentTypes, userId: string, uploadFor: IUploadFor): Promise<string> {
        const temp: any = await __UploadSchema().create({userId, type: contentType, uploadFor})
        return temp._id
    }

    async requestFileUploadMobile(contentType: keyof typeof IContentTypesImage, userId: string,): Promise<string> {
        const temp: any = await __UploadSchema().create({userId, type: contentType, uploadFor: 'profile_pix'})
        return temp._id
    }

    async getMyFiles(userId: string, token: string): Promise<any[]> {
        const housemate: IHousemate | null = await __Housemate().findOne({_id: userId});
        if (!housemate) throw new ErrorHandlers().UserInputError("User not found");

        // const formattedResults: Promise<string[]> = Promise.all(
        //     housemate.pictures.map(async (key: string) => {
        //         return await createPresignedUrl(key, token);
        //     })
        // );

        const formattedResults = await Promise.all(housemate.pictures.map(async (val: any) => {
            return {
                key: val.key,
                url: await createPresignedUrl(val.key, token),
                type: val.type
            };
        }));
        return formattedResults;
    }

    async getSingleFile(fileId: string, token: string): Promise<FileResponse> {
        const record: IFile | null = await __UploadSchema().findOne({key: fileId})
        if (!record) throw new ErrorHandlers().UserInputError('Malformed payload submitted');
        const fileUrl: string = await createPresignedUrl(record.key, token)
        const {_id, type, userId, key, uploaded, uploadFor, createdAt, updatedAt} = record;
        return {
            _id,
            type,
            userId,
            key,
            uploaded,
            uploadFor,
            createdAt,
            updatedAt,
            fileUrl
        }
    }

    //Pricing
    async addPricing(data: IAddPricing): Promise<string> {
        await new PricingValidation().addPricing(data)
        await this.handleMongoError(__Pricing().create({...data}))
        return 'Pricing created successfully'
    }

    async updatePricing(data: IUpdatePricing): Promise<string> {
        await new PricingValidation().updatePricing(data)
        const {pricingId, ...body} = data
        const pricing = await __Pricing().findById(pricingId)
        const updated = await __Pricing().updateOne({_id: pricingId}, {$set: body})

        if (updated.matchedCount > 0) {
            await __LogPricing().create({logs: pricing})
            return 'Pricing updated successfully'
        }
        throw new ErrorHandlers().ValidationError("Unable to update the pricing")
    }

    async getPricingBySeason(seasonId: string): Promise<any[]> {
        const data: any[] = await __Pricing().find({seasonId: seasonId})
        return data?.map((item: any) => {
            const amount: string = item.amount?.toString()

            delete item?.amount
            return {
                seasonId: item.seasonId,
                type: item.type,
                discount: item.discount,
                unit: item.unit,
                duration: item.duration,
                disable: item.disable,
                createdAt: item.createdAt,
                updatedAt: item.updatedAt,
                _id: item._id,
                amount
            }
        });
    }

    async getPricingById(pricingId: string): Promise<any> {
        const data: IPricing | null = await __Pricing().findOne({_id: pricingId}, pricingPipeline);
        if (!data) return null;
        const amount: string = data?.amount.toString()
        // @ts-ignore
        delete data?.amount
        return {
            seasonId: data.seasonId,
            type: data.type,
            discount: data.discount,
            unit: data.unit,
            duration: data.duration,
            disable: data.disable,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
            _id: data._id,
            amount: amount
        }
    }

    async processUploadVideo(data: IVideoProcessingValidation): Promise<string> {
        await new SeasonValidation().addVideo(data)
        const slug = this.createNameSlug(data.title)
        const created = await this.handleMongoError(__VideoUpload().create({...data, slug}))
        if (created) return 'Video processed successfully'
        throw new ErrorHandlers().ValidationError('Unable to process the video')
    }

    async DashboardStatistics(): Promise<StatisticsResult> {
        try {

            const promises = {
                userRoles: __UserSchema().aggregate(userRolePipeline).allowDiskUse(true),
                videosUpload: __VideoUpload().aggregate(videoUploadedPipeline).allowDiskUse(true),
                housemate: __Housemate().aggregate(housematePerSeasonPipeline).allowDiskUse(true),
                payment: __Payment().aggregate(paymentPerSeasonPipeline).allowDiskUse(true),
                voteCasted: __Vote().aggregate(voteCastedPerDayAndSeasonPipeline).allowDiskUse(true),
                loveAndHateCount: __Season().aggregate(loveHatePerSeasonPipeline).allowDiskUse(true),
                loveAndHavePerEpisode: __Episode().aggregate(loveHatePerEpisodePipeline).allowDiskUse(true),
                totalCouples: __Couple().aggregate(totalCouplesPipeline).allowDiskUse(true),
                totalCouplesPerSeason: __Couple().aggregate(totalCouplesPipeline).allowDiskUse(true),
            };


            const keys = Object.keys(promises) as Array<keyof typeof promises>;
            const values = Object.values(promises);

            // Await all the promises
            const results = await Promise.all(values);

            // Map the results back to the keys
            const data = keys.reduce((acc, key, index) => {
                acc[key] = results[index];
                return acc;
            }, {} as Record<string, any>);

            return {message: "Statistics successfully pulled", data: data};
        } catch (error: any) {
            return {message: "Failed to pull statistics", data: [], error: true};
        }
    }

    async SeasonSpecificStatistics(seasonId: string): Promise<StatisticsResult> {
        try {
            const promises = {
                seasonTotalCouples: __Couple().aggregate(totalCouplesPerSeasonPipeline(seasonId)).allowDiskUse(true),
                seasonTotalComments: __Comment().aggregate(commentsPerSeasonPipeline(seasonId)).allowDiskUse(true),
                seasonTotalVote: __Vote().aggregate(votesPerSeasonPipeline(seasonId)).allowDiskUse(true),
                seasonHousemateEvictionStatus: __Housemate().aggregate(housemateEvictionStatisticsPipeline(seasonId)).allowDiskUse(true),
                seasonVideos: __Video().aggregate(seasonVideoStatisticsPipeline(seasonId)).allowDiskUse(true)
            };

            const keys = Object.keys(promises) as Array<keyof typeof promises>;
            const values = Object.values(promises);

            // Await all the promises
            const results = await Promise.all(values);

            // Map the results back to the keys
            const data = keys.reduce((acc, key, index) => {
                acc[key] = results[index];
                return acc;
            }, {} as Record<string, any>);

            return {message: "Statistics successfully pulled", data: data};
        } catch (error: any) {
            return {message: "Failed to pull statistics", data: [], error: true};
        }
    }

    async getAllSeasonsVideo(seasonId: string, page: number = 1, limit: number = 20, status: ProcessingMediaStatus) {
        const options = {
            limit: limit > 100 ? 100 : limit,
            page,
            sort: {createdAt: -1},
        };
        const match: Record<string, any> = {
            seasonId: new mongoose.Types.ObjectId(seasonId),
        }
        if (status) {
            match.mediaProcessingStatus = status
        }
        const pipeline = [
            {
                $match: match
            },
            {
                $lookup: {
                    from: "reactions",
                    let: {
                        videoId: "$_id"
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {
                                            $eq: ["$videoId", "$$videoId"]
                                        }
                                    ]
                                }
                            }
                        },
                        {
                            $lookup: {
                                from: "users",
                                localField: "userId",
                                foreignField: "_id",
                                as: "user"
                            }
                        },
                        {
                            $unwind: {
                                path: "$user",
                                preserveNullAndEmptyArrays: true
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                reactionType: 1,
                                user: "$user.username"
                            }
                        }
                    ],
                    as: "reaction"
                }
            }
            ,
            {
                $unwind: {
                    path: "$reaction",
                    preserveNullAndEmptyArrays:
                        true
                }
            }
        ]

        const videoModel = __Video();
        const aggregate = videoModel.aggregate(pipeline).allowDiskUse(true);
        const result = await videoModel.aggregatePaginate(aggregate as any, options);
        return {
            docs: result.docs,
            pageInfo: {
                hasNextPage: result.hasNextPage,
                hasPrevPage: result.hasPrevPage,
                totalPages: result.totalPages,
                nextPage: result.nextPage,
                prevPage: result.prevPage,
                totalDocs: result.totalDocs,
            },
        };
    }

    async getAllFreemiumSeasonsVideo(seasonId: string, page: number = 1, limit: number = 20) {
        const options = {
            limit: limit > 100 ? 100 : limit,
            page,
            sort: {createdAt: -1},
        };
        const pipeline = [
            {
                $match: {
                    seasonId: new mongoose.Types.ObjectId(seasonId),
                    signedUrl: {$exists: true},
                    type: "freemium"
                }
            },
            {
                $lookup: {
                    from: "reactions",
                    let: {
                        videoId: "$_id"
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {
                                            $eq: ["$videoId", "$$videoId"]
                                        }
                                    ]
                                }
                            }
                        },
                        {
                            $lookup: {
                                from: "users",
                                localField: "userId",
                                foreignField: "_id",
                                as: "user"
                            }
                        },
                        {
                            $unwind: {
                                path: "$user",
                                preserveNullAndEmptyArrays: true
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                reactionType: 1,
                                user: "$user.username"
                            }
                        }
                    ],
                    as: "reaction"
                }
            }
            ,
            {
                $unwind: {
                    path: "$reaction",
                    preserveNullAndEmptyArrays:
                        true
                }
            }
        ]


        const videoModel = __Video();
        const aggregate = videoModel.aggregate(pipeline).allowDiskUse(true);
        const result = await videoModel.aggregatePaginate(aggregate as any, options);
        return {
            docs: result.docs,
            pageInfo: {
                hasNextPage: result.hasNextPage,
                hasPrevPage: result.hasPrevPage,
                totalPages: result.totalPages,
                nextPage: result.nextPage,
                prevPage: result.prevPage,
                totalDocs: result.totalDocs,
            },
        };
    }

    async getAllPremiumSeasonsVideo(seasonId: string, page: number = 1, limit: number = 20, userId: string) {
        const options = {
            limit: limit > 100 ? 100 : limit,
            page,
            sort: {createdAt: -1},
        };
        const currentUserSubscriptions = await __Subscription().findOne({seasonId, userId, type: "premium"})
        if (!currentUserSubscriptions) throw new ErrorHandlers().ForbiddenError("You have not subscribed to this content")
        const pipeline = [
            {
                $match: {
                    seasonId: new mongoose.Types.ObjectId(seasonId),
                    signedUrl: {$exists: true},
                    type: "premium"
                }
            },
            {
                $lookup: {
                    from: "reactions",
                    let: {
                        videoId: "$_id"
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {
                                            $eq: ["$videoId", "$$videoId"]
                                        }
                                    ]
                                }
                            }
                        },
                        {
                            $lookup: {
                                from: "users",
                                localField: "userId",
                                foreignField: "_id",
                                as: "user"
                            }
                        },
                        {
                            $unwind: {
                                path: "$user",
                                preserveNullAndEmptyArrays: true
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                reactionType: 1,
                                user: "$user.username"
                            }
                        }
                    ],
                    as: "reaction"
                }
            }
            ,
            {
                $unwind: {
                    path: "$reaction",
                    preserveNullAndEmptyArrays:
                        true
                }
            }
        ]


        const videoModel = __Video();
        const aggregate = videoModel.aggregate(pipeline).allowDiskUse(true);
        const result = await videoModel.aggregatePaginate(aggregate as any, options);
        return {
            docs: result.docs,
            pageInfo: {
                hasNextPage: result.hasNextPage,
                hasPrevPage: result.hasPrevPage,
                totalPages: result.totalPages,
                nextPage: result.nextPage,
                prevPage: result.prevPage,
                totalDocs: result.totalDocs,
            },
        };
    }

    async getVideoById(videoId: string) {

        const pipeline = [
            {
                $match: {
                    _id: new mongoose.Types.ObjectId(videoId),
                }
            },
            {
                $lookup: {
                    from: "reactions",
                    let: {
                        videoId: "$_id"
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {
                                            $eq: ["$videoId", "$$videoId"]
                                        }
                                    ]
                                }
                            }
                        },
                        {
                            $lookup: {
                                from: "users",
                                localField: "userId",
                                foreignField: "_id",
                                as: "user"
                            }
                        },
                        {
                            $unwind: {
                                path: "$user",
                                preserveNullAndEmptyArrays: true
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                reactionType: 1,
                                user: "$user.username"
                            }
                        }
                    ],
                    as: "reaction"
                }
            }
            ,
            {
                $unwind: {
                    path: "$reaction",
                    preserveNullAndEmptyArrays:
                        true
                }
            }
        ]

        const [result] = await __Video().aggregate(pipeline).allowDiskUse(true).exec()
        return result
    }

    async getVideoByIdDashboard(videoId: string) {
        return await __Video().findOne({_id: videoId})

    }

    async getPricingChangeLogs(seasonId: string, page: number = 1, limit: number = 20) {
        const options = {
            page,
            limit: limit > 100 ? 100 : limit,
            sort: {createdAt: -1},
        };

        const result = await __LogPricing()
            .paginate({"logs.seasonId": new mongoose.Types.ObjectId(seasonId)}, options);


        return {
            docs: result.docs,
            pageInfo: {
                hasNextPage: result.hasNextPage,
                hasPrevPage: result.hasPrevPage,
                totalPages: result.totalPages,
                nextPage: result.nextPage,
                prevPage: result.prevPage,
                totalDocs: result.totalDocs,
            },
        };
    }

    async retryVideoProcessing(videoId: string) {
        const updated = await __Video().updateOne(
            {_id: videoId},
            {$set: {mediaProcessingStatus: ProcessingMediaStatus.pending}});
        emitMediaUploadNotification()
        if (updated.matchedCount > 0) return "Processing in progress."
        throw new ErrorHandlers().ValidationError("Unable to process your request.")
    }
}

export default SeasonDatasource