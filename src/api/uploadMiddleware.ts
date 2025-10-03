import multer from "multer";
import multerS3 from "multer-s3";
import AWS, {S3} from 'aws-sdk'
import {
    GetObjectCommand,
    S3Client,
    S3ClientConfig,
    DeleteObjectCommand,
    PutObjectCommand,
    ObjectCannedACL,
    PutBucketCorsCommand
} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/s3-request-presigner";
import {
    AWS_BUCKET_NAME,
    AWS_REGION,
    AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY,
    AWS_HOSTNAME_URL,
    AWS_FRONT_END_CORS, JWT_SECRET_KEY
} from "../config/config.js";
import jwt from "jsonwebtoken";
import Base from "../base.js";
import fs from 'fs';
import path from 'path';
import {Response, Request, NextFunction} from 'express'



// const corsConfiguration = {
//     CORSRules: [
//         {
//             AllowedHeaders: ['*'],
//             AllowedMethods: ['GET', 'PUT', 'POST', 'DELETE'],
//             AllowedOrigins: AWS_FRONT_END_CORS?.split(',') || ['*'],
//             ExposeHeaders: ['ETag'],
//             MaxAgeSeconds: 6000
//         }
//     ]
// };


//New Config Setup
AWS.config.update({
    credentials: {
        secretAccessKey: AWS_SECRET_ACCESS_KEY as string,
        accessKeyId: AWS_ACCESS_KEY_ID as string,
    },



}); // update this with your region

// const s3_two = new AWS.S3({
//     region: AWS_REGION as string
// });

class FileUploader {
    private bucketName = AWS_BUCKET_NAME as string
    private s3Config: S3ClientConfig;
    private s3: S3Client;
    public upload: multer.Multer;


    constructor() {
        this.s3Config = {
            region: AWS_REGION,
            credentials: {
                accessKeyId: AWS_ACCESS_KEY_ID as string,
                secretAccessKey: AWS_SECRET_ACCESS_KEY as string,
            },
            endpoint: AWS_HOSTNAME_URL,
            forcePathStyle: true,

        };
        // this.setBucketCors()
        this.s3 = new S3Client(this.s3Config);
        this.upload = multer({
            storage: multerS3({

                s3: this.s3,
                bucket: this.bucketName,
                metadata: function (req: Request, file: Express.Multer.File, cb): void {
                    cb(null, {fieldName: file.fieldname});
                },
                key: function (req: Request, file: Express.Multer.File, cb): void {
                    const ext = file.mimetype.split('/').pop()
                    const generatedKey: string = new Base().generateUniqueId()

                    if (req.params.id === "media" ) return cb(null,`${generatedKey}.${ext}`)

                    if (!req.params.id) return cb("Upload ID not found.", undefined)

                    const key: string = `${req.params.id}.${ext}`;
                    cb(null, key)
                }
            })
        });
    }


    private timeDifference(token: string) {
        const payload: any = jwt.verify(token, process.env.JWT_SECRET_KEY as string);
        const currentTime = new Date().getTime();
        const jwtTime = payload.exp * 1000;
        const diff = Math.max(0, jwtTime - currentTime);
        return diff
    }

    public async getFileUrl(key: string, token?: string, isVideo?: number): Promise<string> {


        const client = this.s3
        const command: GetObjectCommand = new GetObjectCommand({Bucket: AWS_BUCKET_NAME, Key: key});
        const url = await getSignedUrl(client, command, {expiresIn: 6*60*60});
        return url;
    }

    public async getMultipleFileUrl(picture: string[], token: string) {
        const pix = picture.map((file: string) => {
            return this.getFileUrl(file, token)
        })
        return await Promise.all(pix)
    }


    public async deleteFile(key: string): Promise<void> {
        try {
            const command: DeleteObjectCommand = new DeleteObjectCommand({Bucket: AWS_BUCKET_NAME, Key: key});
            await this.s3.send(command);
        } catch (err) {
            console.error("Error deleting file from S3:", err);
            throw err;
        }
    }

    //
    // public async folderUpload(localFolderPath: string, s3FolderPath: string): Promise<void> {
    //     const files = fs.readdirSync(localFolderPath);
    //
    //     for (const file of files) {
    //         const localFilePath = path.join(localFolderPath, file);
    //         const s3FilePath = path.join(s3FolderPath, file);
    //
    //         if (fs.lstatSync(localFilePath).isDirectory()) {
    //             await this.folderUpload(localFilePath, s3FilePath);
    //         } else {
    //             const fileContent = fs.readFileSync(localFilePath);
    //             const params = {
    //                 Bucket: this.bucketName,
    //                 Key: s3FilePath,
    //                 Body: fileContent
    //             };
    //             await this.s3.send(new PutObjectCommand(params));
    //             console.log(`Successfully uploaded ${localFilePath} to s3://${this.bucketName}/${s3FilePath}`);
    //         }
    //     }
    // }

    public async folderUpload(localFolderPath: string, s3FolderPath: string): Promise<{
        thumbnailUrl: string,
        masterFileUrl: string
    }> {
        try {
            const files = fs.readdirSync(localFolderPath);

            for (const file of files) {
                const localFilePath = path.join(localFolderPath, file);
                const s3FilePath = path.join(s3FolderPath, file);

                if (fs.lstatSync(localFilePath).isDirectory()) {
                    await this.folderUpload(localFilePath, s3FilePath);
                } else {
                    const fileContent = fs.readFileSync(localFilePath);
                    const params = {
                        Bucket: this.bucketName,
                        Key: s3FilePath,
                        Body: fileContent,
                        ACL: ObjectCannedACL.public_read
                    };
                    await this.s3.send(new PutObjectCommand(params))
                    console.log(`Successfully uploaded ${localFilePath} to s3://${this.bucketName}/${s3FilePath}`);
                }
            }

            // Assuming master.m3u8 file is created at the root of the uploaded folder
            const masterFilePath = path.join(s3FolderPath, 'master.m3u8');
            const thumbnailPath = path.join(s3FolderPath, 'thumbnail.png');

            const masterFileUrl = `${AWS_HOSTNAME_URL}/${this.bucketName}/${masterFilePath}`;
            const thumbnailUrl = `${AWS_HOSTNAME_URL}/${this.bucketName}/${thumbnailPath}`;

            return {thumbnailUrl, masterFileUrl};

        } catch (error) {
            console.error('Error uploading folder:', error);
            throw error;
        }
    }

    public async handlePostUpload(req: any, res: Response, next: NextFunction): Promise<void> {
        if(req.path.includes('media')){
            req.params.id = 'media'
        }
        const uploadMultiple = this.upload.array('files', 6); // Change to handle multiple files


        uploadMultiple(req, res, async (err) => {
            if (err) {        console.log("Tables", err)
                return res.status(400).send(err);
            }


            const files: any[] = req.files as any[];

            if (!files || files.length === 0) {
                return res.status(400).send('No files uploaded.');
            }


            try {
                // Send response with file URLs and thumbnail URLs
                req.uploads = await Promise.all(files.map(async (file) => {
                    const fileUrl = await this.getFileUrl(file.key, '', 6 * 60 * 60);
                    const isVideo = file.mimetype.includes('video');
                    // let thumbnailUrl = '';
                    //
                    // if (isVideo) {
                    //     thumbnailUrl = await this.generateThumbnailFromS3Url(fileUrl) as string;
                    // }

                    return {url: file.key, type: isVideo ? "video" : "image"};
                }));
                return next()
            } catch (error) {
                console.error('Error processing files:', error);
                next(error);
            }
        });
    }

    public async uploadThumbnailToS3(filePath: string, videoId:string): Promise<string> {
        return new Promise((resolve, reject) => {

            fs.readFile(filePath, (err, fileContent) => {
                if (err) {

                    return reject(err);
                }

                const fileExtension = path.extname(filePath).replace('.', '');

                const thumbnailKey = `thumbnails/${videoId}.${fileExtension}`;

                // Set up S3 upload parameters
                const thumbnailParams = {
                    Bucket: this.bucketName,
                    Key: thumbnailKey,
                    Body: fileContent,
                    ACL: ObjectCannedACL.public_read,
                };

                this.s3.send(new PutObjectCommand(thumbnailParams))
                  .then(() => resolve(`${AWS_HOSTNAME_URL}/${this.bucketName}/${thumbnailKey}`))
                  .catch(err => reject(err));
            });
        });
    }

}


const fileUploader = new FileUploader();
export const upload = fileUploader.upload;
export const createPresignedUrl = fileUploader.getFileUrl.bind(fileUploader);
export const createMultiplePresignedUrl = fileUploader.getMultipleFileUrl.bind(fileUploader);
export const deleteFileFromS3 = fileUploader.deleteFile.bind(fileUploader);
export const folderUploadToS3 = fileUploader.folderUpload.bind(fileUploader);
export const handlePostUpload = fileUploader.handlePostUpload.bind(fileUploader);
export const thumbnailUpload= fileUploader
export const masterPlayListFile = (low: string, medium: string, high: string) => {
    return `#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x480
${low}/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1400000,RESOLUTION=1280x720
${medium}/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1920x1080
${high}/index.m3u8`
}