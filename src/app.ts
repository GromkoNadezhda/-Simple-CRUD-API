import http from 'http';
import { handleUsers } from './controllers/usersController';

export const app = http.createServer((req, res) => {
    if (req.url?.startsWith('/api/users')) {
        return handleUsers(req, res);
    }

    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: 'Route not found' }));
});
