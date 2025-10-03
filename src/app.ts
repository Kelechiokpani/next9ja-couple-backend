import { config } from "dotenv";
config({path: ['.env', '.env.keys']});
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import { resolvers, typeDefs } from "./schema.js";
import http from "http";
import { isDev, MONGO_URL, PORT, DOMAIN } from "./config/config.js";
import formatError from "./helpers/formatError.js";
import express, {CookieOptions, NextFunction, Request, Response} from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import bodyParser from "body-parser";
import packageJson from "../package.json" assert { type: "json" };
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import db from "./config/database.js";
import { Document } from "mongoose";
import Base from "./base.js";
import apiRoute from "./api/route.js";
import './helpers/eventEmitter.js';
import './helpers/cronService.js';
import { IUser } from "./models/user";
// import csrf from "csurf";

export const cookieSettings = {
    httpOnly: true,
    secure: false,
    domain: DOMAIN,
} satisfies CookieOptions;

declare global {
    type LeanDocument<T> = T & Document;

    namespace Express {
        interface Request {
            user?: IUser;
        }
    }
}

interface MyContext {
    token?: String;
}

new db(console).connect(MONGO_URL as string);

const app = express();
const httpServer = http.createServer(app);
const server = new ApolloServer<MyContext>({
    formatError,
    typeDefs,
    resolvers,
    csrfPrevention: false,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
});

const origin = [
    "https://sdash.mynncapp.com",
    "https://sdash-staging.mynncapp.com",
];

if (isDev) {
    origin.push("http://localhost:3000");
}

const corsOptions = {
    origin,
    credentials: true, // <-- REQUIRED backend setting
};

await server.start();
app.use(cookieParser());
app.use(cors<cors.CorsRequest>(corsOptions));


// CSRF protection middleware
// const csrfProtection = csrf({ cookie: { ...cookieSettings } });

// app.use(bodyParser.json({ limit: "5mb" }));5
// app.use(csrfProtection)

app.get("/",  (req, res) => {
    res.json({ name: packageJson.name, version: packageJson.version });
});



app.use('/api/v1', apiRoute);

app.use('/api/v1/webhook', bodyParser.json({ limit: "5mb" }), apiRoute);



// Route to get CSRF token
// app.get('/nnc-csrf-token-nnc', (req:Request, res:Response) => {
//     res.json({ csrfToken: req.csrfToken() });
// });
app.use("/graphql",

    bodyParser.json({ limit: "5mb" }),
    expressMiddleware(server, {
        context: async ({ req, res }) => {
            const token: string | null = req?.cookies['n-token'] ||
                (req?.headers?.authorization?.startsWith('Bearer ') ? req.headers.authorization.substring(7) : null);

            let user = null;

            if (token) {
                user = await new Base().extractUserDetails(token);
            }

            return {
                res,
                req,
                user,
            };
        },
    })
);


// Error handling middleware for CSRF token errors
app.use((err:any, req:Request, res:Response, next:NextFunction) => {
    console.log(err)
    if (err.code !== 'EBADCSRFTOKEN') return next(err);

    // Handle CSRF token errors here
    res.status(403).send('CSRF token error');
});

await new Promise<void>((resolve) =>
    httpServer.listen({ port: PORT }, resolve)
);

console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
