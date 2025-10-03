import __FileSchema, { IFile } from '../models/fileTemp.js';
import {Response, Request, NextFunction} from 'express';
import {ErrorHandlers} from "../helpers/errorHandlers.js";
import mongoose, {ObjectId, Schema} from "mongoose";
import __Video from '../models/videos.js'
import Base from "../base.js";
import {CommunityValidation, SeasonValidation} from "../validation.js";
import {createPresignedUrl, deleteFileFromS3, thumbnailUpload} from "./uploadMiddleware.js";
import axios from "axios";
import {MEDIA_PROCESSING_BASE_URL, PUSH_NOTIFICATION} from "../config/config.js";
import path from "path";
import fs from "fs";
import mediaProcessor from "../helpers/mediaProcessor.js";
import __File from '../models/fileTemp.js'
import {ITypeEnum} from "../models/posts.js";
import __CommunityPost from '../models/posts.js'

interface CustomRequest {
    fieldname: string;
    originalname: string;
    encoding: string;
    mimetype: string;
    size: number;
    bucket: string;
    key: string;
    acl: string;
    contentType: string | null;
    contentDisposition: string | null;
    contentEncoding: string | null;
    storageClass: string;
    serverSideEncryption: string | null;
    metadata: { fieldName: string };
    location: string;
    etag: string;
    versionId?: string;
}

export const emitMediaUploadNotification = async( ) => {
    try {

        const response =  await axios.get(`${MEDIA_PROCESSING_BASE_URL}/api/v1/webhook/notification`)

        console.log( response, "NNC MEDIA SERVER NOTIFIED");
    }catch (error:any){
        console.log( error, "NNC MEDIA CANNOT BE REACHED");
    }
}

class CompleteUpload {
    private base = new Base();
    async processFile(req: Request | any, res: Response, next:NextFunction) {
        const fileId: string = req.params.id;
        const isFile: IFile | null = await __FileSchema().findOne({_id: fileId});
        if (!isFile) throw new ErrorHandlers().UserInputError("Invalid operation");

        const ext = req.file?.mimetype.split('/').pop()

        const formatedData = {
            key: `${fileId}.${ext}`,
            uploaded: true,
            type: ext
        }
        const updatedData = await __FileSchema().updateOne({_id: fileId}, {$set: formatedData});

        if (updatedData.matchedCount > 0) {
            res.status(201).json({message: "Upload complete", error: false, key: formatedData.key});
        } else {
            res.status(400).json({message: "Unable to upload file "})
        }
    }
        async isTitleUnique(req: Request | any, res: Response, next:NextFunction) {
            const {title} = req.query;
            const isTitle = await __Video().findOne({title:title?.toLocaleLowerCase()});
            if(isTitle) {
               res.status(400).json({ message:"Title already exist.", isTitle:true})
            }else {
                res.status(200).json({message: "success", isTitle: false})
            }
}


    async processVideoUpload(req: Request | any, res: Response, next:NextFunction ) {
        const {title, description, type, seasonId} = req.body;
        try {
            const slug:string = this.base.createNameSlug(title);
            await new SeasonValidation().addVideo({title, description, type, seasonId, rawVideoKey: req.file.key})
            const newVideo = {
                title,
                description,
                rawVideoKey:req.file.key,
                type,
                uploadedBy: req.user._id,
                slug,
                seasonId: new mongoose.Types.ObjectId(seasonId),
            }

            await __Video().create(newVideo)

            // Notify nnc on new video upload
            emitMediaUploadNotification()

            res.status(201).json({message: "Upload complete", error:false, data:{}})

        } catch (error: any) {
            if (error?.code === 11000) {
                deleteFileFromS3(req.file.key).then((result)=>console.log("Duplicate file deleted", result)).catch(error=>{
                    console.log(error, "Error attempting to delete duplicate file")
                })
             return res.status(400).json({ message: `Duplicate title: ${title} detected`, error: true });
            }

            res.status(400).json({ message: "Unable to process video upload", error: true, data: {} });
        }

    }

    async processPostUploadViaAdmin(req: any, res: Response) {
        try {
            const uploads = req.uploads
            const body = req.body
            const startDate = new Date(req.body.startDate)
            const stopTDate= new Date(req.body.stopDate)
            const user = req.user
            const data = {...body, stopTDate, startDate, uploads}
            await new CommunityValidation().addPost(data)

            const formatedUploadedFile = uploads.map((upload: { url: string, type: string }) => {
                return {
                    userId: user._id,
                    type: upload.type,
                    key: upload.url,
                    uploaded: true,
                    uploadFor: 'post_upload',

                }
            })

            const uploadedAssets:any[] = await __File().insertMany(formatedUploadedFile)
            const uploadedIds:ObjectId[] = uploadedAssets.map(asset => asset._id)
            const created:any= await __CommunityPost().create({...data, uploads: uploadedIds, userId:user?._id, type:ITypeEnum.Ads})

            PUSH_NOTIFICATION === "enabled" && await this.promptNotification(user.username, req.body.message, user?._id.toString(), null, {postId:created?._id, action:"post"}).catch((err)=>{
                console.log(err)
            })

            this.processThumbnail(uploadedIds).catch((err)=>console.log(err, "Thumbnail generation problem", err))

            const response = {message: "Post added successfully", error: false, data: {}}
            res.status(201).json(response)

        } catch (error: any) {
            res.status(400).json(error.message || "Unable to post")
        }
    }


    async processThumbnail(videoIds: ObjectId[]): Promise<void> {

        const uploadAssets:IFile[] | any = await __File().find({
            _id: { $in: videoIds }
        });
        for (const uploadAsset of uploadAssets) {
            if(uploadAsset.type === 'video'){
                const assetUrl = await createPresignedUrl(uploadAsset.key as string)

                const thumbnailUrl =  await new mediaProcessor(assetUrl as string).getThumbnail({
                    outputPath:path.join(uploadAsset._id.toString()),
                    time: 1,
                    mode: 'file',
                    filename: `${uploadAsset._id.toString()}.png`,
                    folder:uploadAsset._id.toString()

                },uploadAsset._id.toString()+".png")
                if(thumbnailUrl){

                    const completeThumbnailWithFileName = `${thumbnailUrl}/${uploadAsset._id.toString()}.png`
                    const url =    await thumbnailUpload.uploadThumbnailToS3(completeThumbnailWithFileName as string, uploadAsset._id.toString() )
                    await __File().updateOne({_id:uploadAsset._id}, {thumbnailUrl: url})

                    this.deleteDirectory(thumbnailUrl as string)
                }
            }
        }

    }


    async  deleteDirectory(dirPath: string): Promise<void> {
        const files = await fs.promises.readdir(dirPath);
        await Promise.all(files.map(async (file) => {
            const fullPath = path.join(dirPath, file);
            const stats = await fs.promises.stat(fullPath);

            if (stats.isDirectory()) {
                await this.deleteDirectory(fullPath);
            } else {
                await fs.promises.unlink(fullPath);
            }
        }));
        await fs.promises.rmdir(dirPath);
    }

    async  promptNotification(username:string, message:string, excludeUser:string, asset?:any, data?:Record<string, any> ){

        const imageUrl = asset?.thumbnailUrl ? asset?.thumbnailUrl : await createPresignedUrl(asset?.key)
        new Base().sendNotificationToAllUsers( `${username} made a new post`, this.truncateText(message), excludeUser, imageUrl, data );
    }

    truncateText(text:string, maxLength:number=30) {

        if (text.length <= maxLength) {
            return text;
        }

        return text.slice(0, maxLength - 3) + '...';
    }

}





export default CompleteUpload;



