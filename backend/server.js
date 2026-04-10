const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Import Models
const RequestLog = require('./models/Request');
const Alert = require('./models/Alert');

// Import Middleware
const { detectRules } = require('./middleware/ruleBasedDetector');
const { detectML } = require('./middleware/mlDetector');
const { calculateRiskScore, getSeverity } = require('./middleware/riskScorer');

const app = express();
const server = http.createServer(app);

// Socket.io for Real-time alerts
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Real-time connections
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// Make io accessible globally
app.set('io', io);

// Basic Middleware
app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan('dev'));

// MongoDB Connection (Using In-Memory Server for Hackathon Demo)
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

const connectDB = async () => {
  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    
    await mongoose.connect(uri);
    console.log('✅ Connected to In-Memory MongoDB (Hackathon Mode)');
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err.message);
  }
};

connectDB();

// WAF Middleware - Intercept all API routes
const WAFMiddleware = async (req, res, next) => {
  // Ignore health/metrics routes for WAF evaluation
  if (['/api/health', '/api/metrics', '/api/alerts', '/api/requests'].includes(req.path)) {
    return next();
  }

  const startTime = Date.now();

  try {
    // 1. Rule-Based Detection
    const ruleResult = detectRules(req);
    
    // 2. ML Based Detection
    const mlResult = await detectML(req);

    // 3. Risk Scoring & Decision
    const riskScore = calculateRiskScore(ruleResult, mlResult);
    // Block if rules detected attack OR ML confidence is high
    const isMalicious = ruleResult.isMalicious || mlResult.isMalicious;
    const blocked = ruleResult.isMalicious || (mlResult.isMalicious && mlResult.confidence > 0.6) || riskScore >= 45;
    // Assign severity: if blocked by rules, minimum 'high'
    const severity = ruleResult.isMalicious
      ? (riskScore >= 80 ? 'critical' : 'high')
      : getSeverity(riskScore);

    const attackType = ruleResult.attackType !== 'none' 
      ? ruleResult.attackType 
      : (mlResult.attackType !== 'none' ? mlResult.attackType : 'none');

    // Persist Request
    const requestLog = new RequestLog({
      timestamp: new Date(),
      ip: req.ip || req.connection.remoteAddress,
      method: req.method,
      url: req.originalUrl,
      headers: req.headers,
      body: req.body,
      query: req.query,
      isMalicious,
      attackType,
      riskScore,
      ruleBasedResult: ruleResult,
      mlResult,
      blocked
    });

    await requestLog.save().catch(err => console.error('DB Error Logging Request:', err));

    // Generate Alert if malicious
    if (isMalicious) {
      const alert = new Alert({
        timestamp: new Date(),
        severity,
        attackType,
        sourceIP: req.ip || req.connection.remoteAddress,
        targetURL: req.originalUrl,
        details: `Risk Score: ${riskScore}. Blocked: ${blocked}. Rules: ${ruleResult.attackType}. ML: ${mlResult.attackType}`,
        resolved: false
      });
      await alert.save().catch(err => console.error('DB Error Logging Alert:', err));
      
      // Emit via Socket.io
      io.emit('new_alert', alert);
    }
    
    // Emit request via socket
    io.emit('new_request', requestLog);
    
    req.wafData = requestLog; // attach WAF data for downstream

    // Take Action
    if (blocked) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Request blocked by SentinelAI WAF',
        referenceId: requestLog._id
      });
    }

    // Attach response time headers (just informational)
    res.setHeader('X-WAF-Latency', `${Date.now() - startTime}ms`);
    next();

  } catch (error) {
    console.error('WAF Error processing request:', error);
    // Fail Open if WAF crashes to prevent system downtime.
    next();
  }
};

app.use(WAFMiddleware);

// --- API Endpoints ---

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

app.get('/api/metrics', async (req, res) => {
  try {
    const totalRequests = await RequestLog.countDocuments();
    const maliciousCount = await RequestLog.countDocuments({ isMalicious: true });
    const blockedCount = await RequestLog.countDocuments({ blocked: true });
    
    const attackTypesAgg = await RequestLog.aggregate([
      { $match: { isMalicious: true } },
      { $group: { _id: "$attackType", count: { $sum: 1 } } }
    ]);
    
    res.json({
      totalRequests,
      maliciousRequests: maliciousCount,
      blockedRequests: blockedCount,
      detectionRate: totalRequests ? ((maliciousCount / totalRequests) * 100).toFixed(2) : 0,
      attackDistribution: attackTypesAgg
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

app.get('/api/alerts', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const alerts = await Alert.find().sort({ timestamp: -1 }).limit(limit);
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

app.get('/api/requests', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const requests = await RequestLog.find().sort({ timestamp: -1 }).limit(limit).select('-headers -body');
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch requests' });
  }
});

// A test endpoint to receive attacks against
app.all('/api/test', (req, res) => {
  res.json({ 
    message: 'Request passed successfully. You reached the protected resource.', 
    query: req.query, 
    body: req.body 
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Bad Request', message: 'Invalid JSON payload' });
  }
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 SentinelAI Backend running on port ${PORT}`);
});
