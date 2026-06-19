const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const { resumeQueuedCrawls } = require('./services/crawlQueue');

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Routes
app.use('/api/audit', require('./routes/auditRoutes'));
app.use('/api/websites', require('./routes/websiteRoutes'));

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  const dbConnected = await connectDB();
  if (dbConnected) {
    await resumeQueuedCrawls();
  }
};

startServer();
