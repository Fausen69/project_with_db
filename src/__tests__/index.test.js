const { sequelize, User, Category, Product, Order, OrderItem } = require('../models');

describe('Models Index & Associations', () => {
  test('Экспортирует все необходимые модели и экземпляр sequelize', () => {
    expect(sequelize).toBeDefined();
    expect(User).toBeDefined();
    expect(Category).toBeDefined();
    expect(Product).toBeDefined();
    expect(Order).toBeDefined();
    expect(OrderItem).toBeDefined();
  });

  test('Ассоциации настроены корректно (проверка наличия сгенерированных методов)', () => {
    expect(typeof User.prototype.getOrders).toBe('function');
    expect(typeof Order.prototype.getUser).toBe('function');
    expect(typeof Order.prototype.getItems).toBe('function');
    expect(typeof Product.prototype.getCategory).toBe('function');
    expect(typeof Category.prototype.getProducts).toBe('function');
  });
});
