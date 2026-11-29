import bcrypt from 'bcryptjs';
import { getDb } from '../db/connect.js';

const ROLES = ['admin', 'user'];

const getUsersCollection = () => {
  return getDb().collection('users');
};

const getRolesCollection = () => {
  return getDb().collection('roles');
};

const toPublicUser = (user) => {
  if (!user) return null;
  return {
    id: String(user._id),
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    role: user.role
  };
};

const findUserByUsername = async (username) => {
  return getUsersCollection().findOne({ username });
};

const findUserByEmail = async (email) => {
  return getUsersCollection().findOne({ email });
};

const createUser = async ({ displayName, username, email, password, role = 'user' }) => {
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await getUsersCollection().insertOne({
    displayName, username, email, passwordHash, role, createdAt: new Date()
  });
  return { id: String(result.insertedId), displayName, username, email, role };
};

const verifyPassword = async (user, password) => {
  return bcrypt.compare(password, user.passwordHash);
};

// ===== W05: Pagination + Search - START =====

const parsePagination = (query) => {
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
};

const buildUserFilter = (query) => {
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
};

const getUsersPaginated = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = buildUserFilter(query);
  const collection = getUsersCollection();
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
};

// ===== W05: Pagination + Search - END =====

export { ROLES, createUser, findUserByEmail, findUserByUsername, getRolesCollection, getUsersCollection, toPublicUser, verifyPassword, getUsersPaginated, parsePagination, buildUserFilter };