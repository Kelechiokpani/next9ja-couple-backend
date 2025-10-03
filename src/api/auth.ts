import {Request, Response, NextFunction} from "express";
import jwt from "jsonwebtoken";
import {JWT_SECRET_KEY} from "../config/config.js";
import GeneralController, {IJwtResponse} from "../helpers/generalController.js";
import __User, {IUser} from "../models/user.js";
import __Video from '../models/videos.js'
import Base from "../base.js";

export const adminAuthMiddleware = async (request: Request, res: Response, next: NextFunction) => {
        const authorization = request?.headers?.['n-token'] as string || request?.cookies?.['n-token'];
        const STATUS_CODE = 403
        const ERROR_MESSAGE = {
            "error": "Forbidden",
            "message": "invalid authorization",
            "statusCode": STATUS_CODE
        }

        try {
            const userFound = await new GeneralController().verifyAuthenticationToken(authorization)
            // const userFound: IUser | null = await __User().findOne({
            //     $or: [
            //         {username: result?.username?.toLowerCase()},
            //         {phoneNumber: result?.username?.toLowerCase()},
            //         {email: result?.username?.toLowerCase()}]
            // })
            if (!userFound) return res.status(STATUS_CODE).json(ERROR_MESSAGE)
            // if (userFound.role !== 'admin' && userFound.role !== "staff" && userFound.role !== "user" && userFound.role !== "housemate") return res.status(403).send(ERROR_MESSAGE)

            request.user = userFound;
            return next();
        } catch
            (e: any) {
            if (e.name === 'TokenExpiredError') {
                return res.status(STATUS_CODE).json({
                    "error": "Forbidden",
                    "message": "Token has expired",
                    "statusCode": STATUS_CODE
                });
            }
            return res.status(STATUS_CODE).json(ERROR_MESSAGE)
        }
    }
;

export const checkFileTitleDuplicate = async (request: Request, res: Response, next: NextFunction) => {
    const slug = new Base().createNameSlug(request.body.title)
    const isSlug = await __Video().findOne({slug})
    if (isSlug) return res.status(400).send({
        message: `Duplicate title  "${request.body.title}" detected`,
        error: false
    })
    return next()
}



