import dotenv from "dotenv";

dotenv.config({path: ['.env', '.env.keys']});
export const isDev = process.env.NODE_ENV !== "production";

const requiredEnvs = [
    "PORT",
    "MONGO_URL",
    "JWT_SECRET_KEY",
    "MAIL_HOST",
    "MAIL_PASS",
    "MAIL_PORT",
    "MAIL_USER",
    "AWS_ACCESS_KEY_ID",
    "AWS_BUCKET_NAME",
    "AWS_SECRET_ACCESS_KEY",
    "AWS_FRONT_END_CORS",
    "AWS_REGION",
    "AWS_HOSTNAME_URL",
    "FRONTEND_BASE_URL",
    "PAYSTACK_BASE_URL",
    "PAYSTACK_SECRET_KEY",
    "DOMAIN",
    "INFOBIP_BASE_URL",
    "INFOBIP_APP_KEY",
    "DEFAULT_ADMIN_PASSWORD",
    "AWS_FRONT_END_CORS",
    "MAIL_FROM",
    "MEDIA_PROCESSING_BASE_URL",
    "LIVE_STREAMING_BASE_URL",
    "PAYSTACK_PUBLIC_KEY",
    "JWT_PUBLIC_KEY",
  "PUSH_NOTIFICATION"
] as const;

interface Envs {
    [key: string]: string;
}

const envs: Envs = requiredEnvs.reduce((acc: Envs, key: string) => {
    acc[key] = process.env[key] as string;
    return acc;
}, {});

const missingEnvs: string[] = requiredEnvs.filter((key) => !envs[key]);

if (missingEnvs.length > 0) {
    console.error("ENV Error, the following ENV variables are not set:");
    console.table(missingEnvs);
    throw new Error("Fix Env and rebuild");
}

export const {
    MONGO_URL,
    AWS_ACCESS_KEY_ID,
    AWS_BUCKET_NAME,
    AWS_SECRET_ACCESS_KEY,
    AWS_REGION,
    PORT,
    JWT_SECRET_KEY,
    MAIL_HOST,
    MAIL_PASS,
    MAIL_PORT,
    MAIL_USER,
    FRONTEND_BASE_URL,
    AWS_HOSTNAME_URL,
    PAYSTACK_BASE_URL,
    PAYSTACK_SECRET_KEY,
    DOMAIN,
    INFOBIP_BASE_URL,
    INFOBIP_APP_KEY,
    DEFAULT_ADMIN_PASSWORD,
    AWS_FRONT_END_CORS,
    MAIL_FROM,
    MEDIA_PROCESSING_BASE_URL,
    LIVE_STREAMING_BASE_URL,
    PAYSTACK_PUBLIC_KEY,
    JWT_PUBLIC_KEY,
    VERSION,
    PUSH_NOTIFICATION
} = process.env;
