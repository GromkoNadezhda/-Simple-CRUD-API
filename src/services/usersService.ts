import http from 'http';
import { User } from '../models/user';
import dotenv from 'dotenv';

dotenv.config();
const DATA_PORT = Number(process.env.DATA_SERVER_PORT) || 5000;
const HOST = '127.0.0.1';

function request(options: http.RequestOptions, body?: any): Promise<{ status: number; data: any | null }> {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let raw = '';
            res.on('data', (chunk) => (raw += chunk));
            res.on('end', () => {
                const parsed = raw ? JSON.parse(raw) : null;
                resolve({ status: res.statusCode || 0, data: parsed });
            });
        });
        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

export const usersService = {
    async getAll(): Promise<User[]> {
        const { data } = await request({ hostname: HOST, port: DATA_PORT, path: '/internal/users', method: 'GET', headers: { 'Content-Type': 'application/json' } });
        return data || [];
    },

    async getById(id: string): Promise<User | undefined> {
        const { status, data } = await request({ hostname: HOST, port: DATA_PORT, path: `/internal/users/${id}`, method: 'GET', headers: { 'Content-Type': 'application/json' } });
        if (status === 200) return data;
        return undefined;
    },

    async create(user: Omit<User, 'id'>): Promise<User> {
        const { data } = await request({ hostname: HOST, port: DATA_PORT, path: '/internal/users', method: 'POST', headers: { 'Content-Type': 'application/json' } }, user);
        return data;
    },

    async update(id: string, dataBody: Partial<User>): Promise<User | undefined> {
        const { status, data } = await request({ hostname: HOST, port: DATA_PORT, path: `/internal/users/${id}`, method: 'PUT', headers: { 'Content-Type': 'application/json' } }, dataBody);
        if (status === 200) return data;
        return undefined;
    },

    async delete(id: string): Promise<boolean> {
        const { status } = await request({ hostname: HOST, port: DATA_PORT, path: `/internal/users/${id}`, method: 'DELETE', headers: { 'Content-Type': 'application/json' } });
        return status === 204;
    }
};
