import {SeasonValidation} from '../../validation.js';
import Base from '../../base.js';
import __LiveCoutSchema from '../../models/liveLog.js'
import {StreamingService} from "../../mediaHandshake/streamingApi.js";
import {IMediaType} from "./resolver.js";
import __LiveStream from '../../models/liveStream.js'
import {ErrorHandlers} from "../../helpers/errorHandlers.js";
import __GeneralAdminConfig from "../../models/generalAdminConfig.js"
import {AWS_BUCKET_NAME, AWS_HOSTNAME_URL} from "../../config/config.js";
import {v4 as uuid} from 'uuid'


``


class StreamingDatasource extends Base {

    async SuperAdminConfiguration(inputUrl: string) {
        const isConfig = await __GeneralAdminConfig.findOne({})
        if (isConfig) {
            isConfig.inputUrl = inputUrl
            isConfig.save()
        }

        if (!isConfig) {
            await this.handleMongoError(__GeneralAdminConfig.create({inputUrl}))
        }

        return `Configuration ${isConfig ? "updated" : "created"} successfully.`
    }

    async streamingLiveLogCreateAndUpdate(data: any, userId: string): Promise<string> {
        await new SeasonValidation().addComment(data)
        await this.handleMongoError(__LiveCoutSchema().create({...data, userId}))
        return 'sent'
    }

    async createLiveStream(data: { title: string, description: string, seasonId: string }) {
        const slug = this.createNameSlug(data.title)
        const urlData = await __GeneralAdminConfig.findOne({})
        const checkSlugUniqueness = await __LiveStream().findOne({slug, seasonId: data.seasonId})
        const session = uuid()
        if (checkSlugUniqueness) throw new ErrorHandlers().ValidationError("Stream with the title already exists")
        const created = await this.handleMongoError(__LiveStream().create({...data, slug, isLive: false, session}))
        return "Stream created successfully."
    }

    async getAllLiveStreams(page:number=1, limit:number=5){
        const options={
            page:page > 100 ? 100:page,
            limit,
            sort:{
                createdAt:-1
            }

        }

        const liveStreamModel = __LiveStream()
        const aggregate = liveStreamModel.aggregate(    [{
            $match: {}
        }]).allowDiskUse(true);

        const result = await liveStreamModel.aggregatePaginate(aggregate as any, options);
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

    async startLiveStream(streamId: string) {

        const stream = await __LiveStream().findOne({_id: streamId})
        if (!stream) throw new ErrorHandlers().ValidationError("Media not found")

        const urlData = await __GeneralAdminConfig.findOne({})
        if (!urlData) throw new ErrorHandlers().ValidationError("Setup required, kindly reach out to the super admin.")
        // const fullUrl = `${urlData.inputUrl}/${streamId}/${stream.session}`
        const fullUrl = `${urlData.inputUrl}/${streamId}`

        const isLiveStream = await __LiveStream().findOne({isLive:true})
        if(isLiveStream) throw new ErrorHandlers().ValidationError("You can only run one live stream at a time.")

        const started = await new StreamingService().startLiveStream(streamId)
        if (!started) throw new ErrorHandlers().ValidationError("Cannot Start Live Stream")
        const session = uuid()
        const updateToLive = await __LiveStream().updateOne({_id: streamId}, {$set: {isLive: true, session}})

        if (updateToLive.matchedCount > 0) return fullUrl

        throw new ErrorHandlers().ValidationError("Cannot Start Live Stream")
    }

    async stopLiveStream(streamId: string) {

        const stream = await __LiveStream().findOne({_id: streamId, isLive: true})
        if (!stream) throw new ErrorHandlers().ValidationError("This stream is not live.")
        const stopped = await new StreamingService().stopLiveStream(streamId)

        if (!stopped) throw new ErrorHandlers().ValidationError("Cannot Stop Live Stream")

        const updateToLive = await __LiveStream().updateOne({_id: streamId}, {$set: {isLive: false}})

        if (updateToLive.matchedCount > 0) return stopped
        throw new ErrorHandlers().ValidationError("Cannot Stop Live Stream")
    }

    async GetMediaStatus(type: IMediaType, mediaId: string) {
        return await new StreamingService().GetMediaStatus(type, mediaId)
    }

    async GetMediaLiveURL() {
        return await new StreamingService().GetMediaLiveURL()
    }

    async RetrieveCurrentLiveStream() {
        const isRunning = await __LiveStream().findOne({isLive: true})
        if(!isRunning) return null
         return `${AWS_HOSTNAME_URL}/${AWS_BUCKET_NAME}/hls/${isRunning._id}/${isRunning.session}/index.m3u8`
         // return `${AWS_HOSTNAME_URL}/${AWS_BUCKET_NAME}/hls/${isRunning._id}/index.m3u8`
    }

    async RetrieveCurrentLiveStreamMobile() {
        const isRunning = await __LiveStream().findOne({isLive: true})
        if(!isRunning) throw new ErrorHandlers().ValidationError("No stream is running currently.")
        return `${AWS_HOSTNAME_URL}/${AWS_BUCKET_NAME}/hls/${isRunning._id}/${isRunning.session}/index.m3u8`
        // return `${AWS_HOSTNAME_URL}/${AWS_BUCKET_NAME}/hls/${isRunning._id}/index.m3u8`
    }

}

export default StreamingDatasource