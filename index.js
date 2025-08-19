const dotenv = require("dotenv");
const connectDB = require("./config/db")
const http = require("http");
const { initializeSocket } = require("./utils/socket");

dotenv.config();

const app = require("./app")

connectDB()

// Create HTTP server
const server = http.createServer(app);

console.log('Initializing Socket.IO server...');
// Initialize socket.io
const io = initializeSocket(server);

// Log when socket is initialized
io.on('connection', (socket) => {
    console.log('✅ A client connected to Socket.IO');
    
    socket.on('disconnect', () => {
        console.log('❌ A client disconnected from Socket.IO');
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`✅ Server is running on port http://localhost:${PORT}`);
    console.log(`✅ Socket.IO is running on ws://localhost:${PORT}`);
});