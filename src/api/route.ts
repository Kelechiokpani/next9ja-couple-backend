import express, {NextFunction, Request, Response} from "express";
import {upload, createPresignedUrl, handlePostUpload} from "./uploadMiddleware.js";
import CompleteUpload from "./completeUpload.js";
import PaystackService from "../helpers/paystack.js";
import {adminAuthMiddleware, checkFileTitleDuplicate} from "./auth.js";
import bodyParser from 'body-parser';
import Base from "../base.js";
import {
    AWS_ACCESS_KEY_ID,
    AWS_BUCKET_NAME, AWS_FRONT_END_CORS,
    AWS_HOSTNAME_URL,
    AWS_REGION,
    AWS_SECRET_ACCESS_KEY, JWT_SECRET_KEY
} from "../config/config";


const router = express.Router()
const jsonParser = bodyParser.json();


router.post('/upload/:id', adminAuthMiddleware, upload.single('file' ), async (req: Request, res: Response, next: NextFunction) => {
     await new CompleteUpload().processFile(req, res, next)
})


router.get('/upload',  adminAuthMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    const {key} = req.query
    const token:string = req.cookies['n-token']
     const url:any =  await createPresignedUrl(key as string, token )
     res.status(200).redirect(url)
})

router.post('/log',  async (req: Request, res: Response, next: NextFunction):Promise<void> => {
    await new PaystackService().processWebhook(req.body)
})

/*
METHOD:POST
    payload = {
        file:File
        title:string
        description:string
        type:string
        seasonId:ObjectId
}
 */
router.post('/video/upload/:id', adminAuthMiddleware, upload.single('file'), async (req: Request, res: Response, next: NextFunction) =>
    await new CompleteUpload().processVideoUpload(req, res, next)
)


router.post('/video/upload/media/ads', adminAuthMiddleware, handlePostUpload, async (req: Request, res: Response, next: NextFunction) => {
        await new CompleteUpload().processPostUploadViaAdmin(req, res);

});

router.get('/title', adminAuthMiddleware,async (req: Request, res: Response, next: NextFunction) => {
    await new CompleteUpload().isTitleUnique(req, res, next)
} )


router.get('/profile', async (req: Request, res: Response, next: NextFunction) => {
    const base =  new Base()
    const userId = req.query.userId as string
    if(!userId) {
        res.status(400).send(null)
    }else {
        const response = await base.getUserProfilePix(userId)
        res.redirect(response as string)
    }

})

export default router;