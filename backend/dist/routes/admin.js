"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRoutes = void 0;
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const validation_1 = require("../middleware/validation");
const errorHandler_1 = require("../middleware/errorHandler");
const router = express_1.default.Router();
exports.adminRoutes = router;
router.get('/users', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = 1, limit = 20, status, role } = req.query;
    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const skip = (pageNumber - 1) * pageSize;
    const filters = {};
    if (status)
        filters.status = status;
    if (role)
        filters.role = role;
    const [users, total] = await Promise.all([
        database_1.prisma.user.findMany({
            where: filters,
            select: {
                id: true,
                email: true,
                username: true,
                role: true,
                status: true,
                vmQuota: true,
                vmCount: true,
                createdAt: true,
                updatedAt: true,
                lastLoginAt: true,
                emailVerified: true
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: pageSize
        }),
        database_1.prisma.user.count({ where: filters })
    ]);
    const totalPages = Math.ceil(total / pageSize);
    res.json({
        users,
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total,
            totalPages
        }
    });
}));
router.get('/users/:id', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const user = await database_1.prisma.user.findUnique({
        where: { id },
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            status: true,
            vmQuota: true,
            vmCount: true,
            createdAt: true,
            updatedAt: true,
            lastLoginAt: true,
            emailVerified: true
        }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
}));
router.post('/users', auth_1.authenticateToken, auth_1.isAdmin, (0, validation_1.validateRequest)(validation_1.registerSchema), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { email, username, password, role, vmQuota } = req.body;
    const existingUser = await database_1.prisma.user.findFirst({
        where: {
            OR: [{ email }, { username }]
        }
    });
    if (existingUser) {
        return res.status(400).json({
            error: existingUser.email === email ? 'Email already registered' : 'Username already taken'
        });
    }
    const hashedPassword = await bcryptjs_1.default.hash(password, 12);
    const user = await database_1.prisma.user.create({
        data: {
            email,
            username,
            password: hashedPassword,
            role: role || 'USER',
            status: 'ACTIVE',
            vmQuota: vmQuota || parseInt(process.env.DEFAULT_VM_QUOTA || '5'),
            emailVerified: true
        },
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            status: true,
            vmQuota: true,
            vmCount: true,
            createdAt: true
        }
    });
    res.status(201).json({ message: 'User created successfully', user });
}));
router.put('/users/:id', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { username, role, status, vmQuota } = req.body;
    const user = await database_1.prisma.user.findUnique({
        where: { id }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    const updatedUser = await database_1.prisma.user.update({
        where: { id },
        data: {
            username,
            role,
            status,
            vmQuota
        },
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            status: true,
            vmQuota: true,
            vmCount: true
        }
    });
    res.json({ message: 'User updated successfully', user: updatedUser });
}));
router.delete('/users/:id', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (id === req.user.id) {
        return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    const user = await database_1.prisma.user.findUnique({
        where: { id }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    await database_1.prisma.user.delete({ where: { id } });
    res.json({ message: 'User deleted successfully' });
}));
router.put('/users/:id/password', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { newPassword } = req.body;
    const user = await database_1.prisma.user.findUnique({
        where: { id }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, 12);
    await database_1.prisma.user.update({
        where: { id },
        data: { password: hashedPassword }
    });
    res.json({ message: 'Password reset successfully' });
}));
router.put('/users/:id/verify', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const user = await database_1.prisma.user.findUnique({
        where: { id }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    await database_1.prisma.user.update({
        where: { id },
        data: { emailVerified: true, status: 'ACTIVE' }
    });
    res.json({ message: 'Email verified successfully' });
}));
router.get('/vms', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = 1, limit = 20, status, userId } = req.query;
    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const skip = (pageNumber - 1) * pageSize;
    const filters = {};
    if (status)
        filters.status = status;
    if (userId)
        filters.userId = userId;
    const [vms, total] = await Promise.all([
        database_1.prisma.virtualMachine.findMany({
            where: filters,
            select: {
                id: true,
                name: true,
                node: true,
                vmid: true,
                status: true,
                cpus: true,
                memory: true,
                disk: true,
                storage: true,
                ip: true,
                mac: true,
                osType: true,
                description: true,
                createdAt: true,
                updatedAt: true,
                user: {
                    select: {
                        id: true,
                        username: true,
                        email: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: pageSize
        }),
        database_1.prisma.virtualMachine.count({ where: filters })
    ]);
    const totalPages = Math.ceil(total / pageSize);
    res.json({
        vms,
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total,
            totalPages
        }
    });
}));
router.get('/settings', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const settings = await database_1.prisma.systemSetting.findMany({
        select: {
            id: true,
            key: true,
            value: true,
            description: true,
            createdAt: true,
            updatedAt: true
        },
        orderBy: { key: 'asc' }
    });
    res.json({ settings });
}));
router.get('/settings/:key', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { key } = req.params;
    const setting = await database_1.prisma.systemSetting.findUnique({
        where: { key },
        select: {
            id: true,
            key: true,
            value: true,
            description: true,
            createdAt: true,
            updatedAt: true
        }
    });
    if (!setting) {
        return res.status(404).json({ error: 'Setting not found' });
    }
    res.json({ setting });
}));
router.put('/settings/:key', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { key } = req.params;
    const { value, description } = req.body;
    const setting = await database_1.prisma.systemSetting.upsert({
        where: { key },
        update: { value, description },
        create: { key, value, description }
    });
    res.json({ message: 'Setting updated successfully', setting });
}));
router.delete('/settings/:key', auth_1.authenticateToken, auth_1.isAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { key } = req.params;
    const setting = await database_1.prisma.systemSetting.findUnique({
        where: { key }
    });
    if (!setting) {
        return res.status(404).json({ error: 'Setting not found' });
    }
    await database_1.prisma.systemSetting.delete({ where: { key } });
    res.json({ message: 'Setting deleted successfully' });
}));
//# sourceMappingURL=admin.js.map