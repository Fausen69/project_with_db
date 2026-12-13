const request = require('supertest');
const app = require('../app');
const { Category, Product, sequelize } = require('../models');

describe('Products API', () => {
  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  it('GET /api/products?active=false возвращает только неактивные товары', async () => {
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    await Product.create({ name: 'Active', sku: 'SKU1', price: 10, stock: 5, active: true, categoryId: category.id });
    await Product.create({ name: 'Inactive', sku: 'SKU2', price: 20, stock: 5, active: false, categoryId: category.id });

    const res = await request(app).get('/api/products?active=false');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].name).toBe('Inactive');
  });

  it('GET /api/products?category=slug возвращает только товары указанной категории', async () => {
    const cat1 = await Category.create({ name: 'Cat1', slug: 'cat1' });
    const cat2 = await Category.create({ name: 'Cat2', slug: 'cat2' });
    await Product.create({ name: 'P1', sku: 'SKU1', price: 10, stock: 5, active: true, categoryId: cat1.id });
    await Product.create({ name: 'P2', sku: 'SKU2', price: 20, stock: 5, active: true, categoryId: cat1.id });
    await Product.create({ name: 'P3', sku: 'SKU3', price: 30, stock: 5, active: true, categoryId: cat2.id });

    const res = await request(app).get('/api/products?category=cat1');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.data[0].category).toBeDefined();
    expect(res.body.data[0].category.slug).toBe('cat1');
  });

  it('GET /api/products/:id возвращает товар с вложенной категорией', async () => {
    const category = await Category.create({ name: 'MyCat', slug: 'mycat' });
    const product = await Product.create({ name: 'MyProd', sku: 'SKU1', price: 10, stock: 5, active: true, categoryId: category.id });

    const res = await request(app).get(`/api/products/${product.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.category.name).toBe('MyCat');
  });

  it('GET /api/products/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).get('/api/products/99999');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/products возвращает 409 при дубликате SKU', async () => {
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    await Product.create({ name: 'First', sku: 'UNIQUE-SKU', price: 10, stock: 5, categoryId: category.id });
    
    const res = await request(app).post('/api/products').send({
      name: 'Second',
      sku: 'UNIQUE-SKU',
      price: 20,
      stock: 5,
      categoryId: category.id
    });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });
});
