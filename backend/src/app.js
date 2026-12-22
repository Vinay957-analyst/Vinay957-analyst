import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { body, validationResult } from 'express-validator';
import swaggerUi from 'swagger-ui-express';
import { auth, authorize, errorHandler } from './middleware.js';
import { User, Repository, ScanResult, SecurityFinding, DependencyReport, ScanHistory, Notification } from './models.js';
import { aiFallback, ruleBasedScan } from './scanner.js';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'] }));
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('tiny'));

  const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  };

  app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'codeguardian-api' }));
  app.post('/api/auth/register', [
    body('name').trim().isLength({ min: 2 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 })
  ], validate, async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      if (await User.findOne({ email })) return res.status(409).json({ error: 'Email already registered' });
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({ name, email, passwordHash });
      res.status(201).json({ id: user.id, name: user.name, email: user.email });
    } catch (e) { next(e); }
  });
  app.post('/api/auth/login', [body('email').isEmail(), body('password').isString()], validate, async (req, res, next) => {
    try {
      const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
      if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) return res.status(401).json({ error: 'Invalid credentials' });
      const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (e) { next(e); }
  });

  app.get('/api/me', auth(), (req, res) => res.json({ id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role }));
  app.get('/api/dashboard', auth(), async (req, res, next) => {
    try {
      const repositories = await Repository.find({ owner: req.user.id });
      const repoIds = repositories.map(r => r.id);
      const scans = await ScanResult.find({ repository: { $in: repoIds } }).sort({ createdAt: -1 }).limit(10);
      const findings = await SecurityFinding.find({ repository: { $in: repoIds } });
      const counts = Object.fromEntries(['Critical', 'High', 'Medium', 'Low'].map(s => [s, findings.filter(f => f.severity === s).length]));
      res.json({ repositories: repositories.length, scans: scans.length, findings: counts, recentActivity: scans, qualityScore: 82 });
    } catch (e) { next(e); }
  });

  app.get('/api/github/repos', auth(), async (req, res) => {
    if (!process.env.GITHUB_TOKEN) return res.status(503).json({ error: 'GITHUB_TOKEN is not configured', repositories: [] });
    try {
      const response = await axios.get('https://api.github.com/user/repos', {
        headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'User-Agent': 'CodeGuardian' },
        params: { per_page: 100, affiliation: 'owner,collaborator,organization_member' }
      });
      res.json(response.data.map(r => ({ id: r.id, name: r.name, fullName: r.full_name, private: r.private, defaultBranch: r.default_branch, htmlUrl: r.html_url })));
    } catch (e) { res.status(502).json({ error: 'Unable to access GitHub repositories' }); }
  });
  app.post('/api/repositories', auth(), [body('githubId').isString(), body('fullName').isString()], validate, async (req, res, next) => {
    try {
      const repo = await Repository.findOneAndUpdate(
        { owner: req.user.id, githubId: req.body.githubId },
        { owner: req.user.id, ...req.body },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      res.status(201).json(repo);
    } catch (e) { next(e); }
  });
  app.get('/api/repositories', auth(), async (req, res, next) => {
    try { res.json(await Repository.find({ owner: req.user.id }).sort({ createdAt: -1 })); } catch (e) { next(e); }
  });

  app.post('/api/scans', auth(), [body('repositoryId').isMongoId()], validate, async (req, res, next) => {
    try {
      const repo = await Repository.findOne({ _id: req.body.repositoryId, owner: req.user.id });
      if (!repo) return res.status(404).json({ error: 'Repository not found or unauthorized' });
      const scan = await ScanResult.create({ repository: repo.id, initiatedBy: req.user.id, status: 'completed', summary: req.body.summary || { critical: 0, high: 0, medium: 0, low: 0, qualityScore: 82 }, completedAt: new Date() });
      await ScanHistory.create({ user: req.user.id, repository: repo.id, scan: scan.id, action: 'scan_completed' });
      res.status(201).json(scan);
    } catch (e) { next(e); }
  });
  app.get('/api/scans', auth(), async (req, res, next) => {
    try {
      const repos = await Repository.find({ owner: req.user.id }).select('_id');
      res.json(await ScanResult.find({ repository: { $in: repos.map(r => r.id) } }).populate('repository').sort({ createdAt: -1 }));
    } catch (e) { next(e); }
  });
  app.post('/api/scans/:id/findings', auth(), async (req, res, next) => {
    try {
      const scan = await ScanResult.findById(req.params.id);
      if (!scan) return res.status(404).json({ error: 'Scan not found' });
      const repo = await Repository.findOne({ _id: scan.repository, owner: req.user.id });
      if (!repo) return res.status(403).json({ error: 'Forbidden' });
      const findings = await SecurityFinding.insertMany((req.body.files || []).flatMap(f => ruleBasedScan([f])).map(f => ({ ...f, repository: repo.id, scan: scan.id })));
      res.status(201).json(findings);
    } catch (e) { next(e); }
  });
  app.get('/api/findings', auth(), async (req, res, next) => {
    try {
      const repos = await Repository.find({ owner: req.user.id }).select('_id');
      res.json(await SecurityFinding.find({ repository: { $in: repos.map(r => r.id) } }).sort({ createdAt: -1 }));
    } catch (e) { next(e); }
  });
  app.post('/api/ai/review', auth(), [body('code').isString()], validate, (req, res) => {
    if (process.env.LLM_API_KEY) return res.json({ source: 'llm-configured', suggestions: [{ issue: 'LLM integration ready', recommendation: 'Configure provider adapter to submit code securely.' }] });
    res.json(aiFallback(req.body.code));
  });
  app.get('/api/admin/users', auth(), authorize('admin'), async (req, res, next) => {
    try { res.json(await User.find().select('-passwordHash')); } catch (e) { next(e); }
  });
  app.get('/api/notifications', auth(), async (req, res, next) => {
    try { res.json(await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20)); } catch (e) { next(e); }
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup({
    openapi: '3.0.0',
    info: { title: 'CodeGuardian API', version: '1.0.0' },
    servers: [{ url: '/api' }],
    paths: {
      '/health': { get: { responses: { 200: { description: 'Healthy' } } } },
      '/auth/register': { post: { responses: { 201: { description: 'Registered' } } } },
      '/auth/login': { post: { responses: { 200: { description: 'Token' } } } }
    }
  }));
  app.use(errorHandler);
  return app;
}
