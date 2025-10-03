import {ObjectId} from "mongoose";

export interface IPricingResponse{
    _id?: string
    seasonId: string
    amount: string
    discount: number
    unit: 'premium' | 'premium'
    duration: number
    disable:boolean
    createdAt?:Date
    updatedAt?:Date
}

export interface FileResponse {
    _id:string
    type: string
    userId: ObjectId
    key:string
    uploaded:boolean
    uploadFor:string
    createdAt:Date | undefined
    updatedAt:Date  | undefined
    fileUrl:string
}

export interface StatisticsResult {
    message: string;
    data?: Record<string, any>;
    error?: boolean;
}
