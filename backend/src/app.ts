import express from 'express';
import cors from 'cors';
import libraryRoutes from './routes/routes.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'DioScale API aktif',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      categories: '/api/categories',
      products: '/api/products',
      orders: '/api/orders',
      transactions: '/api/transactions',
    },
  });
});

app.use('/api', libraryRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
