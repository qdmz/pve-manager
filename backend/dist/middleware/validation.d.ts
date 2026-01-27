import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
export declare const validateRequest: (schema: z.ZodSchema) => ((req: Request, res: Response, next: NextFunction) => void);
export declare const registerSchema: z.ZodEffects<z.ZodObject<{
    email: z.ZodString;
    username: z.ZodString;
    password: z.ZodString;
    confirmPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
}, {
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
}>, {
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
}, {
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
}>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const changePasswordSchema: z.ZodEffects<z.ZodObject<{
    currentPassword: z.ZodString;
    newPassword: z.ZodString;
    confirmPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    confirmPassword: string;
    currentPassword: string;
    newPassword: string;
}, {
    confirmPassword: string;
    currentPassword: string;
    newPassword: string;
}>, {
    confirmPassword: string;
    currentPassword: string;
    newPassword: string;
}, {
    confirmPassword: string;
    currentPassword: string;
    newPassword: string;
}>;
export declare const createVMSchema: z.ZodObject<{
    name: z.ZodString;
    node: z.ZodString;
    vmid: z.ZodOptional<z.ZodNumber>;
    cpus: z.ZodNumber;
    memory: z.ZodNumber;
    disk: z.ZodNumber;
    storage: z.ZodString;
    network: z.ZodOptional<z.ZodObject<{
        bridge: z.ZodOptional<z.ZodString>;
        model: z.ZodOptional<z.ZodEnum<["e1000", "virtio", "rtl8139", "vmxnet3"]>>;
        firewall: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        model?: "e1000" | "virtio" | "rtl8139" | "vmxnet3" | undefined;
        bridge?: string | undefined;
        firewall?: boolean | undefined;
    }, {
        model?: "e1000" | "virtio" | "rtl8139" | "vmxnet3" | undefined;
        bridge?: string | undefined;
        firewall?: boolean | undefined;
    }>>;
    os: z.ZodObject<{
        type: z.ZodEnum<["linux", "windows", "other"]>;
        template: z.ZodOptional<z.ZodString>;
        iso: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        type: "other" | "linux" | "windows";
        template?: string | undefined;
        iso?: string | undefined;
    }, {
        type: "other" | "linux" | "windows";
        template?: string | undefined;
        iso?: string | undefined;
    }>;
    cloudInit: z.ZodOptional<z.ZodObject<{
        hostname: z.ZodOptional<z.ZodString>;
        user: z.ZodOptional<z.ZodString>;
        password: z.ZodOptional<z.ZodString>;
        sshKeys: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        user?: string | undefined;
        password?: string | undefined;
        hostname?: string | undefined;
        sshKeys?: string[] | undefined;
    }, {
        user?: string | undefined;
        password?: string | undefined;
        hostname?: string | undefined;
        sshKeys?: string[] | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    node: string;
    cpus: number;
    memory: number;
    disk: number;
    storage: string;
    os: {
        type: "other" | "linux" | "windows";
        template?: string | undefined;
        iso?: string | undefined;
    };
    vmid?: number | undefined;
    network?: {
        model?: "e1000" | "virtio" | "rtl8139" | "vmxnet3" | undefined;
        bridge?: string | undefined;
        firewall?: boolean | undefined;
    } | undefined;
    cloudInit?: {
        user?: string | undefined;
        password?: string | undefined;
        hostname?: string | undefined;
        sshKeys?: string[] | undefined;
    } | undefined;
}, {
    name: string;
    node: string;
    cpus: number;
    memory: number;
    disk: number;
    storage: string;
    os: {
        type: "other" | "linux" | "windows";
        template?: string | undefined;
        iso?: string | undefined;
    };
    vmid?: number | undefined;
    network?: {
        model?: "e1000" | "virtio" | "rtl8139" | "vmxnet3" | undefined;
        bridge?: string | undefined;
        firewall?: boolean | undefined;
    } | undefined;
    cloudInit?: {
        user?: string | undefined;
        password?: string | undefined;
        hostname?: string | undefined;
        sshKeys?: string[] | undefined;
    } | undefined;
}>;
export declare const updateVMSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    cpus: z.ZodOptional<z.ZodNumber>;
    memory: z.ZodOptional<z.ZodNumber>;
    description: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    cpus?: number | undefined;
    memory?: number | undefined;
    description?: string | undefined;
}, {
    name?: string | undefined;
    cpus?: number | undefined;
    memory?: number | undefined;
    description?: string | undefined;
}>;
export declare const createApiKeySchema: z.ZodObject<{
    name: z.ZodString;
    permissions: z.ZodArray<z.ZodString, "many">;
    expiresIn: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    name: string;
    permissions: string[];
    expiresIn?: number | undefined;
}, {
    name: string;
    permissions: string[];
    expiresIn?: number | undefined;
}>;
export declare const firewallRuleSchema: z.ZodObject<{
    type: z.ZodEnum<["in", "out"]>;
    action: z.ZodEnum<["ACCEPT", "DROP", "REJECT"]>;
    protocol: z.ZodEnum<["tcp", "udp", "icmp", "any"]>;
    source: z.ZodOptional<z.ZodString>;
    sourcePort: z.ZodOptional<z.ZodString>;
    dest: z.ZodOptional<z.ZodString>;
    destPort: z.ZodOptional<z.ZodString>;
    comment: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "in" | "out";
    action: "ACCEPT" | "DROP" | "REJECT";
    protocol: "tcp" | "udp" | "icmp" | "any";
    source?: string | undefined;
    sourcePort?: string | undefined;
    dest?: string | undefined;
    destPort?: string | undefined;
    comment?: string | undefined;
}, {
    type: "in" | "out";
    action: "ACCEPT" | "DROP" | "REJECT";
    protocol: "tcp" | "udp" | "icmp" | "any";
    source?: string | undefined;
    sourcePort?: string | undefined;
    dest?: string | undefined;
    destPort?: string | undefined;
    comment?: string | undefined;
}>;
export declare const portForwardSchema: z.ZodObject<{
    name: z.ZodString;
    protocol: z.ZodEnum<["tcp", "udp"]>;
    sourcePort: z.ZodNumber;
    destIP: z.ZodString;
    destPort: z.ZodNumber;
    comment: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    protocol: "tcp" | "udp";
    sourcePort: number;
    destPort: number;
    destIP: string;
    comment?: string | undefined;
}, {
    name: string;
    protocol: "tcp" | "udp";
    sourcePort: number;
    destPort: number;
    destIP: string;
    comment?: string | undefined;
}>;
//# sourceMappingURL=validation.d.ts.map