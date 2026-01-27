"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const https_1 = __importDefault(require("https"));
class PVEClient {
    constructor(host, username, password, realm = 'pam') {
        this.host = host;
        this.username = username;
        this.password = password;
        this.realm = realm;
        this.ticket = null;
        this.csrfToken = null;
        this.api = axios_1.default.create({
            baseURL: `https://${host}:8006/api2/json`,
            httpsAgent: new https_1.default.Agent({
                rejectUnauthorized: false
            }),
            timeout: 30000,
        });
    }
    async authenticate() {
        try {
            const response = await this.api.post('/access/ticket', {
                username: this.username,
                password: this.password,
                realm: this.realm
            });
            const { ticket, CSRFPreventionToken } = response.data.data;
            this.ticket = ticket;
            this.csrfToken = CSRFPreventionToken;
            this.api.defaults.headers.common['Cookie'] = `PVEAuthCookie=${ticket}`;
            this.api.defaults.headers.common['CSRFPreventionToken'] = CSRFPreventionToken;
            return { ticket, csrfToken: CSRFPreventionToken };
        }
        catch (error) {
            throw new Error('PVE authentication failed');
        }
    }
    async getNodes() {
        const response = await this.api.get('/nodes');
        return response.data.data;
    }
    async getNodeStatus(node) {
        const response = await this.api.get(`/nodes/${node}/status`);
        return response.data.data;
    }
    async getVMs(node) {
        if (node) {
            const response = await this.api.get(`/nodes/${node}/qemu`);
            return response.data.data;
        }
        const nodes = await this.getNodes();
        const allVMs = [];
        for (const nodeInfo of nodes) {
            try {
                const node = nodeInfo.node;
                const vms = await this.getVMs(node);
                allVMs.push(...vms.map((vm) => ({ ...vm, node })));
            }
            catch (error) {
                console.error(`Failed to get VMs from node ${nodeInfo.node}:`, error);
            }
        }
        return allVMs;
    }
    async getVM(node, vmid) {
        const response = await this.api.get(`/nodes/${node}/qemu/${vmid}`);
        return response.data.data;
    }
    async getVMStatus(node, vmid) {
        const response = await this.api.get(`/nodes/${node}/qemu/${vmid}/status/current`);
        return response.data.data;
    }
    async createVM(node, config) {
        const response = await this.api.post(`/nodes/${node}/qemu`, config);
        return response.data.data;
    }
    async startVM(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/status/start`);
        return response.data.data;
    }
    async stopVM(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/status/stop`);
        return response.data.data;
    }
    async shutdownVM(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/status/shutdown`);
        return response.data.data;
    }
    async rebootVM(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/status/reboot`);
        return response.data.data;
    }
    async suspendVM(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/status/suspend`);
        return response.data.data;
    }
    async resumeVM(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/status/resume`);
        return response.data.data;
    }
    async deleteVM(node, vmid, purge = true) {
        const response = await this.api.delete(`/nodes/${node}/qemu/${vmid}`, {
            params: { purge }
        });
        return response.data.data;
    }
    async cloneVM(node, vmid, config) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/clone`, config);
        return response.data.data;
    }
    async migrateVM(node, vmid, targetNode) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/migrate`, {
            target: targetNode
        });
        return response.data.data;
    }
    async updateVMConfig(node, vmid, config) {
        const response = await this.api.put(`/nodes/${node}/qemu/${vmid}/config`, config);
        return response.data.data;
    }
    async getVMConfig(node, vmid) {
        const response = await this.api.get(`/nodes/${node}/qemu/${vmid}/config`);
        return response.data.data;
    }
    async getVMSnapshots(node, vmid) {
        const response = await this.api.get(`/nodes/${node}/qemu/${vmid}/snapshot`);
        return response.data.data;
    }
    async createVMSnapshot(node, vmid, name, description) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/snapshot`, {
            snapname: name,
            description
        });
        return response.data.data;
    }
    async rollbackVMSnapshot(node, vmid, snapname) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/snapshot/${snapname}/rollback`);
        return response.data.data;
    }
    async deleteVMSnapshot(node, vmid, snapname) {
        const response = await this.api.delete(`/nodes/${node}/qemu/${vmid}/snapshot/${snapname}`);
        return response.data.data;
    }
    async createVMBackup(node, vmid, config) {
        const response = await this.api.post(`/nodes/${node}/vzdump`, {
            vmid,
            ...config
        });
        return response.data.data;
    }
    async getVMFirewall(node, vmid) {
        const response = await this.api.get(`/nodes/${node}/qemu/${vmid}/firewall`);
        return response.data.data;
    }
    async getVMFirewallRules(node, vmid) {
        const response = await this.api.get(`/nodes/${node}/qemu/${vmid}/firewall/rules`);
        return response.data.data;
    }
    async createVMFirewallRule(node, vmid, rule) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/firewall/rules`, rule);
        return response.data.data;
    }
    async updateVMFirewallRule(node, vmid, pos, rule) {
        const response = await this.api.put(`/nodes/${node}/qemu/${vmid}/firewall/rules/${pos}`, rule);
        return response.data.data;
    }
    async deleteVMFirewallRule(node, vmid, pos) {
        const response = await this.api.delete(`/nodes/${node}/qemu/${vmid}/firewall/rules/${pos}`);
        return response.data.data;
    }
    async getVNCProxy(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/vncproxy`);
        return response.data.data;
    }
    async getVNCTicket(node, vmid) {
        const response = await this.api.post(`/nodes/${node}/qemu/${vmid}/vncproxy`, {
            websocket: 1
        });
        return response.data.data;
    }
    async getStorage(node) {
        if (node) {
            const response = await this.api.get(`/nodes/${node}/storage`);
            return response.data.data;
        }
        const response = await this.api.get('/storage');
        return response.data.data;
    }
    async getStorageContent(node, storage) {
        const response = await this.api.get(`/nodes/${node}/storage/${storage}/content`);
        return response.data.data;
    }
    async getNetworks(node) {
        const response = await this.api.get(`/nodes/${node}/network`);
        return response.data.data;
    }
    async getClusterStatus() {
        const response = await this.api.get('/cluster/status');
        return response.data.data;
    }
    async getClusterResources() {
        const response = await this.api.get('/cluster/resources');
        return response.data.data;
    }
    async getTaskStatus(node, upid) {
        const response = await this.api.get(`/nodes/${node}/tasks/${upid}/status`);
        return response.data.data;
    }
    async getTaskLog(node, upid) {
        const response = await this.api.get(`/nodes/${node}/tasks/${upid}/log`);
        return response.data.data;
    }
}
exports.default = PVEClient;
//# sourceMappingURL=pveClient.js.map