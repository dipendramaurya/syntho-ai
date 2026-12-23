import 'dotenv/config';
import connectDB from './config/db.js';
import app from './app.js';

// Connect to MongoDB Database
connectDB();

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 5000;

// Try to listen on a port; if it's busy, attempt the next one
const startServer = (port) => {
  const server = app.listen(port, () => {
    console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${port} 🚀`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} is already in use. Trying port ${port + 1}...`);
      // Try next port
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });

  // Handle unhandled promise rejections gracefully
  process.on('unhandledRejection', (err) => {
    console.error(`Unhandled Rejection Error: ${err.message}`);
    // Close server & exit process
    server.close(() => process.exit(1));
  });
};

startServer(DEFAULT_PORT);