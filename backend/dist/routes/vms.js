"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.vmRoutes = void 0;
const express_1 = __importDefault(require("express"));
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const validation_1 = require("../middleware/validation");
const errorHandler_1 = require("../middleware/errorHandler");
const pveClient_1 = __importDefault(require("../utils/pveClient"));
const router = express_1.default.Router();
exports.vmRoutes = router;
const pveClient = new pveClient_1.default(process.env.PVE_HOST || 'localhost', process.env.PVE_USERNAME || 'root', process.env.PVE_PASSWORD || '', process.env.PVE_REALM || 'pam');
pveClient.authenticate().catch(console.error);
router.use(auth_1.authenticateToken);
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = 1, limit = 10, search, status, node } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const where = {};
    if (req.user.role === 'user') {
        where.userId = req.user.id;
    }
    if (search) {
        where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { ip: { contains: search } }
        ];
    }
    if (status)
        where.status = status;
    if (node)
        where.node = node;
    const [vms, total] = await Promise.all([
        database_1.prisma.virtualMachine.findMany({
            where,
            include: {
                user: {
                    select: { id: true, username: true, email: true }
                }
            },
            skip,
            take: Number(limit),
            orderBy: { createdAt: 'desc' }
        }),
        database_1.prisma.virtualMachine.count({ where })
    ]);
    res.json({
        vms,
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
    const vm = await database_1.prisma.virtualMachine.findUnique({
        where: { id },
        include: {
            user: {
                select: { id: true, username: true, email: true }
            },
            snapshots: {
                orderBy: { createdAt: 'desc' }
            },
            backups: {
                orderBy: { createdAt: 'desc' }
            }
        }
    });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        const pveStatus = await pveClient.getVMStatus(vm.node, vm.vmid);
        vm.status = pveStatus.status || vm.status;
    }
    catch (error) {
        console.error(`Failed to get real-time status for VM ${vm.name}:`, error);
    }
    res.json({ vm });
}));
router.post('/', (0, validation_1.validateRequest)(validation_1.createVMSchema), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { name, node, cpus, memory, disk, storage, network, os, cloudInit } = req.body;
    if (req.user.role === 'user') {
        const user = await database_1.prisma.user.findUnique({ where: { id: req.user.id } });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (user.vmCount >= user.vmQuota) {
            return res.status(400).json({ error: 'VM quota exceeded' });
        }
    }
    const existingVMs = await database_1.prisma.virtualMachine.findMany({
        select: { vmid: true }
    });
    const usedVMIDs = new Set(existingVMs.map(vm => vm.vmid));
    let vmid = 100;
    while (usedVMIDs.has(vmid)) {
        vmid++;
    }
    const vmConfig = {
        vmid,
        name,
        cores: cpus,
        memory,
        ostype: os.type === 'linux' ? 'l26' : os.type === 'windows' ? 'win11' : 'other',
        ide2: `file=local:iso/${os.iso || 'none'},media=cdrom`,
        scsi0: `${storage}:${vmid}/vm-${vmid}-disk-0.qcow2,size=${disk}G`,
        net0: network ? `model=${network.model || 'virtio'},bridge=${network.bridge || 'vmbr0'}${network.firewall ? ',firewall=1' : ''}` : undefined,
        description: `Created by ${req.user.email}`,
        ...cloudInit
    };
    try {
        const pveResult = await pveClient.createVM(node, vmConfig);
        const vm = await database_1.prisma.virtualMachine.create({
            data: {
                name,
                node,
                vmid,
                cpus,
                memory,
                disk,
                storage,
                status: 'stopped',
                userId: req.user.id,
                ip: network?.ip || null,
                osType: os.type,
                config: vmConfig
            },
            include: {
                user: {
                    select: { id: true, username: true, email: true }
                }
            }
        });
        await database_1.prisma.user.update({
            where: { id: req.user.id },
            data: { vmCount: { increment: 1 } }
        });
        await database_1.prisma.auditLog.create({
            data: {
                userId: req.user.id,
                action: 'vm.create',
                resource: 'vm',
                resourceId: vm.id,
                status: 'success',
                message: `Created VM ${name} (VMID: ${vmid})`,
                ip: req.ip || 'unknown'
            }
        });
        res.status(201).json({ message: 'VM created successfully', vm });
    }
    catch (error) {
        await database_1.prisma.auditLog.create({
            data: {
                userId: req.user.id,
                action: 'vm.create',
                resource: 'vm',
                resourceId: 'failed',
                status: 'failed',
                message: `Failed to create VM ${name}: ${error}`,
                ip: req.ip || 'unknown'
            }
        });
        throw error;
    }
}));
router.put('/:id', (0, validation_1.validateRequest)(validation_1.updateVMSchema), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { name, cpus, memory, description } = req.body;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    if (cpus || memory) {
        try {
            const pveConfig = {};
            if (cpus)
                pveConfig.cores = cpus;
            if (memory)
                pveConfig.memory = memory;
            await pveClient.updateVMConfig(vm.node, vm.vmid, pveConfig);
        }
        catch (error) {
            return res.status(400).json({ error: 'Failed to update VM configuration' });
        }
    }
    const updatedVM = await database_1.prisma.virtualMachine.update({
        where: { id },
        data: {
            name,
            cpus,
            memory,
            description
        },
        include: {
            user: {
                select: { id: true, username: true, email: true }
            }
        }
    });
    await database_1.prisma.auditLog.create({
        data: {
            userId: req.user.id,
            action: 'vm.update',
            resource: 'vm',
            resourceId: vm.id,
            status: 'success',
            message: `Updated VM ${vm.name}`,
            ip: req.ip || 'unknown'
        }
    });
    res.json({ message: 'VM updated successfully', vm: updatedVM });
}));
router.delete('/:id', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        await pveClient.deleteVM(vm.node, vm.vmid);
        await database_1.prisma.virtualMachine.delete({ where: { id } });
        await database_1.prisma.user.update({
            where: { id: vm.userId },
            data: { vmCount: { decrement: 1 } }
        });
        await database_1.prisma.auditLog.create({
            data: {
                userId: req.user.id,
                action: 'vm.delete',
                resource: 'vm',
                resourceId: vm.id,
                status: 'success',
                message: `Deleted VM ${vm.name} (VMID: ${vm.vmid})`,
                ip: req.ip || 'unknown'
            }
        });
        res.json({ message: 'VM deleted successfully' });
    }
    catch (error) {
        return res.status(400).json({ error: 'Failed to delete VM' });
    }
}));
router.post('/:id/start', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        await pveClient.startVM(vm.node, vm.vmid);
        await database_1.prisma.virtualMachine.update({
            where: { id },
            data: { status: 'running' }
        });
        await database_1.prisma.auditLog.create({
            data: {
                userId: req.user.id,
                action: 'vm.start',
                resource: 'vm',
                resourceId: vm.id,
                status: 'success',
                message: `Started VM ${vm.name}`,
                ip: req.ip || 'unknown'
            }
        });
        res.json({ message: 'VM started successfully' });
    }
    catch (error) {
        res.status(400).json({ error: 'Failed to start VM' });
    }
}));
router.post('/:id/stop', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        await pveClient.stopVM(vm.node, vm.vmid);
        await database_1.prisma.virtualMachine.update({
            where: { id },
            data: { status: 'stopped' }
        });
        await database_1.prisma.auditLog.create({
            data: {
                userId: req.user.id,
                action: 'vm.stop',
                resource: 'vm',
                resourceId: vm.id,
                status: 'success',
                message: `Stopped VM ${vm.name}`,
                ip: req.ip || 'unknown'
            }
        });
        res.json({ message: 'VM stopped successfully' });
    }
    catch (error) {
        res.status(400).json({ error: 'Failed to stop VM' });
    }
}));
router.post('/:id/restart', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        await pveClient.rebootVM(vm.node, vm.vmid);
        await database_1.prisma.auditLog.create({
            data: {
                userId: req.user.id,
                action: 'vm.restart',
                resource: 'vm',
                resourceId: vm.id,
                status: 'success',
                message: `Restarted VM ${vm.name}`,
                ip: req.ip || 'unknown'
            }
        });
        res.json({ message: 'VM restarted successfully' });
    }
    catch (error) {
        res.status(400).json({ error: 'Failed to restart VM' });
    }
}));
router.get('/:id/snapshots', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        const snapshots = await pveClient.getVMSnapshots(vm.node, vm.vmid);
        res.json({ snapshots });
    }
    catch (error) {
        res.status(400).json({ error: 'Failed to get snapshots' });
    }
}));
router.post('/:id/snapshots', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        const snapshot = await pveClient.createVMSnapshot(vm.node, vm.vmid, name, description);
        await database_1.prisma.snapshot.create({
            data: {
                name,
                description,
                snapname: name,
                vmId: vm.id,
                userId: req.user.id
            }
        });
        res.json({ message: 'Snapshot created successfully', snapshot });
    }
    catch (error) {
        res.status(400).json({ error: 'Failed to create snapshot' });
    }
}));
router.get('/:id/vnc', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const vm = await database_1.prisma.virtualMachine.findUnique({ where: { id } });
    if (!vm) {
        return res.status(404).json({ error: 'VM not found' });
    }
    if (req.user.role === 'user' && vm.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }
    try {
        const vncInfo = await pveClient.getVNCTicket(vm.node, vm.vmid);
        res.json({ vncInfo });
    }
    catch (error) {
        res.status(400).json({ error: 'Failed to get VNC connection info' });
    }
}));
//# sourceMappingURL=vms.js.map