"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logRoutes = void 0;
const express_1 = __importDefault(require("express"));
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const router = express_1.default.Router();
exports.logRoutes = router;
router.get('/', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = 1, limit = 20, action, resource, status, startDate, endDate } = req.query;
    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const skip = (pageNumber - 1) * pageSize;
    const filters = {};
    if (req.user.role !== 'ADMIN') {
        filters.userId = req.user.id;
    }
    if (action)
        filters.action = action;
    if (resource)
        filters.resource = resource;
    if (status)
        filters.status = status;
    if (startDate && endDate) {
        filters.createdAt = {
            gte: new Date(startDate),
            lte: new Date(endDate)
        };
    }
    else if (startDate) {
        filters.createdAt = {
            gte: new Date(startDate)
        };
    }
    else if (endDate) {
        filters.createdAt = {
            lte: new Date(endDate)
        };
    }
    const [logs, total] = await Promise.all([
        database_1.prisma.auditLog.findMany({
            where: filters,
            select: {
                id: true,
                userId: true,
                user: {
                    select: {
                        username: true,
                        email: true
                    }
                },
                action: true,
                resource: true,
                resourceId: true,
                status: true,
                message: true,
                ip: true,
                userAgent: true,
                duration: true,
                createdAt: true
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: pageSize
        }),
        database_1.prisma.auditLog.count({ where: filters })
    ]);
    const totalPages = Math.ceil(total / pageSize);
    res.json({
        logs,
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total,
            totalPages
        }
    });
}));
router.get('/:id', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const log = await database_1.prisma.auditLog.findUnique({
        where: { id },
        select: {
            id: true,
            userId: true,
            user: {
                select: {
                    username: true,
                    email: true
                }
            },
            action: true,
            resource: true,
            resourceId: true,
            status: true,
            message: true,
            ip: true,
            userAgent: true,
            duration: true,
            createdAt: true
        }
    });
    if (!log) {
        return res.status(404).json({ error: 'Log not found' });
    }
    if (req.user.role !== 'ADMIN' && log.userId !== req.user.id) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    res.json({ log });
}));
router.get('/user/:userId', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const skip = (pageNumber - 1) * pageSize;
    const [logs, total] = await Promise.all([
        database_1.prisma.auditLog.findMany({
            where: { userId },
            select: {
                id: true,
                action: true,
                resource: true,
                resourceId: true,
                status: true,
                message: true,
                ip: true,
                userAgent: true,
                duration: true,
                createdAt: true
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: pageSize
        }),
        database_1.prisma.auditLog.count({ where: { userId } })
    ]);
    const totalPages = Math.ceil(total / pageSize);
    res.json({
        logs,
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total,
            totalPages
        }
    });
}));
//# sourceMappingURL=logs.js.map