
import http from 'k6/http';
import { check } from 'k6';

export const options = {
    stages: [
        { duration: '15s', target: 50 },
        { duration: '20s', target: 100 },
        { duration: '20s', target: 150 },
        { duration: '30s', target: 200 },
        { duration: '10s', target: 0 },
    ],

    summaryTrendStats: [
        'avg',
        'min',
        'med',
        'max',
        'p(90)',
        'p(95)',
    ],
};

export default function () {

    const url = __ENV.TARGET_URL;

    const response = http.get(url, {
        redirects: 0,
    });

    check(response, {
        'redirect successful': (r) =>
            [301, 302, 307, 308].includes(r.status),
    });
}
