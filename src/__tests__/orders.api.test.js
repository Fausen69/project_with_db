const request = require('supertest');
const app = require('../app');
const { User, Category, Product, Order, OrderItem, sequelize } = require('../models');

describe('Orders API', () => {
  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  it('POST /api/orders создаёт заказ, уменьшает stock и считает totalAmount', async () => {
    const user = await User.create({ name: 'John', email: 'john@example.com' });
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const product = await Product.create({ name: 'Prod', sku: 'SKU1', price: 10.50, stock: 10, categoryId: category.id });

    const res = await request(app).post('/api/orders').send({
      userId: user.id,
      items: [{ productId: product.id, quantity: 3 }]
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('pending');
    expect(Number(res.body.data.totalAmount)).toBe(31.50);
    expect(res.body.data.items.length).toBe(1);
    
    const updatedProduct = await Product.findByPk(product.id);
    expect(updatedProduct.stock).toBe(7);
  });

  it('POST /api/orders с несуществующим userId возвращает 400 и не создаёт заказ', async () => {
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const product = await Product.create({ name: 'Prod', sku: 'SKU1', price: 10, stock: 10, categoryId: category.id });

    const res = await request(app).post('/api/orders').send({
      userId: 99999,
      items: [{ productId: product.id, quantity: 1 }]
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });

  it('POST /api/orders с несуществующим productId возвращает 400', async () => {
    const user = await User.create({ name: 'John', email: 'john@example.com' });
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const validProduct = await Product.create({ name: 'Valid', sku: 'SKU1', price: 10, stock: 10, categoryId: category.id });

    const res = await request(app).post('/api/orders').send({
      userId: user.id,
      items: [
        { productId: validProduct.id, quantity: 1 },
        { productId: 99999, quantity: 1 }
      ]
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
    
    const checkedProduct = await Product.findByPk(validProduct.id);
    expect(checkedProduct.stock).toBe(10);
  });

  it('GET /api/orders/:id возвращает заказ с пользователем, позициями и товарами', async () => {
    const user = await User.create({ name: 'John', email: 'john@test.com' });
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const product = await Product.create({ name: 'Prod', sku: 'TEST-SKU', price: 10, stock: 10, categoryId: category.id });
    const order = await Order.create({ userId: user.id, totalAmount: 10 });
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 1, unitPrice: 10 });

    const res = await request(app).get(`/api/orders/${order.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('john@test.com');
    expect(res.body.data.items[0].product.sku).toBe('TEST-SKU');
    expect(res.body.data.items[0].product.name).toBe('Prod');
  });

  it('DELETE /api/orders/:id возвращает 204 и каскадно удаляет позиции', async () => {
    const user = await User.create({ name: 'John', email: 'john@test.com' });
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const product = await Product.create({ name: 'Prod', sku: 'SKU1', price: 10, stock: 10, categoryId: category.id });
    const order = await Order.create({ userId: user.id, totalAmount: 10 });
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 1, unitPrice: 10 });

    const res = await request(app).delete(`/api/orders/${order.id}`);
    expect(res.status).toBe(204);
    
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
    expect(await Product.count()).toBe(1);
  });

  it('POST /api/orders без userId возвращает 400', async () => {
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const product = await Product.create({ name: 'Prod', sku: 'SKU1', price: 10, stock: 10, categoryId: category.id });

    const res = await request(app).post('/api/orders').send({
      items: [{ productId: product.id, quantity: 1 }]
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/orders не изменяет stock, если заказ не создан из-за ошибки', async () => {
    const user = await User.create({ name: 'John', email: 'john@example.com' });
    const category = await Category.create({ name: 'Cat', slug: 'cat' });
    const product = await Product.create({ name: 'Prod', sku: 'SKU1', price: 10, stock: 5, categoryId: category.id });

    const res = await request(app).post('/api/orders').send({
      userId: user.id,
      items: [{ productId: product.id, quantity: 10 }]
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Order.count()).toBe(0);
    
    const checkedProduct = await Product.findByPk(product.id);
    expect(checkedProduct.stock).toBe(5);
  });
});
