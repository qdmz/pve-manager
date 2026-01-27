"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAdminUser = createAdminUser;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../utils/database");
async function createAdminUser() {
    try {
        const existingAdmin = await database_1.prisma.user.findFirst({
            where: { role: 'ADMIN' }
        });
        if (existingAdmin) {
            console.log('✅ Admin user already exists');
            return;
        }
        const hashedPassword = await bcryptjs_1.default.hash('admin123', 12);
        const adminUser = await database_1.prisma.user.create({
            data: {
                email: 'admin@example.com',
                username: 'admin',
                password: hashedPassword,
                role: 'ADMIN',
                status: 'ACTIVE',
                vmQuota: 50,
                emailVerified: true
            }
        });
        console.log('✅ Admin user created successfully');
        console.log('📧 Email: admin@example.com');
        console.log('🔑 Password: admin123');
        console.log('⚠️  Please change the default password immediately!');
    }
    catch (error) {
        console.error('❌ Failed to create admin user:', error);
        process.exit(1);
    }
    finally {
        await database_1.prisma.$disconnect();
    }
}
if (require.main === module) {
    createAdminUser();
}
//# sourceMappingURL=createAdmin.js.map