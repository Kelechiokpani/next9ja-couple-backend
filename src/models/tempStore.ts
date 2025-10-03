import {IVideo} from "./videos.js";


export interface ITempProgressStore {
    name: string
    progress: number
    quality: string
}

export const processingQueue = new Map<string, () => Promise<void>>();



export const TempMedia: Map<string, IVideo> = new Map();
export const TempProgressStore: Map<string, ITempProgressStore> = new Map();

