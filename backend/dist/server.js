"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app_1 = __importDefault(require("./app"));
const database_1 = require("./utils/database");
const createAdmin_1 = require("./scripts/createAdmin");
const PORT = process.env.PORT || 5000;
async function startServer() {
    try {
        try {
            await (0, database_1.connectDatabase)();
            console.log('✅ Database connected');
            try {
                await (0, createAdmin_1.createAdminUser)();
                console.log('✅ Admin user checked');
            }
            catch (error) {
                console.error('⚠️  Failed to check/create admin user:', error);
            }
        }
        catch (error) {
            console.error('⚠️  Failed to connect to database:', error);
        }
        app_1.default.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📖 API Documentation: http://localhost:${PORT}/api-docs`);
        });
    }
    catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}
startServer();
//# sourceMappingURL=server.js.map