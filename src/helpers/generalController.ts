import mongoose, {Document, Model, ObjectId} from 'mongoose';
import __EmailService from '../models/template.js';
import {ApiKeyInfo, BothApiKeys} from './utils.js';
import {ErrorHandlers} from './errorHandlers.js';
import nodemailer from 'nodemailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport/index.js';
import {
    JWT_SECRET_KEY,
    MAIL_FROM,
    MAIL_HOST,
    MAIL_PASS,
    MAIL_PORT,
    MAIL_USER,
    JWT_PUBLIC_KEY,
    DOMAIN
} from '../config/config.js';
import crypto from 'crypto';
import jwt from 'jsonwebtoken'
import __UserSchema, {IUser} from '../models/user.js'
import {createPresignedUrl} from "../api/uploadMiddleware.js";
import bcrypt from 'bcrypt';
import SmsService, {IPostData} from "./smsHandler.js";
import moment from 'moment';
import __SmsLogsSchema from '../models/smsLogs.js'
import parsePhoneNumberFromString, {CountryCode} from "libphonenumber-js";
import {importPKCS8, jwtVerify, SignJWT, EncryptJWT, jwtDecrypt, KeyLike, importSPKI, decodeJwt} from "jose";
import {Decimal128} from "mongodb";

export type OTPRetryParams = {
    otpCreatedTime: string;
    currentRetryCount: number;
    lastRetryTime: string;
};


interface ApiKeys {
    secretKey: string;
    testSecretKey: string;
}

export interface IJwtResponse {
    username: string,
    role: string,
    iat: number,
    exp: number
}

type KeyType = "secretKey";

type Placeholders = Record<string, 'string' | 'number'>;

interface IValidatedKeys {
    isTest: boolean;
    serviceId: ObjectId;
}


class GeneralController {

    private readonly bothApiKeys: BothApiKeys | undefined;
    private InvalidKeyMessage: string = "Invalid public key";
    private disabledServiceMessage: string = 'Sorry service is currently unavailable';


    constructor(bothApiKeys?: BothApiKeys) {
        this.bothApiKeys = bothApiKeys;
    }


    private sendMailConfig() {
        const mailConfig: SMTPTransport.Options = {
            host: MAIL_HOST,
            port: Number(MAIL_PORT),
            tls: {rejectUnauthorized: false},
            auth: {
                user: MAIL_USER,
                pass: MAIL_PASS
            }
        };
        return nodemailer.createTransport(mailConfig);
    }


    private getKeyInfo(keys: ApiKeyInfo) {
        const fieldMap: Record<string, string> = {
            'secret-test': 'testSecretKey',
            'secret-production': 'secretKey',
        };

        const field = fieldMap[`${keys.type}-${keys.environment}`];
        const isTest = keys.environment === 'test';
        return {field, isTest};
    }


    async getTemplateFile(slug: string, isTest: boolean): Promise<string> {
        const response = await __EmailService(isTest).findOne({slug})
        return response?.htmlBody as string

    }


    async sendMail(to: string, subject: string, html: string, from?: string) {
        if (!from) {
            from = '"next9ja" <no-reply@verydeeptech.com>'
        }

        const info = {
            from,
            to,
            subject,
            html
        };

        try {
            const result = await this.sendMailConfig().sendMail(info);
            return result;
        } catch (e) {
            console.log(e);
            throw new ErrorHandlers().ValidationError(`Error sending email to ${to}`);
        }
    }


    public createNameSlug(input: string): string {
        const trimmedInput = input?.trim();
        const slug = trimmedInput
            ?.toLowerCase()
            .replace(/[^\w\s]/g, "")
            .replace(/\s+/g, "_");

        return slug;
    }


    async generateUniqueApiKeys<T extends Document>(model: Model<T>): Promise<ApiKeys> {
        let unique = false;
        let keys: ApiKeys = {
            secretKey: '',
            testSecretKey: '',
        };

        while (!unique) {
            keys = {
                secretKey: `DT_SEC_PROD-${crypto.randomBytes(16).toString('hex')}`,
                testSecretKey: `DT_SEC_TEST-${crypto.randomBytes(16).toString('hex')}`,
            };

            const existingUsers = await model.find({
                $or: [
                    {secretKey: keys.secretKey},
                    {testSecretKey: keys.testSecretKey},
                ],
            });

            if (existingUsers.length === 0) {
                unique = true;
            }
        }

        return keys;
    }


    generateRandomText() {
        const words = [
            'Lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur',
            'adipiscing', 'elit', 'sed', 'do', 'eiusmod', 'tempor',
            'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua'
        ];

        const maxWords = 20;
        const randomText = [];

        for (let i = 0; i < maxWords; i++) {
            const randomIndex = Math.floor(Math.random() * words.length);
            randomText.push(words[randomIndex]);
        }

        return randomText.join(' ');
    }

    generateRandomUrl() {
        const protocols = ['http', 'https'];
        const domains = ['example.com', 'example.org', 'example.net'];
        const paths = ['/page1', '/page2', '/page3'];

        const randomProtocol = protocols[Math.floor(Math.random() * protocols.length)];
        const randomDomain = domains[Math.floor(Math.random() * domains.length)];
        const randomPath = paths[Math.floor(Math.random() * paths.length)];

        return `${randomProtocol}://${randomDomain}${randomPath}`;
    }

    generateRandomData(fields: string[]) {
        const data: Record<string, string> = {};
        fields.forEach(field => {
            switch (field) {
                case 'username':
                case 'name':
                case 'firstName':
                case 'lastName':
                case 'middleName':
                    data[field] = 'user_' + Math.floor(Math.random() * 1000);
                    break;
                case 'email':
                    data[field] = `user${Math.floor(Math.random() * 1000)}@example.com`;
                    break;
                case 'phone':
                case 'phoneNumber':
                case 'tel':
                    data[field] = `+234(0)${Math.floor(Math.random() * 1000000000)}`;
                    break;
                case 'url':
                case 'link':
                    data[field] = this.generateRandomUrl();
                    break;
                default:
                    data[field] = this.generateRandomText();

            }
        });

        return data;
    }


    validateSlugFields(arrayOfString: string[], obj: Record<string, any>): boolean {
        const isLengthEqual = arrayOfString.length === Object.keys(obj).length;
        const isValid = arrayOfString.every((key: string) => key in obj);
        return isLengthEqual && isValid;
    }


    getKeyPair = async (): Promise<{
        privateKey: KeyLike,
        publicKey: KeyLike
    }> => {
        const privateKey = await importPKCS8(JWT_SECRET_KEY as string, 'RS256');
        const publicKey = await importSPKI(JWT_PUBLIC_KEY as string, 'RS256');
        return {publicKey, privateKey}
    };


    async generateToken(payload: { user: any }, expTime: string): Promise<string> {
        const {privateKey, publicKey} = await this.getKeyPair()
        const signedToken = await new SignJWT(payload)
            .setProtectedHeader({alg: 'RS256'})
            .setExpirationTime(expTime)
            .sign(privateKey);

        // Encrypt the signed token
        const encryptedToken = await new EncryptJWT({jws: signedToken})
            .setProtectedHeader({alg: 'RSA-OAEP', enc: 'A256GCM'})
            .setIssuedAt()
            .setExpirationTime(expTime)
            .setIssuer(DOMAIN as string)
            .encrypt(publicKey);

        return encryptedToken;
    }

    async verifyAuthenticationToken(token: string):Promise<IUser| null> {

        const {publicKey, privateKey} = await this.getKeyPair()  // Decrypt the token
        try {
            // Decrypt the token

            const {payload} = await jwtDecrypt(token, privateKey, {
                issuer: DOMAIN as string,
            });

            const decoded = await jwtVerify(payload.jws as string, publicKey);
            return decoded.payload.user as IUser

        } catch (err) {
            return null
        }

    }


    async getUserProfilePix(userId: string) {
        const userData: IUser | null = await __UserSchema().findById(userId)
        if (userData?.profilePix && userData?.profilePix !== "") {
            return await createPresignedUrl(userData.profilePix, '', 6 * 60 * 60)
        }
        return null
    }

    async extractUserDetails(token: string): Promise<IUser | null> {
        const user:any = await this.verifyAuthenticationToken(token)

        if (user) {
            return user
        }
        return null
    }


    async hashPassword(password: string): Promise<string> {
        return await bcrypt.hash(password, 10);
    }

    async comparePasswords(plainPassword: string, hashedPassword: string): Promise<boolean> {
        return await bcrypt.compare(plainPassword, hashedPassword);
    }


    async processSMS(destination: { to: string }[], text: string, from?: string) {
        const otpData: IPostData = {
            messages: [
                {
                    destinations: destination,
                    from: from ? from : "Next9ja",
                    text
                },
            ],
        }
        new SmsService().send(otpData).then((res: any) => {

            __SmsLogsSchema().create({
                description: "message successfully sent to client",
                logs: res.data,
                status: 'success',
                type: 'sms'
            })
        }).catch((error) => {
            __SmsLogsSchema().create({
                description: "Error sending sms to client",
                logs: error,
                status: 'error',
                type: 'sms'
            })
        })
    }


    async processMailing(to: string, subject: string, html: string, from?: string) {

        this.sendMail(to, subject, html, MAIL_FROM).then((res: any) => {
            __SmsLogsSchema().create({
                description: "Mail successfully sent to client",
                logs: res,
                status: 'success',
                type: 'mail'
            })
        }).catch((error) => {
            console.log("mailing error", error)
            __SmsLogsSchema().create({
                description: "Error sending mail to client",
                logs: error,
                status: 'error',
                type: 'mail'
            })
        })
    }


    isOTPRetryAllowed({otpCreatedTime, currentRetryCount, lastRetryTime}: OTPRetryParams): {
        retryCountExceeded: boolean;
        isOneHour: boolean
    } {
        // Allow up to 3 retries
        const result = {
            retryCountExceeded: true,
            isOneHour: false

        }
        const maxRetries = 3;
        // Allow retries within 1 hour
        const retryWindowInHours = 1;

        // Check if retry count is within limit
        result.retryCountExceeded = currentRetryCount >= maxRetries;

        // Check if last retry time is within the retry window
        const lastRetryMoment = moment(lastRetryTime);
        const currentMoment = moment();
        const diffHours = currentMoment.diff(lastRetryMoment, 'hours');
        result.isOneHour = diffHours < retryWindowInHours
        return result

    }

    reformatPhoneNumber(countryCode: CountryCode, number: string) {
        const phoneNumber = parsePhoneNumberFromString(number, countryCode);
        if (phoneNumber) {
            return phoneNumber.formatInternational();
        } else {
            throw new ErrorHandlers().ValidationError("Invalid phone number")
        }
    }

    convertDecimal128ToFloat(value: any): any {
        if (Array.isArray(value)) {
            return value.map(item => this.convertDecimal128ToFloat(item));
        } else if (typeof value === 'object' && value !== null) {
            for (const key in value) {
                if (value.hasOwnProperty(key)) {
                    if (key === 'amount' && value[key] instanceof Decimal128) {
                        console.log("amount intercepted", value[key])
                        value[key] = parseFloat(value[key].toString()); // Convert Decimal128 to float
                    } else {
                        value[key] = this.convertDecimal128ToFloat(value[key]); // Recursively handle nested objects/arrays
                    }
                }
            }
            return value;
        } else {
            return value; // Return non-object/array values as is
        }
    }

}


export default GeneralController;


