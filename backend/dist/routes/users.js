"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRoutes = void 0;
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const router = express_1.default.Router();
exports.userRoutes = router;
router.use(auth_1.authenticateToken);
router.get('/', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = 1, limit = 10, search, role, status } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const where = {};
    if (search) {
        where.OR = [
            { email: { contains: search, mode: 'insensitive' } },
            { username: { contains: search, mode: 'insensitive' } }
        ];
    }
    if (role)
        where.role = role;
    if (status)
        where.status = status;
    const [users, total] = await Promise.all([
        database_1.prisma.user.findMany({
            where,
            skip,
            take: Number(limit),
            select: {
                id: true,
                email: true,
                username: true,
                role: true,
                status: true,
                vmQuota: true,
                vmCount: true,
                createdAt: true,
                lastLoginAt: true
            },
            orderBy: { createdAt: 'desc' }
        }),
        database_1.prisma.user.count({ where })
    ]);
    res.json({
        users,
        pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            pages: Math.ceil(total / Number(limit))
        }
    });
}));
router.get('/:id', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (req.user.role !== 'admin' && req.user.id !== id) {
        return res.status(403).json({ error: 'Access denied' });
    }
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
            lastLoginAt: true
        }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
}));
router.post('/', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { email, username, password, role, vmQuota } = req.body;
    const existingUser = await database_1.prisma.user.findFirst({
        where: {
            OR: [{ email }, { username }]
        }
    });
    if (existingUser) {
        return res.status(400).json({
            error: existingUser.email === email ? 'Email already exists' : 'Username already exists'
        });
    }
    const hashedPassword = await bcryptjs_1.default.hash(password, 12);
    const user = await database_1.prisma.user.create({
        data: {
            email,
            username,
            password: hashedPassword,
            role: role || 'user',
            status: 'active',
            vmQuota: vmQuota || parseInt(process.env.DEFAULT_VM_QUOTA || '5')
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
    await database_1.prisma.auditLog.create({
        data: {
            userId: req.user.id,
            action: 'user.create',
            resource: 'user',
            resourceId: user.id,
            status: 'success',
            message: `Created user ${user.username}`,
            ip: req.ip || 'unknown'
        }
    });
    res.status(201).json({ message: 'User created successfully', user });
}));
router.put('/:id', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { username, role, vmQuota, status } = req.body;
    if (req.user.role !== 'admin') {
        if (id !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }
        delete req.body.role;
        delete req.body.vmQuota;
        delete req.body.status;
    }
    const user = await database_1.prisma.user.update({
        where: { id },
        data: {
            username,
            role,
            vmQuota,
            status
        },
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            status: true,
            vmQuota: true,
            vmCount: true,
            updatedAt: true
        }
    });
    await database_1.prisma.auditLog.create({
        data: {
            userId: req.user.id,
            action: 'user.update',
            resource: 'user',
            resourceId: user.id,
            status: 'success',
            message: `Updated user ${user.username}`,
            ip: req.ip || 'unknown'
        }
    });
    res.json({ message: 'User updated successfully', user });
}));
router.delete('/:id', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const user = await database_1.prisma.user.findUnique({ where: { id } });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    const vmCount = await database_1.prisma.virtualMachine.count({
        where: { userId: id }
    });
    if (vmCount > 0) {
        return res.status(400).json({ error: 'Cannot delete user with existing VMs' });
    }
    await database_1.prisma.user.delete({ where: { id } });
    await database_1.prisma.auditLog.create({
        data: {
            userId: req.user.id,
            action: 'user.delete',
            resource: 'user',
            resourceId: id,
            status: 'success',
            message: `Deleted user ${user.username}`,
            ip: req.ip || 'unknown'
        }
    });
    res.json({ message: 'User deleted successfully' });
}));
router.put('/:id/password', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { password } = req.body;
    if (!password) {
        return res.status(400).json({ error: 'Password is required' });
    }
    const hashedPassword = await bcryptjs_1.default.hash(password, 12);
    await database_1.prisma.user.update({
        where: { id },
        data: { password: hashedPassword }
    });
    res.json({ message: 'Password reset successfully' });
}));
router.get('/:id/vms', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (req.user.role !== 'admin' && req.user.id !== id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    const vms = await database_1.prisma.virtualMachine.findMany({
        where: { userId: id },
        orderBy: { createdAt: 'desc' }
    });
    res.json({ vms });
}));
router.get('/:id/api-keys', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (req.user.role !== 'admin' && req.user.id !== id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    const apiKeys = await database_1.prisma.apiKey.findMany({
        where: { userId: id },
        select: {
            id: true,
            name: true,
            permissions: true,
            status: true,
            createdAt: true,
            lastUsedAt: true,
            expiresAt: true
        },
        orderBy: { createdAt: 'desc' }
    });
    res.json({ apiKeys });
}));
router.get('/:id/logs', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    if (req.user.role !== 'admin' && req.user.id !== id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
        database_1.prisma.auditLog.findMany({
            where: { userId: id },
            skip,
            take: Number(limit),
            orderBy: { createdAt: 'desc' }
        }),
        database_1.prisma.auditLog.count({ where: { userId: id } })
    ]);
    res.json({
        logs,
        pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            pages: Math.ceil(total / Number(limit))
        }
    });
}));
//# sourceMappingURL=users.js.map