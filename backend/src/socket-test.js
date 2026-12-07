import http from "http";
import initializeSockets from "./sockets/sockets.js";

const server = http.createServer();
initializeSockets(server);

const port = process.env.PORT || 3000;

if (!process.env.NODE_TEST_CONTEXT) {
    server.listen(port, () => {
        console.log(`Socket.IO test server is running on port ${port}`);
    });
}