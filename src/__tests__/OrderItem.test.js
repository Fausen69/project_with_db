const { User, Category, Product, Order, OrderItem } = require('../models');
const { ValidationError, ForeignKeyConstraintError } = require('sequelize');

describe('OrderItem Model', () => {
  test('9. отклоняет создание OrderItem с quantity = 0', async () => {
    const user = await User.create({ name: 'Buyer', email: 'buyer-oi9@example.com' });
    const order = await Order.create({ userId: user.id });
    const category = await Category.create({ name: 'Food', slug: 'food-oi9' });
    const product = await Product.create({ name: 'Apple', sku: 'apple-oi9', price: 1, stock: 100, categoryId: category.id });
    
    await expect(OrderItem.create({ orderId: order.id, productId: product.id, quantity: 0, unitPrice: 1 })).rejects.toThrow(ValidationError);
  });

  test('10. отклоняет создание OrderItem с несуществующим productId', async () => {
    const user = await User.create({ name: 'Buyer 2', email: 'buyer2-oi10@example.com' });
    const order = await Order.create({ userId: user.id });
    await expect(OrderItem.create({ orderId: order.id, productId: 9999, quantity: 1, unitPrice: 10 })).rejects.toThrow(ForeignKeyConstraintError);
  });
});
