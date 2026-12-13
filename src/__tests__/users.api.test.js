const request = require('supertest');
const app = require('../app');
const { User, Order, OrderItem, Category, Product, sequelize } = require('../models');

describe('Users API', () => {
  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  it('POST /api/users по умолчанию присваивает роль customer', async () => {
    const res = await request(app).post('/api/users').send({
      name: 'Test User',
      email: 'test@example.com'
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe('customer');
  });

  it('POST /api/users сохраняет явно заданную роль admin', async () => {
    const res = await request(app).post('/api/users').send({
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin'
    });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('admin');
  });

  it('GET /api/users/:id возвращает пользователя с вложенными заказами и позициями', async () => {
    const user = await User.create({ name: 'John', email: 'john@example.com' });
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const product = await Product.create({ name: 'Prod', sku: 'P1', price: 50, stock: 10, categoryId: category.id });
    const order = await Order.create({ userId: user.id, totalAmount: 100 });
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 2, unitPrice: 50 });

    const res = await request(app).get(`/api/users/${user.id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.orders).toBeDefined();
    expect(res.body.data.orders[0].items).toBeDefined();
    expect(res.body.data.orders[0].items.length).toBe(1);
  });

  it('GET /api/users/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).get('/api/users/99999');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('DELETE /api/users/:id возвращает 204 и реально удаляет запись', async () => {
    const user = await User.create({ name: 'ToDelete', email: 'delete@example.com' });
    const res = await request(app).delete(`/api/users/${user.id}`);
    expect(res.status).toBe(204);
    const found = await User.findByPk(user.id);
    expect(found).toBeNull();
  });
});
