'use strict';

require('dotenv').config();

const http = require('http');
const app = require('./app');
const { initSocket } = require('./config/socket');

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
  console.log(`VEHIX API & Socket.IO running on port ${PORT}`);
});
