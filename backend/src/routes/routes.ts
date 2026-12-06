import { Router } from 'express';
import { register, login, getCurrentUser } from '../controllers/auth.controller.js';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../controllers/category.controller.js';
import {
  addOrderImage,
  createOrder,
  deleteOrder,
  deleteOrderImage,
  getOrderById,
  getOrders,
} from '../controllers/order.controller.js';
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from '../controllers/product.controller.js';
import {
  createTransaction,
  getTransactions,
  updateTransactionStatus,
} from '../controllers/transaction.controller.js';
import { getUserById } from '../controllers/user.controller.js';
import { requireAdmin } from '../middlewares/admin.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validateLogin, validateRegister } from '../middlewares/auth.validation.js';
import {
  validateCategory,
  validateCategoryUpdate,
  validateOrder,
  validateOrderImage,
  validateProduct,
  validateProductUpdate,
  validateTransaction,
  validateTransactionUpdate,
} from '../middlewares/commerce.validation.js';
import { validateIdParam } from '../middlewares/library.validation.js';
import {
  parseFormDataFields,
  uploadProductImage,
} from '../middlewares/upload.middleware.js';

const router = Router();

router.post('/auth/register', validateRegister, register);
router.post('/auth/login', validateLogin, login);
router.get('/auth/me', authenticate, getCurrentUser);

router.get('/categories', getCategories);
router.post(
  '/categories',
  authenticate,
  requireAdmin,
  parseFormDataFields,
  validateCategory,
  createCategory
);
router.put(
  '/categories/:id',
  authenticate,
  requireAdmin,
  validateIdParam,
  parseFormDataFields,
  validateCategoryUpdate,
  updateCategory
);
router.delete('/categories/:id', authenticate, requireAdmin, validateIdParam, deleteCategory);

router.get('/products', getProducts);
router.get('/products/:id', validateIdParam, getProductById);
router.post(
  '/products',
  authenticate,
  requireAdmin,
  uploadProductImage,
  validateProduct,
  createProduct
);
router.put(
  '/products/:id',
  authenticate,
  requireAdmin,
  validateIdParam,
  uploadProductImage,
  validateProductUpdate,
  updateProduct
);
router.delete('/products/:id', authenticate, requireAdmin, validateIdParam, deleteProduct);

router.get('/orders', authenticate, getOrders);
router.post('/orders', authenticate, validateOrder, createOrder);
router.get('/orders/:id', authenticate, validateIdParam, getOrderById);
router.delete('/orders/:id', authenticate, requireAdmin, validateIdParam, deleteOrder);
router.post(
  '/orders/:id/images',
  authenticate,
  validateIdParam,
  validateOrderImage,
  addOrderImage
);
router.delete(
  '/order-images/:id',
  authenticate,
  validateIdParam,
  deleteOrderImage
);

router.get('/transactions', authenticate, requireAdmin, getTransactions);
router.post(
  '/orders/:id/transactions',
  authenticate,
  validateIdParam,
  validateTransaction,
  createTransaction
);
router.patch(
  '/transactions/:id',
  authenticate,
  requireAdmin,
  validateIdParam,
  validateTransactionUpdate,
  updateTransactionStatus
);

router.get('/users/:id', authenticate, requireAdmin, validateIdParam, getUserById);

export default router;
