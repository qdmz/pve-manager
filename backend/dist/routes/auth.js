"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRoutes = void 0;
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const validation_1 = require("../middleware/validation");
const errorHandler_1 = require("../middleware/errorHandler");
const router = express_1.default.Router();
exports.authRoutes = router;
router.post('/register', (0, validation_1.validateRequest)(validation_1.registerSchema), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { email, username, password } = req.body;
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
            role: 'user',
            status: 'ACTIVE',
            vmQuota: parseInt(process.env.DEFAULT_VM_QUOTA || '5')
        },
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            status: true,
            vmQuota: true,
            createdAt: true
        }
    });
    const accessToken = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jsonwebtoken_1.default.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
    res.status(201).json({
        message: 'User registered successfully',
        user,
        accessToken,
        refreshToken
    });
}));
router.post('/login', (0, validation_1.validateRequest)(validation_1.loginSchema), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { email, password } = req.body;
    const user = await database_1.prisma.user.findUnique({ where: { email } });
    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    const isValidPassword = await bcryptjs_1.default.compare(password, user.password);
    if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (user.status !== 'ACTIVE') {
        return res.status(401).json({ error: 'Account not activated or suspended' });
    }
    await database_1.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() }
    });
    const accessToken = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jsonwebtoken_1.default.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
    res.json({
        message: 'Login successful',
        user: {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            vmQuota: user.vmQuota
        },
        accessToken,
        refreshToken
    });
}));
router.post('/logout', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({ message: 'Logged out successfully' });
}));
router.post('/refresh', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(401).json({ error: 'Refresh token required' });
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const user = await database_1.prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { id: true, email: true, role: true, status: true }
        });
        if (!user || user.status !== 'ACTIVE') {
            return res.status(401).json({ error: 'Invalid user' });
        }
        const newAccessToken = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
        res.json({ accessToken: newAccessToken });
    }
    catch (error) {
        return res.status(403).json({ error: 'Invalid refresh token' });
    }
}));
router.get('/profile', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const user = await database_1.prisma.user.findUnique({
        where: { id: req.user.id },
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
        }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
}));
router.put('/profile', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { username } = req.body;
    const user = await database_1.prisma.user.update({
        where: { id: req.user.id },
        data: { username },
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
    res.json({ message: 'Profile updated', user });
}));
router.put('/password', auth_1.authenticateToken, (0, validation_1.validateRequest)(validation_1.changePasswordSchema), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await database_1.prisma.user.findUnique({
        where: { id: req.user.id }
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    const isValidPassword = await bcryptjs_1.default.compare(currentPassword, user.password);
    if (!isValidPassword) {
        return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, 12);
    await database_1.prisma.user.update({
        where: { id: req.user.id },
        data: { password: hashedPassword }
    });
    res.json({ message: 'Password changed successfully' });
}));
//# sourceMappingURL=auth.js.map