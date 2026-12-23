// Vercel serverless entry point. Every request is rewritten here (see vercel.json)
// and handled by the same Express app used locally.
import 'dotenv/config';
import app from '../src/app.js';

export default app;
