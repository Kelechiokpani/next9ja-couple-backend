import eventEmitter, {RunGetMediaList, RunMediaProcessing, StopMediaProcessing, NewMediaFound} from "./eventEmitter.js";
import createVideosModel, {IVideo, ProcessingMediaStatus} from "../models/videos.js";
import {TempMedia, processingQueue, TempProgressStore} from "../models/tempStore.js";
import MediaProcessor from "./mediaProcessor.js";
import {createPresignedUrl, folderUploadToS3, masterPlayListFile} from "../api/uploadMiddleware.js";
import path from "path";
import fs from "fs";
import mediaProcessor from "./mediaProcessor.js";

// Set environment
const isTestEnvironment = false; // Adjust based on your environment
const Videos = createVideosModel(isTestEnvironment);

// State variables
let stopProcessing = false;
let activeProcesses = 0;
const maxConcurrentProcesses = 1;


/**
 * Fetch media from the database and add them to TempMedia if needed.
 */
const getMediaIntoTemp = async () => {
    try {
        if (TempMedia.size < 2) {
            const media = await Videos.find({
                _id: {$nin: Array.from(TempMedia.keys())},
                mediaProcessingStatus: ProcessingMediaStatus.pending
            }).limit(300).lean();

            if (media.length === 0) {
                console.log("No pending media found. Waiting for new media...");
                return;
            }

            const mediaIds = media.map(({_id}) => _id);
            await markMediaAsQueued(mediaIds);

            media.forEach(({_id, ...data}) => {
                TempMedia.set(_id, {_id, ...data});
            });

        }
    } catch (error) {
        console.error("Error fetching media into TempMedia:", error);
    }
};

/**
 * Mark the given media IDs as queued in the database.
 *
 * @param mediaIds - Array of media IDs to mark as queued
 */
const markMediaAsQueued = async (mediaIds: Array<string>) => {
    await Videos.updateMany(
        {_id: {$in: mediaIds}},
        {$set: {mediaProcessingStatus: ProcessingMediaStatus.queued}}
    );
};

/**
 * Process a single media item.
 *
 * @param media - Media item to process
 */
const processMedia = async (media: IVideo): Promise<void> => {
    try {
        const maxTime: number = 24 * 60 * 60;
        const getMediaUrl = await createPresignedUrl(media.rawVideoKey, undefined, maxTime)
        const convertForStreaming = new MediaProcessor(getMediaUrl)

        const high = await convertForStreaming.generateHLSStreams(media.slug, "high", media._id, (p) => {
            TempProgressStore.set(`${p.processId}_high`, {
                progress: p.progress.percent,
                name: media.title,
                quality: "high"
            })
        })
        console.log({high})

        const medium = await convertForStreaming.generateHLSStreams(media.slug, "medium", media._id, (p) => {
            TempProgressStore.set(p.processId, {progress: p.progress.percent, name: media.title, quality: "medium"})
        })
        console.log({medium})
        const low = await convertForStreaming.generateHLSStreams(media.slug, "low", media._id, (p) => {
            TempProgressStore.set(p.processId, {progress: p.progress.percent, name: media.title, quality: "low"})
        })
        console.log(path.resolve(low, '..'))
        console.log(`Finished: ${media.title}`);

        // Mark as processed in the database
        await markMediaAsProcessed(media._id);
        //TODO: Upload file to s3
        const filePath = masterPlayListFile("low", "medium", "high");
        const pathToWrite = path.join(process.cwd(), 'media', media.slug);
        const masterPlaylistPath = path.join(process.cwd(), 'media', media.slug, 'master.m3u8');

        // Check if the master playlist file already exists
        fs.access(masterPlaylistPath, fs.constants.F_OK, (err) => {
            if (err) {
                // File doesn't exist, create it
                fs.writeFile(masterPlaylistPath, filePath, (err) => {
                    if (err) {
                        console.error('Error writing master playlist file:', err);
                    } else {
                        console.log('Master playlist file created successfully.');
                    }
                });
            } else {
                console.log('Master playlist file already exists.');
            }
        });


        // try {
        //     fs.accessSync(masterPlaylistPath, fs.constants.F_OK)
        //     console.log('Master playlist file created successfully.');
        //     fs.writeFile(masterPlaylistPath, filePath, (err) => {
        //         if (err) {
        //             console.error('Error writing master playlist file:', err);
        //         } else {
        //             console.log('Master playlist file created successfully.');
        //         }
        //     });
        //     foundFile = true
        // }catch(err){
        //     console.error('Error writing master playlist file:', err);
        // }

        await new mediaProcessor(getMediaUrl).getThumbnail({
            outputPath:path.join(process.cwd(), 'media', media.slug),
            time: 5,
            mode: 'file',
            filename: 'thumbnail.png',
            folder: media.slug

        }, media._id)
        await uploadFolder(path.join(process.cwd(), 'media', media.slug), `videos/${media.slug}`, media._id)

    } catch (error) {
        console.error(`Error processing media ${media._id}:`, error);
        await markMediaAsFailed(media._id);
    }
};

/**
 * Mark the media with the given ID as processed in the database.
 *
 * @param mediaId - ID of the media to mark as processed
 */
const markMediaAsProcessed = async (mediaId: string) => {
    await Videos.updateOne(
        {_id: mediaId},
        {$set: {mediaProcessingStatus: ProcessingMediaStatus.processed}}
    );
};

/**
 * Mark the media with the given ID as failed in the database.
 *
 * @param mediaId - ID of the media to mark as failed
 */
const markMediaAsFailed = async (mediaId: string) => {
    await Videos.updateOne(
        {_id: mediaId},
        {$set: {mediaProcessingStatus: ProcessingMediaStatus.failed}}
    );
};

/**
 * Process the media queue, ensuring no more than maxConcurrentProcesses are active at a time.
 */
const processQueue = async () => {
    if (stopProcessing) return;

    while (activeProcesses < maxConcurrentProcesses && processingQueue.size > 0) {
        activeProcesses++;
        const [mediaId, task] = processingQueue.entries().next().value;
        processingQueue.delete(mediaId);
        await task();
        activeProcesses--;
        processQueue(); // Process next in queue
    }

    if (processingQueue.size === 0 && activeProcesses === 0 && !stopProcessing) {
        handleEmptyQueue();
    }
};

/**
 * Add a media item to the processing queue and mark it as processing in the database.
 *
 * @param media - Media item to add to the queue
 */
const addToQueue = (media: IVideo) => {
    processingQueue.set(media._id, async () => {

        await markMediaAsProcessing(media._id);
        await processMedia(media);
        TempMedia.delete(media._id); // Remove processed item
        processQueue(); // Process next in queue
    });
    processQueue(); // Start processing immediately if possible
};

/**
 * Mark the media with the given ID as processing in the database.
 *
 * @param mediaId - ID of the media to mark as processing
 */
const markMediaAsProcessing = async (mediaId: string) => {
    await Videos.updateOne(
        {_id: mediaId},
        {$set: {mediaProcessingStatus: ProcessingMediaStatus.processing}}
    );
};

/**
 * Handle the scenario when the queue is empty by fetching more data.
 */
const handleEmptyQueue = () => {
    if (processingQueue.size === 0 && activeProcesses === 0) {
        console.log("Queue is empty. Waiting for new media...");
    }
};

/**
 * Main handler for media processing, resetting any previously queued media to pending status.
 */
const handleMediaProcessing = async () => {
    console.info('│ └─ Running Media Processing Cron');
    await resetQueuedMediaToPending();

    eventEmitter.on(StopMediaProcessing, () => {
        stopProcessing = true;
    });

    eventEmitter.on(RunGetMediaList, async () => {
        await getMediaIntoTemp();
        TempMedia.forEach((media) => addToQueue(media));
    });

    eventEmitter.on(NewMediaFound, async () => {
        await getMediaIntoTemp();
        TempMedia.forEach((media) => addToQueue(media));
    });

    handleEmptyQueue(); // Initial check
};

/**
 * Reset any media that was left queued from previous runs to pending status.
 */
const resetQueuedMediaToPending = async () => {
    await Videos.updateMany(
        {mediaProcessingStatus: ProcessingMediaStatus.queued},
        {$set: {mediaProcessingStatus: ProcessingMediaStatus.pending}}
    );
};

// Event listeners to start media processing
eventEmitter.on(RunMediaProcessing, handleMediaProcessing);

// Start the initial media list fetching
getMediaIntoTemp().then(() => {
    TempMedia.forEach((media) => addToQueue(media));
});


 const uploadFolder =async(localFolderPath:string, s3TargetPath:string, mediaId:string)=> {
    const {thumbnailUrl, masterFileUrl} =  await folderUploadToS3(localFolderPath, s3TargetPath)
     await Videos.updateOne(
         {_id: mediaId},
         {$set: {signedUrl:masterFileUrl, thumbnailUrl:thumbnailUrl}}
     );

}