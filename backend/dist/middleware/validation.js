"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.portForwardSchema = exports.firewallRuleSchema = exports.createApiKeySchema = exports.updateVMSchema = exports.createVMSchema = exports.changePasswordSchema = exports.loginSchema = exports.registerSchema = exports.validateRequest = void 0;
const zod_1 = require("zod");
const validateRequest = (schema) => {
    return (req, res, next) => {
        try {
            schema.parse(req.body);
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                res.status(400).json({
                    error: 'Validation error',
                    details: error.errors
                });
                return;
            }
            next(error);
        }
    };
};
exports.validateRequest = validateRequest;
exports.registerSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email address'),
    username: zod_1.z.string().min(3, 'Username must be at least 3 characters'),
    password: zod_1.z.string().min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: zod_1.z.string()
}).refine(data => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"]
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(1, 'Password is required')
});
exports.changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1, 'Current password is required'),
    newPassword: zod_1.z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: zod_1.z.string()
}).refine(data => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"]
});
exports.createVMSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'VM name is required').max(50, 'VM name too long'),
    node: zod_1.z.string().min(1, 'Node is required'),
    vmid: zod_1.z.number().int().positive().optional(),
    cpus: zod_1.z.number().int().min(1).max(128),
    memory: zod_1.z.number().int().min(512).max(1048576),
    disk: zod_1.z.number().int().min(10).max(10000),
    storage: zod_1.z.string().min(1, 'Storage is required'),
    network: zod_1.z.object({
        bridge: zod_1.z.string().optional(),
        model: zod_1.z.enum(['e1000', 'virtio', 'rtl8139', 'vmxnet3']).optional(),
        firewall: zod_1.z.boolean().optional()
    }).optional(),
    os: zod_1.z.object({
        type: zod_1.z.enum(['linux', 'windows', 'other']),
        template: zod_1.z.string().optional(),
        iso: zod_1.z.string().optional()
    }),
    cloudInit: zod_1.z.object({
        hostname: zod_1.z.string().optional(),
        user: zod_1.z.string().optional(),
        password: zod_1.z.string().optional(),
        sshKeys: zod_1.z.array(zod_1.z.string()).optional()
    }).optional()
});
exports.updateVMSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50).optional(),
    cpus: zod_1.z.number().int().min(1).max(128).optional(),
    memory: zod_1.z.number().int().min(512).max(1048576).optional(),
    description: zod_1.z.string().max(500).optional()
});
exports.createApiKeySchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Name is required').max(100),
    permissions: zod_1.z.array(zod_1.z.string()).min(1, 'At least one permission is required'),
    expiresIn: zod_1.z.number().int().min(1).max(365).optional()
});
exports.firewallRuleSchema = zod_1.z.object({
    type: zod_1.z.enum(['in', 'out']),
    action: zod_1.z.enum(['ACCEPT', 'DROP', 'REJECT']),
    protocol: zod_1.z.enum(['tcp', 'udp', 'icmp', 'any']),
    source: zod_1.z.string().optional(),
    sourcePort: zod_1.z.string().optional(),
    dest: zod_1.z.string().optional(),
    destPort: zod_1.z.string().optional(),
    comment: zod_1.z.string().max(200).optional()
});
exports.portForwardSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50),
    protocol: zod_1.z.enum(['tcp', 'udp']),
    sourcePort: zod_1.z.number().int().min(1).max(65535),
    destIP: zod_1.z.string().ip('Invalid IP address'),
    destPort: zod_1.z.number().int().min(1).max(65535),
    comment: zod_1.z.string().max(200).optional()
});
//# sourceMappingURL=validation.js.map