import { Router } from 'express';
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller.js';
import {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
} from '../controllers/post.controller.js';
import { validateCategory } from '../middlewares/Err_Vll.js';
import { validatePost } from '../middlewares/Err_Vll.js';

const router = Router();


// Category routes :P
router.get('/categories', getAllCategories);
router.get('/categories/:id', getCategoryById);
router.post('/categories', validateCategory, createCategory);
router.put('/categories/:id', validateCategory, updateCategory);
router.delete('/categories/:id', deleteCategory);
// Post routes :3
router.get('/posts', getAllPosts);
router.get('/posts/:id', getPostById);
router.post('/posts', validatePost, createPost);
router.put('/posts/:id', updatePost);
router.delete('/posts/:id', deletePost);

export default router;
