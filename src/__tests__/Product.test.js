const { Category, Product, User, Order, OrderItem } = require('../models');
const { ValidationError, ForeignKeyConstraintError } = require('sequelize');

describe('Product Model', () => {
  test('5. отклоняет создание продукта с отрицательной ценой', async () => {
    const category = await Category.create({ name: 'Books', slug: 'books-p5' });
    await expect(Product.create({ name: 'Book', sku: 'book-p5', price: -10, stock: 5, categoryId: category.id })).rejects.toThrow(ValidationError);
  });

  test('6. отклоняет создание продукта с отрицательным stock', async () => {
    const category = await Category.create({ name: 'Toys', slug: 'toys-p6' });
    await expect(Product.create({ name: 'Toy', sku: 'toy-p6', price: 10, stock: -5, categoryId: category.id })).rejects.toThrow(ValidationError);
  });

  test('7. создаёт продукт с валидной категорией и корректно связывает', async () => {
    const category = await Category.create({ name: 'Clothing', slug: 'clothing-p7' });
    const product = await Product.create({ name: 'Shirt', sku: 'shirt-p7', price: 20, stock: 10, categoryId: category.id });
    expect(product.categoryId).toBe(category.id);
  });

  test('8. отклоняет создание продукта с несуществующим categoryId', async () => {
    await expect(Product.create({ name: 'Ghost', sku: 'ghost-p8', price: 10, stock: 5, categoryId: 9999 })).rejects.toThrow(ForeignKeyConstraintError);
  });

  test('18. нельзя удалить товар, который присутствует в заказе (RESTRICT)', async () => {
    const user = await User.create({ name: 'Restrict User', email: 'restrict-p18@example.com' });
    const order = await Order.create({ userId: user.id, totalAmount: 100 });
    const category = await Category.create({ name: 'Restrict Cat', slug: 'restrict-cat-p18' });
    const product = await Product.create({ name: 'Restrict Prod', sku: 'restrict-prod-p18', price: 100, stock: 5, categoryId: category.id });
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 1, unitPrice: 100 });
    await expect(product.destroy()).rejects.toThrow(ForeignKeyConstraintError);
  });

  test('19. можно удалить товар, который не входит ни в один заказ', async () => {
    const category = await Category.create({ name: 'Free Cat', slug: 'free-cat-p19' });
    const product = await Product.create({ name: 'Free Prod', sku: 'free-prod-p19', price: 10, stock: 5, categoryId: category.id });
    await product.destroy();
    expect(await Product.count({ where: { id: product.id } })).toBe(0);
  });

  test('20. удаление заказа снимает RESTRICT с товара', async () => {
    const user = await User.create({ name: 'Unlock User', email: 'unlock-p20@example.com' });
    const order = await Order.create({ userId: user.id, totalAmount: 100 });
    const category = await Category.create({ name: 'Unlock Cat', slug: 'unlock-cat-p20' });
    const product = await Product.create({ name: 'Unlock Prod', sku: 'unlock-prod-p20', price: 100, stock: 5, categoryId: category.id });
    await OrderItem.create({ orderId: order.id, productId: product.id, quantity: 1, unitPrice: 100 });
    
    await order.destroy();
    await expect(product.destroy()).resolves.not.toThrow();
    expect(await Product.count({ where: { id: product.id } })).toBe(0);
  });

  test('23. Product.findAll с include category и where по slug возвращает только товары этой категории', async () => {
    const cat1 = await Category.create({ name: 'Cat 1', slug: 'cat-1-p23' });
    const cat2 = await Category.create({ name: 'Cat 2', slug: 'cat-2-p23' });
    await Product.create({ name: 'Prod 1', sku: 'prod-1-p23', price: 10, stock: 5, categoryId: cat1.id });
    await Product.create({ name: 'Prod 2', sku: 'prod-2-p23', price: 20, stock: 5, categoryId: cat2.id });
    
    const products = await Product.findAll({ include: [{ model: Category, as: 'category', where: { slug: 'cat-1-p23' } }] });
    expect(products.length).toBe(1);
    expect(products[0].name).toBe('Prod 1');
  });

  test('24. Product.findAll с active: false возвращает только неактивные товары', async () => {
    const category = await Category.create({ name: 'Active Cat', slug: 'active-cat-p24' });
    await Product.create({ name: 'Active Prod', sku: 'active-prod-p24', price: 10, stock: 5, categoryId: category.id, active: true });
    await Product.create({ name: 'Inactive Prod', sku: 'inactive-prod-p24', price: 20, stock: 5, categoryId: category.id, active: false });
    
    const inactiveProducts = await Product.findAll({ where: { active: false } });
    expect(inactiveProducts.length).toBe(1);
    expect(inactiveProducts[0].name).toBe('Inactive Prod');
  });
});
