const request = require('supertest');
const app = require('../app');
const { Category, Product, sequelize } = require('../models');

describe('Categories API', () => {
  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  it('POST /api/categories создаёт категорию и возвращает 201 с data', async () => {
    const res = await request(app).post('/api/categories').send({
      name: 'Electronics',
      slug: 'electronics'
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data).toHaveProperty('slug', 'electronics');
  });

  it('POST /api/categories возвращает 409 при дубликате slug с другим именем', async () => {
    await Category.create({ name: 'First', slug: 'same-slug' });
    const res = await request(app).post('/api/categories').send({
      name: 'Second',
      slug: 'same-slug'
    });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('DELETE /api/categories/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).delete('/api/categories/99999');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('DELETE /api/categories/:id возвращает 409, если в категории есть товары (RESTRICT)', async () => {
    const category = await Category.create({ name: 'With Products', slug: 'with-products' });
    await Product.create({ name: 'Item', sku: 'SKU1', price: 10, stock: 5, categoryId: category.id });
    
    const res = await request(app).delete(`/api/categories/${category.id}`);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/product/i);
    
    const dbCategory = await Category.findByPk(category.id);
    expect(dbCategory).not.toBeNull();
  });
});
