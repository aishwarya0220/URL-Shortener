// index.ts
import 'dotenv/config'; // must load first so src/app.ts can read CLIENT_URL
import app from './src/app'
import { connectRedis, testRedisPing } from './server/utils/redis'

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

connectRedis()
    .then(async () => {
        console.log('Redis connected successfully');

        await testRedisPing();
    })
    .catch((err) => {
        console.log('Redis unavailable, continuing without cache:', err);
    });