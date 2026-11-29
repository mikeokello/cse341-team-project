import railTripsRouter from './trips.js';
import { trainsApi, trainsPage } from './trains.js';
import { Router } from 'express';
import { homePage, aboutPage, testErrorPage } from './index.js';
import authRouter from './auth.js';
import { getUsersPaginated } from './users.js';

const router = Router();

// Home page
router.get('/', homePage);

// About page
router.get('/about', aboutPage);

// Trains page
router.get('/trains', trainsPage);

// Trains API
router.get('/api/trains', trainsApi);

// W05 PR1 + PR2: User Admin API - paginated, searchable, filterable
// Example: /api/users?page=1&limit=10&search=mike&role=user
router.get('/api/users', async (req, res) => {
  try {
    const result = await getUsersPaginated(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message });
  }
});

// W05: User Admin EJS page
router.get('/users', (req, res) => {
  res.render('users', { title: 'User Admin' });
});

// Auth pages - login, register, logout, admin
router.use('/', authRouter);

// Rail trips
router.use('/trips', railTripsRouter);

// Test 500 error page
router.get('/500', testErrorPage);

export default router;