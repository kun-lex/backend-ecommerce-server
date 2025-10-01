import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pino } from "pino";

import { v1Router } from "./api/v1/v1Router";
import { openAPIRouter } from "./api-docs/openAPIRouter";
import rateLimiter from "./common/middleware/rateLimiter";
import requestLogger from "./common/middleware/requestLogger";
import { healthCheckRouter } from "./api/healthCheck/healthCheckRouter";
import { env } from "./common/config/env";
import errorHandler from "./common/middleware/errorHandler";

const logger = pino({ name: "server start" });
const app: Express = express();


// Set the application to trust the reverse proxy
app.set("trust proxy", true);

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(helmet());
app.use(rateLimiter);

// Request logging
app.use(requestLogger);

// Routes
app.use("/health-check", healthCheckRouter);
app.use("/api/v1", v1Router);

// Swagger UI
if (env.NODE_ENV === 'development') {
    app.use(openAPIRouter);
}

// Error handlers
app.use(errorHandler());

export { app, logger };
