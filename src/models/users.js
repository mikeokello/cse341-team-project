import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/connect.js';

function getCollection() {
    return getDb().collection('users');
}

export function toPublicUser(user) {
    if (!user) return null;
    const { passwordHash, password, _id, ...rest } = user;
    return { id: String(_id), ...rest };
}

export async function verifyPassword(plainPassword, passwordHash) {
    if (!plainPassword || !passwordHash) return false;
    return await bcrypt.compare(plainPassword, passwordHash);
}

export async function hashPassword(plainPassword) {
    return await bcrypt.hash(plainPassword, 10);
}

export async function findUserByUsername(username) {
    if (!username) return null;
    return await getCollection().findOne({ username: username.toLowerCase().trim() });
}

export async function findUserByEmail(email) {
    if (!email) return null;
    return await getCollection().findOne({ email: email.toLowerCase().trim() });
}

export async function findUserById(id) {
    if (!ObjectId.isValid(id)) return null;
    return await getCollection().findOne({ _id: new ObjectId(id) });
}

export async function createUser(userData) {
    const passwordHash = await hashPassword(userData.password);
    const newUser = {
        displayName: userData.displayName,
        username: userData.username.toLowerCase().trim(),
        email: userData.email.toLowerCase().trim(),
        passwordHash: passwordHash,
        role: userData.role || 'user',
        createdAt: new Date(),
        updatedAt: new Date()
    };
    const result = await getCollection().insertOne(newUser);
    return { ...newUser, _id: result.insertedId, id: String(result.insertedId) };
}

export async function getAllUsers() {
    return await getCollection().find({}).sort({ createdAt: -1 }).toArray();
}

// ===== W05: Pagination + Search - START =====

export function parsePagination(query) {
    const page = query.page ? Number(query.page) : 1;
    const limit = query.limit ? Number(query.limit) : 10;
    if (!Number.isInteger(page) || page < 1) {
        const error = new Error('page must be a positive integer');
        error.status = 400;
        throw error;
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        const error = new Error('limit must be between 1 and 50');
        error.status = 400;
        throw error;
    }
    return { page, limit, skip: (page - 1) * limit };
}

export function buildUserFilter(query) {
    const filter = {};
    if (query.search && query.search.trim() !== '') {
        const search = query.search.trim();
        if (search.length > 100) {
            const error = new Error('search must be 100 characters or less');
            error.status = 400;
            throw error;
        }
        const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [
            { displayName: { $regex: safeSearch, $options: 'i' } },
            { username: { $regex: safeSearch, $options: 'i' } },
            { email: { $regex: safeSearch, $options: 'i' } }
        ];
    }
    if (query.role && query.role.trim() !== '') {
        const role = query.role.trim().toLowerCase();
        if (role !== 'admin' && role !== 'user') {
            const error = new Error('role must be admin or user');
            error.status = 400;
            throw error;
        }
        filter.role = role;
    }
    return filter;
}

export async function getUsersPaginated(query) {
    const { page, limit, skip } = parsePagination(query);
    const filter = buildUserFilter(query);
    const collection = getCollection();
    const total = await collection.countDocuments(filter);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const users = await collection
        .find(filter)
        .sort({ username: 1 })
        .skip(skip)
        .limit(limit)
        .toArray();
    return {
        data: users.map(toPublicUser),
        pagination: { total, page, limit, totalPages },
        filters: {
            search: query.search ? query.search.trim() : '',
            role: query.role ? query.role.trim().toLowerCase() : ''
        }
    };
}

// ===== W05: Pagination + Search - END =====