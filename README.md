# URL Shortener with Redis Caching

A URL shortening service with a React frontend, an Express + TypeScript API, PostgreSQL for storage and a Redis cache-aside layer for fast redirects.

**Stack:** React · TypeScript · Node.js · Express · PostgreSQL · Redis · Docker

**Live demo:**: https://url-shortener-kappa-dusky.vercel.app/ 

## Performance: Redis cache vs no cache

Load-tested the redirect endpoint with and without the Redis cache:

| Metric | Without Redis | With Redis | Change |
| --- | --- | --- | --- |
| Throughput | about 157 req/s | about 310 req/s | **+97.7%** |
| Average latency | baseline | lower | **-49.7%** |
| p95 latency | baseline | lower | **-56.6%** |

- Without cache hit:

k6 run  -e TARGET_URL=https://url-shortener-kekb.onrender.com/retrieve/XuksVJ9E load-tests/redirect-test.jsner> 

         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 


     execution: local
        script: load-tests/redirect-test.js
        output: -

     scenarios: (100.00%) 1 scenario, 200 max VUs, 2m5s max duration (incl. graceful stop):
              * default: Up to 200 looping VUs for 1m35s over 5 stages (gracefulRampDown: 30s, gracefulStop: 30s)


  █ TOTAL RESULTS 

    checks_total.......: 14890   156.665123/s
    checks_succeeded...: 100.00% 14890 out of 14890
    checks_failed......: 0.00%   0 out of 14890

    ✓ redirect successful

    HTTP
    http_req_duration..............: avg=716.67ms min=70.86ms med=706.89ms max=1.99s p(90)=1.2s p(95)=1.4s
      { expected_response:true }...: avg=716.67ms min=70.86ms med=706.89ms max=1.99s p(90)=1.2s p(95)=1.4s
    http_req_failed................: 0.00%  0 out of 14890
    http_reqs......................: 14890  156.665123/s

    EXECUTION
    iteration_duration.............: avg=717.22ms min=70.86ms med=707.03ms max=1.99s p(90)=1.2s p(95)=1.4s
    iterations.....................: 14890  156.665123/s
    vus............................: 2      min=2          max=199
    vus_max........................: 200    min=200        max=200

    NETWORK
    data_received..................: 3.9 MB 41 kB/s
    data_sent......................: 895 kB 9.4 kB/s


running (1m35.0s), 000/200 VUs, 14890 complete and 0 interrupted iterations
default ✓ [======================================] 000/200 VUs  1m35s

- With cache hits:

k6 run  -e TARGET_URL=https://url-shortener-kekb.onrender.com/retrieve/XuksVJ9E load-tests/redirect-test.jsner> 

         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 


     execution: local
        script: load-tests/redirect-test.js
        output: -

     scenarios: (100.00%) 1 scenario, 200 max VUs, 2m5s max duration (incl. graceful stop):
              * default: Up to 200 looping VUs for 1m35s over 5 stages (gracefulRampDown: 30s, gracefulStop: 30s)


  █ TOTAL RESULTS 

    checks_total.......: 29449   309.830419/s
    checks_succeeded...: 100.00% 29449 out of 29449
    checks_failed......: 0.00%   0 out of 29449

    ✓ redirect successful

    HTTP
    http_req_duration..............: avg=360.59ms min=67.43ms med=386.27ms max=1.52s p(90)=596.57ms p(95)=607.7ms 
      { expected_response:true }...: avg=360.59ms min=67.43ms med=386.27ms max=1.52s p(90)=596.57ms p(95)=607.7ms 
    http_req_failed................: 0.00%  0 out of 29449
    http_reqs......................: 29449  309.830419/s

    EXECUTION
    iteration_duration.............: avg=360.89ms min=67.43ms med=386.31ms max=1.52s p(90)=596.61ms p(95)=607.86ms
    iterations.....................: 29449  309.830419/s
    vus............................: 1      min=1          max=199
    vus_max........................: 200    min=200        max=200

    NETWORK
    data_received..................: 6.7 MB 70 kB/s
    data_sent......................: 1.4 MB 15 kB/s


running (1m35.0s), 000/200 VUs, 29449 complete and 0 interrupted iterations

## Features

- Shorten any http(s) URL and get a short link with a copy button
- Redirects with HTTP 302, served from Redis when cached and from PostgreSQL otherwise
- Input validation on both client and server: empty input, invalid URL and failed request each show a clear message
- Rejects non-http schemes such as `javascript:` so the redirect endpoint cannot be abused
- Tests with Jest and Supertest, and a GitHub Actions CI pipeline running on Node 20 and 22

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL (Prisma Next ORM) |
| Cache | Redis (Upstash in production) |
| Tooling | Docker Compose, Jest, Supertest, GitHub Actions |
| Hosting | Vercel (frontend), Render (API), Neon or Render (PostgreSQL), Upstash (Redis) |

## How it works

```
POST /post { longUrl }          GET /retrieve/:code
        │                               │
   validate URL                   Redis lookup ──hit──► 302 redirect
        │                               │ miss
 generate short code              PostgreSQL lookup
        │                               │
 save to PostgreSQL              store in Redis (TTL 1h)
        │                               │
 cache in Redis                   302 redirect
        │
 201 { shortCode }
```

## Design decisions

- **Cache-aside with a 1-hour TTL:** reads check Redis first and fall back to PostgreSQL. Redis is only a cache, so if it is down the app keeps working.
- **Fail fast when Redis is unreachable:** the Redis client has its offline queue disabled, so requests fall back to the database immediately instead of waiting.
- **Cryptographically secure short codes:** 8-character Base62 codes from `crypto.randomBytes`, discarding bytes that would cause modulo bias. Codes are not predictable from a sequential ID, and creating one needs no extra database round trip.
- **Server-side validation as the source of truth:** the client check is only for fast feedback.

## API

| Method | Route | Description |
| --- | --- | --- |
| POST | `/post` | Body `{ "longUrl": "https://..." }`, returns `201 { "shortCode": "..." }` or `400 { "error": "..." }` |
| GET | `/retrieve/:code` | Redirects (302) to the original URL, or 404 |
| GET | `/health` | Health check |

## Run locally

```bash
docker compose up -d          # PostgreSQL + Redis

cd Backend
cp .env.example .env          # DATABASE_URL="postgresql://postgres:postgres@localhost:5432/url_shortener"
npm install
npm run migrate               # create tables
npm run dev                   # http://localhost:3000

cd ../Frontend/react-ts
npm install
npm run dev                   # http://localhost:5173
```

Run the tests with `npm test` inside `Backend`.

## Deployment

| Variable | Where | Value |
| --- | --- | --- |
| `DATABASE_URL` | Render | PostgreSQL connection string |
| `REDIS_URL` | Render | Upstash `rediss://...` URL |
| `CLIENT_URL` | Render | Your Vercel URL (CORS) |
| `VITE_API_URL` | Vercel | Your Render URL |

Render settings: root directory `Backend`, build `npm install --include=dev`, start `npm run migrate && npm start`, health check `/health`. Vercel root directory: `Frontend/react-ts`.

## What I would improve next

- Rate limiting on link creation
- Custom aliases, link expiry and click analytics
- Retry on the rare short-code collision
