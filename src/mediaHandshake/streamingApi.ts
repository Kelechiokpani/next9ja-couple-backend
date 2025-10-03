import {ErrorHandlers} from "../helpers/errorHandlers.js";
import Base from "../base.js";
import {MEDIA_PROCESSING_BASE_URL, LIVE_STREAMING_BASE_URL} from "../config/config.js";
import {IMediaType} from "../services/streaming/resolver";

interface IResponse {
    progress: number,
    name: string,
    quality: string
}

const base = new Base()

export class StreamingService {
    async GetMediaStatus(type: IMediaType, mediaId: string): Promise<IResponse> {
        try {
            const response = await base.streamingAPI().get(`${MEDIA_PROCESSING_BASE_URL}/api/v1/media/processing/status`, {
                params: {
                    processId: mediaId,
                    type
                }
            })
            const {progress, quality, name} = response.data
            return {
                progress, quality, name
            }
        } catch (error) {
            throw new ErrorHandlers().ValidationError("Unable to get media Status")
        }
    }

    async GetMediaLiveURL() {
        try {
            const response: any = await base.streamingAPI().get(`${MEDIA_PROCESSING_BASE_URL}/api/v1/media/live`)
            if (response.status === 200) {
                return response.data.url
            }

        } catch (error) {
            throw new ErrorHandlers().ValidationError("Unable to get media Status")
        }
    }

    async getLiveStreamBaseURL() {
        try {
            const response = await base.liveStreamingAPI().get('/api/v1/stream-input-url')
            console.log(response.data.inputUrl)
         return response.data.inputUrl
        } catch (error) {
            throw new ErrorHandlers().ValidationError("Unable to get media Status")
        }
    }

    async startLiveStream(id: string) {
        try {
            const response = await base
                .liveStreamingAPI().get(`/api/v1/start-stream/${id}`)

            const {message} = response.data
            return message
        } catch (error) {
            throw new ErrorHandlers().ValidationError("Unable to start live stream.")
        }
    }

    async stopLiveStream(id: string) {
        try {
            const response = await base
                .liveStreamingAPI().get(`/api/v1/stop-stream/${id}`)
            const {message} = response.data
            return message
        } catch (error:any) {
            throw new ErrorHandlers().ValidationError("Unable to stop live stream.")
        }
    }



}