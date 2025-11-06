import { validate as uuidValidate } from 'uuid';
import { User } from '../models/user';

export function isValidUUID(id: string): boolean {
    return uuidValidate(id);
}

export function isValidUserBody(body: any): body is Omit<User, 'id'> {
    if (!body) return false;
    const { username, age, hobbies } = body;
    return (
        typeof username === 'string' &&
        typeof age === 'number' &&
        Array.isArray(hobbies) &&
        hobbies.every((h) => typeof h === 'string')
    );
}
