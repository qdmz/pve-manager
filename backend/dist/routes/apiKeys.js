"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiKeyRoutes = void 0;
const express_1 = __importDefault(require("express"));
const crypto_1 = __importDefault(require("crypto"));
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const router = express_1.default.Router();
exports.apiKeyRoutes = router;
router.get('/', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const apiKeys = await database_1.prisma.apiKey.findMany({
        where: { userId: req.user.id },
        select: {
            id: true,
            name: true,
            key: true,
            permissions: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            lastUsedAt: true,
            expiresAt: true
        },
        orderBy: { createdAt: 'desc' }
    });
    res.json({ apiKeys });
}));
router.post('/', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { name, permissions, expiresAt } = req.body;
    const key = `pk_${crypto_1.default.randomBytes(16).toString('hex')}`;
    const secret = `sk_${crypto_1.default.randomBytes(32).toString('hex')}`;
    const apiKey = await database_1.prisma.apiKey.create({
        data: {
            name,
            key,
            secret,
            permissions,
            userId: req.user.id,
            expiresAt: expiresAt ? new Date(expiresAt) : null
        },
        select: {
            id: true,
            name: true,
            key: true,
            permissions: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            lastUsedAt: true,
            expiresAt: true
        }
    });
    res.status(201).json({ message: 'API key created successfully', apiKey });
}));
router.get('/:id', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const apiKey = await database_1.prisma.apiKey.findFirst({
        where: { id, userId: req.user.id },
        select: {
            id: true,
            name: true,
            key: true,
            permissions: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            lastUsedAt: true,
            expiresAt: true
        }
    });
    if (!apiKey) {
        return res.status(404).json({ error: 'API key not found' });
    }
    res.json({ apiKey });
}));
router.put('/:id', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { name, permissions, status, expiresAt } = req.body;
    const apiKey = await database_1.prisma.apiKey.findFirst({
        where: { id, userId: req.user.id }
    });
    if (!apiKey) {
        return res.status(404).json({ error: 'API key not found' });
    }
    const updatedApiKey = await database_1.prisma.apiKey.update({
        where: { id },
        data: {
            name,
            permissions,
            status,
            expiresAt: expiresAt ? new Date(expiresAt) : null
        },
        select: {
            id: true,
            name: true,
            key: true,
            permissions: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            lastUsedAt: true,
            expiresAt: true
        }
    });
    res.json({ message: 'API key updated successfully', apiKey: updatedApiKey });
}));
router.delete('/:id', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const apiKey = await database_1.prisma.apiKey.findFirst({
        where: { id, userId: req.user.id }
    });
    if (!apiKey) {
        return res.status(404).json({ error: 'API key not found' });
    }
    await database_1.prisma.apiKey.delete({ where: { id } });
    res.json({ message: 'API key deleted successfully' });
}));
//# sourceMappingURL=apiKeys.js.map