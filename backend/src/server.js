import mongoose from 'mongoose';
import { createApp } from './app.js';

const port = process.env.PORT || 4000;

async function start() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codeguardian');
  createApp().listen(port, () => console.log(`CodeGuardian API listening on port ${port}`));
}

start().catch(error => {
  console.error('Failed to start CodeGuardian API', error);
  process.exit(1);
});
