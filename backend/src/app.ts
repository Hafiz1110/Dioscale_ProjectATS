import express from 'express';
import cors from 'cors';
import categoryRoutes from './routes/routes.js';



const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'REST API Blog App SMK Taruna Bhakti aktif',
    version: '1.0.0',
    endpoints: {
      categories: '/api/categories',
      posts: '/api/posts',
    },
  });
});

app.use('/api', categoryRoutes);


export default app;
