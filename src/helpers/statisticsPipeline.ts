import mongoose, { PipelineStage, Types } from 'mongoose';
export const userRolePipeline:PipelineStage[] = [
    {
        $group: {
            _id: "$role",
            total: {
                $sum: 1,
            },
        },
    },
    {
        $project: {
            _id: 0,
            type: "$_id",
            total: 1,
        },
    },
    {
        $unionWith: {
            coll: "housemates",
            pipeline: [
                {
                    $group: {
                        _id: null,
                        total: {
                            $sum: 1,
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        type: {
                            $literal: "housemate",
                        },
                        total: 1,
                    },
                },
            ],
        },
    },
]

export const videoUploadedPipeline:PipelineStage[]= [
    {
        $group: {
            _id: '$type',
            total: { $sum: 1 }
        }
    },
    {
        $project: {
            _id: 0,
            type: '$_id',
            total: 1
        }
    }
]

export const housematePerSeasonPipeline:PipelineStage[] =[
        {
            $group: {
                _id: { seasonId: '$seasonId', status: '$status' },
                count: { $sum: 1 }
            }
        },
        {
            $group: {
                _id: '$_id.seasonId',
                statuses: {
                    $push: {
                        status: '$_id.status',
                        count: '$count'
                    }
                },
                totalHousemate: { $sum: '$count' }
            }
        },
        {
            $lookup: {
                from: 'seasons',
                localField: '_id',
                foreignField: '_id',
                as: 'season'
            }
        },
        {
            $unwind: {
                path: '$season',
                preserveNullAndEmptyArrays: true
            }
        },
        {
            $project: {
                _id: 0,
                title: { $ifNull: ['$season.title', 'Unknown Season'] },
                totalHousemate: 1,
                statuses: {
                    $arrayToObject: {
                        $map: {
                            input: '$statuses',
                            as: 'status',
                            in: {
                                k: '$$status.status',
                                v: '$$status.count'
                            }
                        }
                    }
                }
            }
        }
    ]

export const paymentPerSeasonPipeline:PipelineStage[]= [
    {
        $group: {
            _id: { usedFor: '$usedFor', status: '$status' },
            totalAmount: { $sum: '$totalAmount' },
            count: { $sum: 1 }
        }
    },
    {
        $group: {
            _id: '$_id.usedFor',
            statuses: {
                $push: {
                    status: '$_id.status',
                    totalAmount: '$totalAmount',
                    count: '$count'
                }
            },
            totalIncome: { $sum: '$totalAmount' }
        }
    },
    {
        $project: {
            _id: 0,
            usedFor: {
                $cond: {
                    if: { $eq: ['$_id', 'subscription'] },
                    then: 'Subscription',
                    else: 'Voting'
                }
            },
            totalIncome: 1,
            statuses: {
                $arrayToObject: {
                    $map: {
                        input: '$statuses',
                        as: 'status',
                        in: {
                            k: '$$status.status',
                            v: {
                                totalAmount: '$$status.totalAmount',
                                count: '$$status.count'
                            }
                        }
                    }
                }
            }
        }
    }
]

export const voteCastedPerDayAndSeasonPipeline: PipelineStage[] =[
    {
        $group: {
            _id: {
                date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                seasonId: "$seasonId"
            },
            totalVotes: { $sum: "$vote" }
        }
    },
    {
        $group: {
            _id: "$_id.date",
            totalVotes: { $sum: "$totalVotes" },
            seasons: {
                $push: {
                    seasonId: "$_id.seasonId",
                    totalVotes: "$totalVotes"
                }
            }
        }
    },
    {
        $sort: { _id: 1 } // Sort by date in ascending order
    }
]

export const loveHatePerSeasonPipeline:PipelineStage[] =[
    {
        $group: {
            _id: "$seasonId",
            totalLove: { $sum: "$loveCount" },
            totalHate: { $sum: "$hateCount" }
        }
    },
    {
        $lookup: {
            from: 'seasons',
            localField: '_id',
            foreignField: '_id',
            as: 'season'
        }
    },
    {
        $unwind: {
            path: "$season",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $project: {
            _id: 0,
            seasonId: "$_id",
            seasonTitle: "$season.title",
            totalLove: 1,
            totalHate: 1
        }
    }
]

export const loveHatePerEpisodePipeline:PipelineStage[] =[
    {
        $group: {
            _id: "$_id",
            totalLove: { $sum: "$loveCount" },
            totalHate: { $sum: "$hateCount" }
        }
    },
    {
        $lookup: {
            from: 'episodes',
            localField: '_id',
            foreignField: '_id',
            as: 'episode'
        }
    },
    {
        $unwind: {
            path: "$episode",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $project: {
            _id: 0,
            episodeId: "$_id",
            episodeTitle: "$episode.title",
            totalLove: 1,
            totalHate: 1
        }
    }
]

export const totalCouplesPipeline: PipelineStage[] = [
    {
        $group: {
            _id: '$seasonId',
            totalCouples: { $sum: 1 },
            totalVotes: { $sum: '$votes' },
        },
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'couples' },
            seasonId: '$_id',
            totalCouples: 1,
            totalVotes: 1,
        },
    },
]

export const totalCouplesPerSeasonPipeline = (seasonId: string): PipelineStage[] => [
    {
        $match: {
            seasonId: new mongoose.Types.ObjectId(seasonId),
        },
    },
    {
        $group: {
            _id: '$seasonId',
            totalCouples: { $sum: 1 },
            totalVotes: { $sum: '$votes' },
        },
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'couples' },
            seasonId: '$_id',
            totalCouples: 1,
            totalVotes: 1,
        },
    },
];

export const gameResultWinnerPipeline = (seasonId: string, questionId: string): PipelineStage[] => {
    return [
        {
            $match: {
                seasonId: new mongoose.Types.ObjectId(seasonId),
                questionId: new mongoose.Types.ObjectId(seasonId),
            }
        },
        {
            $lookup: {
                from: 'questions',
                let: { questionId: '$questionId' },
                pipeline: [
                    { $match: { $expr: { $eq: ['$_id', '$$questionId'] } } },
                    { $project: { _id: 1, answer: 1 } }
                ],
                as: 'question'
            }
        },
        {
            $unwind: {
                path: '$question',
                preserveNullAndEmptyArrays: true
            }
        },
        {
            $match: {
                $expr: { $eq: ['$answer', '$question.answer'] }
            }
        },
        {
            $sort: { datePlayed: 1 }
        },
        {
            $group: {
                _id: '$questionId',
                winner: { $first: '$$ROOT' }
            }
        },
        {
            $project: {
                _id: 0,
                userId: '$winner.userId',
                questionId: '$winner.questionId',
                datePlayed: '$winner.datePlayed',
                answer: '$winner.answer',
                seasonId: '$winner.seasonId',
                status: { $literal: 'winner' }
            }
        }
    ];
};

export const seasonVideoStatisticsPipeline = (seasonId: string): PipelineStage[] => [
    {
        $match: {
            seasonId: new mongoose.Types.ObjectId(seasonId),
        }
    },
    {
        $group: {
            _id: '$seasonId',
            totalVideos: { $sum: 1 }
        }
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'season videos' },
            seasonId: '$_id',
            totalVideos: 1
        }
    }
];

export const votesPerSeasonPipeline = (seasonId: string): PipelineStage[] => [
    {
        $match: {
            seasonId: new mongoose.Types.ObjectId(seasonId),
        }
    },
    {
        $group: {
            _id: '$seasonId',
            totalVotes: { $sum: '$vote' }
        }
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'season votes' },
            seasonId: '$_id',
            totalVotes: 1
        }
    }
];

export const commentsPerSeasonPipeline = (seasonId: string): PipelineStage[] => [
    {
        $match: {
            seasonId:new mongoose.Types.ObjectId(seasonId),
        }
    },
    {
        $group: {
            _id: '$seasonId',
            totalComments: { $sum: 1 }
        }
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'season comments' },
            seasonId: '$_id',
            totalComments: 1
        }
    }
];

export const housemateEvictionStatisticsPipeline = (seasonId: string): PipelineStage[] => [
    {
        $match: {
            seasonId: new Types.ObjectId(seasonId)
        }
    },
    {
        $group: {
            _id: '$status',
            total: { $sum: 1 }
        }
    },
    {
        $project: {
            _id: 0,
            status: '$_id',
            total: 1
        }
    }
];


export const permissionGroupStatisticsPipeline = (): PipelineStage[] => [
    {
        $group: {
            _id: '$group',
            total: { $sum: 1 }
        }
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'permission group' },
            group: '$_id',
            total: 1
        }
    }
];

export const InvitedMembersStatisticsPipeline = (): PipelineStage[] => [
    {
        $group: {
            _id: '$invited_members',
            total: { $sum: 1 }
        }
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'invited staff' },
            group: '$_id',
            total: 1
        }
    }
];

export const PermissionStatisticsPipeline = (): PipelineStage[] => [
    {
        $group: {
            _id: '$permissions',
            total: { $sum: 1 }
        }
    },
    {
        $project: {
            _id: 0,
            type: { $literal: 'invited staff' },
            group: '$_id',
            total: 1
        }
    }
];


