const { Server } = require('socket.io');

let io = null;

const initSocket = (server) => {
  if (io) return io;
  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });
  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io chưa được khởi tạo. Gọi initSocket() trước.');
  }
  return io;
};

module.exports = { initSocket, getIO };