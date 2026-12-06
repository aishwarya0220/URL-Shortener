
import express from 'express';
import { performance } from 'node:perf_hooks';
import redisClient from '@utils/redis';
import { db } from '@prisma/db';

const router = express.Router();

router.get('/benchmark', async (req, res) => {
    const results = [];

    // Test Redis
    for (let i = 0; i < 20; i++) {
        const start = performance.now();

        await redisClient.ping();

        results.push({
            operation: 'redis_ping',
            duration: performance.now() - start
        });
    }

    const redisTimes = results.map(r => r.duration);

    // Test Postgres
    const dbTimes = [];

    for (let i = 0; i < 20; i++) {
        const start = performance.now();

        await db.orm.public.Link
            .where({ shortCode: 'zCyfd0Yd' })
            .first();

        dbTimes.push(performance.now() - start);
    }

    const average = (values: number[]) =>
        values.reduce((a, b) => a + b, 0) / values.length;

    res.json({
        redis: {
            averageMs: average(redisTimes),
            minMs: Math.min(...redisTimes),
            maxMs: Math.max(...redisTimes)
        },
        postgres: {
            averageMs: average(dbTimes),
            minMs: Math.min(...dbTimes),
            maxMs: Math.max(...dbTimes)
        }
    });
});

export default router;
