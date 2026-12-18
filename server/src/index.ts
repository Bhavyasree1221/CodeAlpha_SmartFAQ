import dotenv from 'dotenv';
import { createApiApp } from './app.ts';

dotenv.config();

const PORT = Number(process.env.BACKEND_PORT || 5000);
const { app } = createApiApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SmartFAQ standalone API server listening on http://localhost:${PORT}`);
});
