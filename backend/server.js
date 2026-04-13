import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fabricRoutes from './routes/fabricRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    ok: true,
    message: 'Fabric Banking API is running',
    docs: {
      health: '/api/health',
      customers: '/api/customers',
      transactions: '/api/transactions'
    }
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    message: 'Backend is running',
    mockMode: process.env.MOCK_MODE !== 'false'
  });
});

app.use('/api', fabricRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ ok: false, error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
