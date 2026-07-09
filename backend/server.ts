import 'dotenv/config';
import cors from 'cors';
import { pool } from './db';
import express from 'express';
import { redis } from './redis';

const app = express();
app.use(cors());
app.use(express.json());

function requireApiKey(req: express.Request, res: express.Response, next:
express.NextFunction) {
    const key = req.header('x-api-key');
    if (key !== process.env.API_KEY) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
}

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.post('/payments', requireApiKey, async (req, res) => {
    const body = req.body as Payment;

    // Same validation as before — never trust input
    if (typeof body.pumpId !== 'string' || typeof body.amount !== 'number') {
        return res.status(400).json({ error: 'pumpId (string) and amount (number) are required'
        });
    }
    if (body.amount <= 0) {
        return res.status(400).json({ error: 'amount must be positive' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO payments (pump_id, amount) VALUES ($1, $2) RETURNING *',
                                        [body.pumpId, body.amount]
        );

        const savedPayment = result.rows[0];
        res.status(201).json(savedPayment);
    } catch (err) {
        console.error('DB insert failed:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/telemetry', requireApiKey, async (req, res) => {
    const { pumpId, flow, level } = req.body;

    if (typeof pumpId !== 'string') {
        return res.status(400).json({ error: 'pumpId (string) is required' });
    }

    const key = `pump:${pumpId}`;
    await redis.hSet(key, {
        flow: String(flow),
                     level: String(level),
                     updatedAt: new Date().toISOString(),
    });
    await redis.expire(key, 30);   // reading is stale after 30s

    res.status(201).json({ pumpId, flow, level });
});

// The dashboard asks for a pump's current pulse
app.get('/telemetry/:pumpId', async (req, res) => {
    const key = `pump:${req.params.pumpId}`;
    const data = await redis.hGetAll(key);

    if (Object.keys(data).length === 0) {
        return res.status(404).json({ error: 'No recent telemetry for this pump' });
    }

    res.json({ pumpId: req.params.pumpId, ...data });
});

app.listen(3000, () => {
    console.log('FuelGuard listening on port 3000');
});
