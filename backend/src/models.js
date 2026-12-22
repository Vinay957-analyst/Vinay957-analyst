import mongoose from 'mongoose';

const { Schema } = mongoose;
const baseOptions = { timestamps: true };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  githubId: String
}, baseOptions);

const repositorySchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  githubId: { type: String, required: true },
  name: { type: String, required: true },
  fullName: { type: String, required: true },
  private: Boolean,
  defaultBranch: String,
  htmlUrl: String
}, baseOptions);
repositorySchema.index({ owner: 1, githubId: 1 }, { unique: true });

const findingSchema = new Schema({
  repository: { type: Schema.Types.ObjectId, ref: 'Repository', required: true, index: true },
  scan: { type: Schema.Types.ObjectId, ref: 'ScanResult' },
  ruleId: String,
  title: { type: String, required: true },
  description: String,
  severity: { type: String, enum: ['Critical', 'High', 'Medium', 'Low'], required: true },
  filePath: String,
  line: Number,
  verified: { type: Boolean, default: true },
  aiExplanation: String
}, baseOptions);

const scanSchema = new Schema({
  repository: { type: Schema.Types.ObjectId, ref: 'Repository', required: true, index: true },
  initiatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['queued', 'running', 'completed', 'failed'], default: 'queued' },
  summary: {
    critical: { type: Number, default: 0 },
    high: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    low: { type: Number, default: 0 },
    qualityScore: { type: Number, default: 0 }
  },
  completedAt: Date,
  error: String
}, baseOptions);

const dependencySchema = new Schema({
  repository: { type: Schema.Types.ObjectId, ref: 'Repository', required: true },
  ecosystem: String,
  name: String,
  version: String,
  vulnerabilities: [{ id: String, severity: String, summary: String }]
}, baseOptions);

const historySchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  repository: { type: Schema.Types.ObjectId, ref: 'Repository' },
  scan: { type: Schema.Types.ObjectId, ref: 'ScanResult' },
  action: { type: String, required: true },
  metadata: Schema.Types.Mixed
}, baseOptions);

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  message: String,
  read: { type: Boolean, default: false },
  type: { type: String, enum: ['info', 'warning', 'success'], default: 'info' }
}, baseOptions);

export const User = mongoose.model('User', userSchema);
export const Repository = mongoose.model('Repository', repositorySchema);
export const SecurityFinding = mongoose.model('SecurityFinding', findingSchema);
export const ScanResult = mongoose.model('ScanResult', scanSchema);
export const DependencyReport = mongoose.model('DependencyReport', dependencySchema);
export const ScanHistory = mongoose.model('ScanHistory', historySchema);
export const Notification = mongoose.model('Notification', notificationSchema);
