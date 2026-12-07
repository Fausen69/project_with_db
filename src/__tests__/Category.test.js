const { Category, Product } = require('../models');
const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');

describe('Category Model', () => {
  test('4. создаёт категорию и отклоняет дубликат по slug и name независимо', async () => {
    await Category.create({ name: 'Electronics', slug: 'electronics-c4' });
    await expect(Category.create({ name: 'Gadgets', slug: 'electronics-c4' })).rejects.toThrow(UniqueConstraintError);
    await expect(Category.create({ name: 'Electronics', slug: 'gadgets-c4' })).rejects.toThrow(UniqueConstraintError);
  });

  test('16. нельзя удалить категорию, в которой есть товары', async () => {
    const category = await Category.create({ name: 'Restricted Cat', slug: 'restricted-cat-c16' });
    await Product.create({ name: 'Restricted Prod', sku: 'restricted-prod-c16', price: 10, stock: 5, categoryId: category.id });
    await expect(category.destroy()).rejects.toThrow(ForeignKeyConstraintError);
  });

  test('17. можно удалить категорию после удаления всех её товаров', async () => {
    const category = await Category.create({ name: 'Deletable Cat', slug: 'deletable-cat-c17' });
    const product = await Product.create({ name: 'Deletable Prod', sku: 'deletable-prod-c17', price: 10, stock: 5, categoryId: category.id });
    await product.destroy();
    await category.destroy();
    expect(await Category.count({ where: { id: category.id } })).toBe(0);
  });
});
