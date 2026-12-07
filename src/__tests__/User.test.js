const { User, Category, Product, Order, OrderItem } = require('../models');
const { ValidationError, UniqueConstraintError } = require('sequelize');

describe('User Model', () => {
  test('1. создаёт пользователя с валидными данными, роль по умолчанию customer', async () => {
    const user = await User.create({ name: 'Test User', email: 'test1@example.com' });
    expect(user.id).toBeDefined();
    expect(user.role).toBe('customer');
  });

  test('2. отклоняет создание пользователя с невалидным email', async () => {
    await expect(User.create({ name: 'Test User', email: 'invalid-email' })).rejects.toThrow(ValidationError);
  });

  test('3. отклоняет создание пользователя с дублирующимся email', async () => {
    await User.create({ name: 'User 1', email: 'unique1@example.com' });
    await expect(User.create({ name: 'User 2', email: 'unique1@example.com' })).rejects.toThrow(UniqueConstraintError);
  });

  test('11. удаление пользователя каскадно удаляет его заказы', async () => {
    const user = await User.create({ name: 'Cascade User', email: 'cascade1@example.com' });
    await Order.create({ userId: user.id, totalAmount: 100 });
    await Order.create({ userId: user.id, totalAmount: 200 });
    await user.destroy();
    expect(await Order.count({ where: { userId: user.id } })).toBe(0);
  });

  test('12. удаление пользователя каскадно удаляет заказы и их позиции', async () => {
    const user = await User.create({ name: 'Cascade User 2', email: 'cascade2@example.com' });
    const order = await Order.create({ userId: user.id, totalAmount: 100 });
    const category = await Category.create({ name: 'Misc', slug: 'misc-u12' });
    const product = await Product.create({ name: 'Item', sku: 'item-u12', price: 50, stock: 10, categoryId: category.id });
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 2, unitPrice: 50 });
    
    await user.destroy();
    expect(await Order.count({ where: { userId: user.id } })).toBe(0);
    expect(await OrderItem.count({ where: { orderId: order.id } })).toBe(0);
  });

  test('14. удаление пользователя не затрагивает товары и категории', async () => {
    const category = await Category.create({ name: 'Safe Category', slug: 'safe-cat-u14' });
    await Product.create({ name: 'Safe Product', sku: 'safe-prod-u14', price: 10, stock: 5, categoryId: category.id });
    const user = await User.create({ name: 'Safe User', email: 'safe-u14@example.com' });
    
    const initProd = await Product.count();
    const initCat = await Category.count();
    await user.destroy();
    
    expect(await Product.count()).toBe(initProd);
    expect(await Category.count()).toBe(initCat);
  });

  test('22. User.findByPk с include orders и вложенным items возвращает все заказы', async () => {
    const user = await User.create({ name: 'Nested User', email: 'nested-u22@example.com' });
    const order = await Order.create({ userId: user.id, totalAmount: 200 });
    const category = await Category.create({ name: 'Nested Cat', slug: 'nested-cat-u22' });
    const product = await Product.create({ name: 'Nested Prod', sku: 'nested-prod-u22', price: 200, stock: 5, categoryId: category.id });
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 1, unitPrice: 200 });
    
    const foundUser = await User.findByPk(user.id, {
      include: [{ model: Order, as: 'orders', include: [{ model: OrderItem, as: 'items' }] }]
    });
    expect(foundUser.orders.length).toBe(1);
    expect(foundUser.orders[0].items.length).toBe(1);
  });
});
