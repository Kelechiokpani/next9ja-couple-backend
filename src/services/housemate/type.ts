import {IPictureEnum} from "../../models/housemate";

export interface ISocials{
    type:string
    url:string
}

export interface ISocialsResponse{
    _id:string
    description: string
    title: string
    slug: string
    isActive: boolean
    createdAt:Date
    updatedAt:Date
}

interface IPicture{
    type:'landscape'| 'portrait',
    key:IPictureEnum,
    url?:string
}
export type IHousemateStatusEnum = 'winner' |'evicted' | 'normal' | 'up_for_eviction'
export interface IHousemateFullResponse{
    _id:string
    firstName: string
    lastName: string
    phoneNumber: string
    email: string
    isActive: boolean
    pictures: IPicture[]
    description:string
    socials:ISocials[]
    country: string
    city: string
    season:ISocialsResponse
    status:IHousemateStatusEnum
    createdAt:Date
    updatedAt:Date
}



