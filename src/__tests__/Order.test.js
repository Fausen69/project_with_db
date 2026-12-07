const { User, Category, Product, Order, OrderItem } = require('../models');

describe('Order Model', () => {
  test('13. удаление заказа каскадно удаляет его позиции (проверка для конкретного заказа)', async () => {
    const user = await User.create({ name: 'Order User', email: 'order-o13@example.com' });
    const orderToDelete = await Order.create({ userId: user.id, totalAmount: 300 });
    const otherOrder = await Order.create({ userId: user.id, totalAmount: 100 });
    
    const category = await Category.create({ name: 'Misc 2', slug: 'misc2-o13' });
    const p1 = await Product.create({ name: 'Item 1', sku: 'item-o13-1', price: 100, stock: 10, categoryId: category.id });
    const p2 = await Product.create({ name: 'Item 2', sku: 'item-o13-2', price: 100, stock: 10, categoryId: category.id });
    const p3 = await Product.create({ name: 'Item 3', sku: 'item-o13-3', price: 100, stock: 10, categoryId: category.id });
    const p4 = await Product.create({ name: 'Item 4', sku: 'item-o13-4', price: 100, stock: 10, categoryId: category.id });
    
    await OrderItem.create({ orderId: orderToDelete.id, productId: p1.id, quantity: 1, unitPrice: 100 });
    await OrderItem.create({ orderId: orderToDelete.id, productId: p2.id, quantity: 1, unitPrice: 100 });
    await OrderItem.create({ orderId: orderToDelete.id, productId: p3.id, quantity: 1, unitPrice: 100 });
    await OrderItem.create({ orderId: otherOrder.id, productId: p4.id, quantity: 1, unitPrice: 100 });

    await orderToDelete.destroy();
    
    expect(await OrderItem.count({ where: { orderId: orderToDelete.id } })).toBe(0);
    expect(await OrderItem.count({ where: { orderId: otherOrder.id } })).toBe(1);
  });

  test('15. удаление заказа одного пользователя не затрагивает заказы другого', async () => {
    const user1 = await User.create({ name: 'User 1', email: 'u1-o15@example.com' });
    const user2 = await User.create({ name: 'User 2', email: 'u2-o15@example.com' });
    
    const order1 = await Order.create({ userId: user1.id, totalAmount: 50 });
    const order2 = await Order.create({ userId: user2.id, totalAmount: 100 });
    
    await order1.destroy();
    
    const user2Orders = await Order.findAll({ where: { userId: user2.id } });
    expect(user2Orders.length).toBe(1);
    expect(user2Orders[0].id).toBe(order2.id);
  });

  test('21. Order.findAll с include items и product возвращает полную структуру заказа', async () => {
    const user = await User.create({ name: 'Aggregate User', email: 'agg-o21@example.com' });
    const order = await Order.create({ userId: user.id, totalAmount: 150 });
    const category = await Category.create({ name: 'Agg Cat', slug: 'agg-cat-o21' });
    const product = await Product.create({ name: 'Agg Prod', sku: 'agg-prod-o21', price: 150, stock: 5, categoryId: category.id });
    
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 1, unitPrice: 150 });
    
    const foundOrder = await Order.findOne({
      where: { id: order.id },
      include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }]
    });
    
    expect(foundOrder.items[0].product.name).toBe('Agg Prod');
    expect(foundOrder.items[0].quantity).toBe(1);
  });
});
