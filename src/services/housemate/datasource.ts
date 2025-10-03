import {HousemateValidation, IHousemateUpdateValidation, IHousemateValidation,} from '../../validation.js';
import Base from '../../base.js';
import {ErrorHandlers} from '../../helpers/errorHandlers.js';
import __Housemate, {HousemateStatus} from "../../models/housemate.js";
import __Season from '../../models/season.js';
import {IHousemateFullResponse, IHousemateStatusEnum, ISocials, ISocialsResponse} from "./type.js";
import mongoose from 'mongoose'
import {createPresignedUrl} from "../../api/uploadMiddleware.js";
import __Couple from '../../models/couple.js'


class HousemateDatasource extends Base {
    async addHousemate(data: IHousemateValidation): Promise<string> {
        await new HousemateValidation().addHousemate(data);
        const isSeason = await __Season().findOne({_id: data.seasonId})
        if (!isSeason) throw new ErrorHandlers().UserInputError("Season is required")
        await this.handleMongoError(__Housemate().create(data))
        return 'Housemate added successfully'
    }


    async getAllHousemates(token: string): Promise<Promise<{
        lastName: string;
        country: string;
        city: string;
        description: string;
        isActive: boolean;
        pictures: string[];
        firstName: string;
        createdAt: Date;
        phoneNumber: string;
        season: ISocialsResponse;
        _id: string;
        socials: ISocials[];
        email: string;
        status: IHousemateStatusEnum;
        updatedAt: Date
    } | IHousemateFullResponse>[]> {
        const pipeline = [
            {
                $lookup:
                    {
                        from: "seasons",
                        localField: "seasonId",
                        foreignField: "_id",
                        as: "season",
                    },
            },
        ]
        const data: IHousemateFullResponse[] | null = await __Housemate().aggregate(pipeline).allowDiskUse(true).exec()
        const mappedResult = await Promise.all(data.map(async (item: any) => {
            if (item.pictures.length > 0) {
                const pictureWithKey = await Promise.all(item.pictures.map(async (val: any) => {
                    return {
                        key: val.key,
                        url: await createPresignedUrl(val.key, token),
                        type: val.type
                    };
                }));
                return {...item, pictures: pictureWithKey};
            } else {
                return item;
            }
        }));

        return mappedResult;
    }

    async getAllSeasonsHousemates(seasonId: string, status: HousemateStatus): Promise<IHousemateFullResponse[] | null> {
        const objectId = new mongoose.Types.ObjectId(seasonId);
        const pipeline = [
            {
                $match: {seasonId: objectId, status: status}
            },
            {
                $lookup: {
                    from: "seasons",
                    localField: "seasonId",
                    foreignField: "_id",
                    as: "season"
                }
            },
            {
                $set: {
                    season: {$arrayElemAt: ["$season", 0]}
                }
            }
        ];
        const data: IHousemateFullResponse[] | null = await __Housemate().aggregate(pipeline).allowDiskUse(true).exec()

        return data;
    }

    async getHousemateById(housemateId: string): Promise<IHousemateFullResponse | null> {
        const objectId = new mongoose.Types.ObjectId(housemateId);

        const pipeline = [
            {
                $match: {_id: objectId}
            },
            {
                $lookup: {
                    from: "seasons",
                    localField: "seasonId",
                    foreignField: "_id",
                    as: "season",
                }
            },
            {
                $set: {
                    season: {$arrayElemAt: ["$season", 0]}
                }
            }
        ];

        const [data]: any = await __Housemate().aggregate(pipeline).allowDiskUse(true).exec();
        let pictures
        if (data.pictures) {
            pictures = await Promise.all(data.pictures.map(async (val: any) => {
                return {
                    key: val.key,
                    url: await createPresignedUrl(val.key, '', 6 * 60 * 60),
                    type: val.type
                };
            }))
        }
        return {...data, pictures: pictures};
    }

    async updateHousemate(data: IHousemateUpdateValidation): Promise<string> {
        const {housemateId, pictures, ...body} = data

        const updated = await __Housemate().updateOne({_id: data.housemateId}, {
            $set: {...body},
            $push: {pictures: pictures}
        });
        if (updated.matchedCount <= 0) throw new ErrorHandlers().ValidationError('Unable to perform this operation');
        return "Housemate updated successfully"
    }

    async disableOrEnableHousemate(housemateId: string, isActive: boolean): Promise<string> {
        const isUpdated: any = await __Housemate().updateOne({_id: housemateId}, {$set: {isActive}});
        if (isUpdated.matchedCount > 0) {
            return `Housemate ${isActive ? 'enabled ' : 'disabled'} successfully.`
        }
        throw new ErrorHandlers().ValidationError('Unable to perform this operation');
    }

    async EvictHousemate(housemateId: string): Promise<string> {
        const evicted: any = await __Housemate().updateOne({_id: housemateId}, {$set: {status: HousemateStatus.EVICTED}});
        if (evicted.matchedCount > 0) return `Housemate evicted successfully.`
        throw new ErrorHandlers().ValidationError('Unable to perform this operation');
    }

    async updateHousemateEvictionStatus(housemateId: string, status: HousemateStatus): Promise<string> {
        const evicted: any = await __Housemate().updateOne({_id: housemateId}, {$set: {status}});
        if (evicted.matchedCount > 0) return `Housemate eviction status updated`

        throw new ErrorHandlers().ValidationError('Unable to perform this operation');
    }

    async coupleHousemates(housemate1Id: string, housemate2Id: string, seasonId: string) {

        const housemate1 = await __Housemate().findById(housemate1Id);
        const housemate2 = await __Housemate().findById(housemate2Id);

        if (!housemate1 || !housemate2)
            throw new ErrorHandlers().ValidationError('One or both housemates not found');

        if (housemate1.isCoupled || housemate2.isCoupled)
            throw new ErrorHandlers().ValidationError('One or both housemates are already coupled');


        housemate1.isCoupled = true;
        housemate2.isCoupled = true;

        await housemate1.save();
        await housemate2.save();

        await this.handleMongoError(__Couple().create({
                housemate1: housemate1Id,
                housemate2: housemate2Id,
                seasonId: seasonId
            })
        )
        return 'Housemate coupled successfully.'

    }

    async unCoupleHousemates(coupleId: string): Promise<string> {
        const couples = await __Couple().findById(coupleId)
        if (!couples) throw new ErrorHandlers().ValidationError("Couple not found");
        couples.uncoupledAt = new Date()
        await couples.save()
        const housemate1 = await __Housemate().findById(couples.housemate1)
        const housemate2 = await __Housemate().findById(couples.housemate2)

        if (!housemate1 || !housemate2) throw new ErrorHandlers().ValidationError("Housemates not found");
        housemate1.isCoupled = false
        housemate2.isCoupled = false

        await housemate1.save()
        await housemate2.save()

        await __Couple().findOneAndDelete({_id: coupleId})
        return 'Uncoupled successfully. '
    }

    async getAllCouples(seasonId: string): Promise<any> {
        const pipeline = [
            {
                $match: {seasonId: new mongoose.Types.ObjectId(seasonId)}
            },
            {
                $lookup: {
                    from: 'housemates',
                    localField: 'housemate1',
                    foreignField: '_id',
                    as: 'housemate1Details'
                }
            },
            {
                $unwind: {
                    path: '$housemate1Details',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'housemates',
                    localField: 'housemate2',
                    foreignField: '_id',
                    as: 'housemate2Details'
                }
            },
            {
                $unwind: {
                    path: '$housemate2Details',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 1,
                    housemate1: 1,
                    housemate2: 1,
                    votes: 1,
                    status: 1,
                    coupledAt: 1,
                    uncoupledAt: 1,
                    housemate1Details: 1,
                    housemate2Details: 1
                }
            }
        ]
        const details = await __Couple().aggregate(pipeline).allowDiskUse(true).exec()
        return details
    }

    async getCoupleById(coupleId: string) {
        const pipeline = [
            {
                $match: {_id: new mongoose.Types.ObjectId(coupleId)}
            },
            {
                $lookup: {
                    from: 'housemates',
                    localField: 'housemate1',
                    foreignField: '_id',
                    as: 'housemate1Details'
                }
            },
            {
                $unwind: {
                    path: '$housemate1Details',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'housemates',
                    localField: 'housemate2',
                    foreignField: '_id',
                    as: 'housemate2Details'
                }
            },
            {
                $unwind: {
                    path: '$housemate2Details',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 1,
                    housemate1: 1,
                    housemate2: 1,
                    votes: 1,
                    status: 1,
                    coupledAt: 1,
                    uncoupledAt: 1,
                    housemate1Details: 1,
                    housemate2Details: 1
                }
            }
        ]
        const [details] = await __Couple().aggregate(pipeline).allowDiskUse(true).exec()
        return details
    }

    async getCurrentSeasonHousemate() {
        const activeSeason = await __Season().findOne({isActive: true})
        if (!activeSeason) throw new ErrorHandlers().ValidationError("No active season");
        const housemate = await __Housemate().find({seasonId: activeSeason._id}).lean()
        return await Promise.all(housemate.map(async (item: any) => {
            if (item.pictures.length > 0) {
                const pictureWithKey = await Promise.all(item.pictures.map(async (val: any) => {
                    return {
                        key: val.key,
                        url: await createPresignedUrl(val.key, '', 25100),
                        type: val.type
                    };
                }));
                return {...item, pictures: pictureWithKey};
            } else {
                return item;
            }
        }));
    }
}

export default HousemateDatasource