import { createClient } from "redis";

import 'dotenv/config'

// Local: redis://localhost:6379. Upstash: rediss://... (the double "s" turns on TLS automatically)
// disableOfflineQueue: fail fast when Redis is unreachable instead of making requests wait
const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    disableOfflineQueue: true
})

redisClient.on('error', (err) => console.error('Redis client error:', err))

export const connectRedis = async () => {
    if(!redisClient.isOpen){
        await redisClient.connect()
        console.log('Connected to redis')
    }
}

export const testRedisPing = async () => {
    const start = performance.now();

    await redisClient.ping();

    console.log(
        'Redis PING:',
        (performance.now() - start).toFixed(2),
        'ms'
    );
};

export const getCachedUrl = async (code: string): Promise<string | null> => {
    try{
        return await redisClient.get(code)
    } catch(err){
        console.log('Redis GET Error:', err)
        return null
    }
}

export const setCachedUrl = async (code: string, longUrl: string): Promise<void> => {
    try{
        await redisClient.setEx(code, 3600, longUrl)
    }catch(err){
        console.log('Redis SETEx Error:', err)
    }
}

export default redisClient