import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import aiRoutes from './routes/ai.js';
import authRoutes from './routes/auth.js';
import billingRoutes from './routes/billing.js';
import projectRoutes from './routes/projects.js';
import studioRoutes from './routes/studio.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    name: 'Alloy Cloud Gateway',
    engine: 'Synapse 9-Provider Router',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/studio', studioRoutes);
app.use('/api/ai', aiRoutes);

const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[Alloy Cloud Gateway] http://localhost:${PORT} adresinde hazır (9 AI Sağlayıcı + Billing).`);
});
