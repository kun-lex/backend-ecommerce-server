import { type Router, Request, Response, NextFunction } from "express";
import { userSessionRedisRepository } from "../models/redis/user";
import { handleServiceResponse } from "../utils/httpHandlers";
import { ServiceResponse } from "../models/serviceResponse";
import { StatusCodes } from "http-status-codes";
import { UserSessionTypes } from "../types/user";

// Authentication middleware
export const AuthMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    // Define routes that should skip authentication
    const publicRoutes = [
        '/auth/login/refresh',
        '/contact/create',
        '/contact/get',
        '/contact',
        '/claim/create',
        '/claim/get',
        '/claim',
    ];

    // Skip auth for login/refresh and other auth endpoints (except superadmin)
    if (req.path !== '/auth/login/refresh' && req.path.startsWith('/auth') && !req.path.startsWith('/auth/superadmin')) {
        return next();
    }

    // Skip auth for public routes (like contact)
    if (publicRoutes.some(route => req.path.endsWith(route))) {
        return next();
    }

    const emailHeader = req.headers['x-requested-email'] as string;
    const accessTokenHeader = req.headers.authorization as string;

    if (!emailHeader || !accessTokenHeader) {
        return handleServiceResponse(ServiceResponse.failure(
            "Unauthorized - Missing email or authorization header",
            null,
            StatusCodes.UNAUTHORIZED
        ), res)
    }

    try {
        const userSession = await userSessionRedisRepository.fetch(emailHeader);

        if (!userSession || !userSession.accessToken) {
            return handleServiceResponse(ServiceResponse.failure(
                "Unauthorized - Invalid session",
                null,
                StatusCodes.UNAUTHORIZED
            ), res)
        }

        if (`Bearer ${userSession.accessToken}` !== accessTokenHeader) {
            return handleServiceResponse(ServiceResponse.failure(
                "Unauthorized - Invalid token",
                null,
                StatusCodes.UNAUTHORIZED
            ), res)
        }

        // Check SuperAdmin access for superadmin routes
        if (req.path.startsWith('/auth/superadmin')) {
            if (userSession.role !== 'SuperAdmin') {
                return handleServiceResponse(ServiceResponse.failure(
                    "Forbidden: SuperAdmin access only",
                    null,
                    StatusCodes.FORBIDDEN
                ), res);
            }
        }

        // Add user session to request headers for downstream use
        req.headers['x-requested-user'] = JSON.stringify(userSession)
        next()
    } catch (error) {
        return handleServiceResponse(ServiceResponse.failure(
            "Unauthorized - Session validation failed",
            null,
            StatusCodes.UNAUTHORIZED
        ), res)
    }
};