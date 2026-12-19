const Category = require('../../src/modules/categories/category.model');
const { createCategorySchema } = require('../../src/modules/categories/admin-category.schema');
const {
  createAdminCategory, CategoryConflictError, InvalidCategoryParentError,
} = require('../../src/modules/categories/admin-category.service');

const id = '675abc123456789012345101';
const adminId = '675abc123456789012345102';
const input = { name: 'Electronics', slug: 'electronics' };

test('normalizes fields and sets root defaults', () => {
  expect(createCategorySchema.parse({ name: ' Electronics ', slug: ' ELECTRONICS ' })).toEqual({
    ...input, parentCategoryId: null, displayOrder: 0, status: 'active',
  });
});

test.each([
  { name: '' }, { slug: 'bad slug' }, { parentCategoryId: 'invalid' }, { imageUrl: 'javascript:alert(1)' },
  { status: 'deleted' }, { displayOrder: Infinity }, { _id: id }, { createdBy: adminId }, { isDeleted: true },
])('rejects invalid or protected fields', (fields) => {
  expect(createCategorySchema.safeParse({ ...input, ...fields }).success).toBe(false);
});

beforeEach(() => {
  const session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Category, 'findOneAndUpdate').mockResolvedValue({ _id: id });
  jest.spyOn(Category, 'create').mockImplementation(async (data) => Array.isArray(data) ? [data[0]] : data);
});
afterEach(() => jest.restoreAllMocks());

test('creates a root category with server-managed audit fields', async () => {
  const data = createCategorySchema.parse(input);
  await createAdminCategory(data, adminId);
  expect(Category.startSession).not.toHaveBeenCalled();
  expect(Category.create).toHaveBeenCalledWith({ ...data, createdBy: adminId, updatedBy: adminId });
});

test('only allows active, non-deleted root categories as parents', async () => {
  const data = createCategorySchema.parse({ ...input, parentCategoryId: id });
  await createAdminCategory(data, adminId);
  expect(Category.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: id, status: 'active', isDeleted: false, parentCategoryId: null },
    { $inc: { __v: 1 } }, expect.objectContaining({ session: expect.any(Object), timestamps: false }),
  );
  Category.findOneAndUpdate.mockResolvedValue(null);
  Category.create.mockClear();
  await expect(createAdminCategory(data, adminId)).rejects.toBeInstanceOf(InvalidCategoryParentError);
  expect(Category.create).not.toHaveBeenCalled();
});

test('maps duplicate slugs to a conflict', async () => {
  Category.create.mockRejectedValue(Object.assign(new Error('duplicate'), { code: 11000, keyPattern: { slug: 1 } }));
  await expect(createAdminCategory(createCategorySchema.parse(input), adminId)).rejects.toBeInstanceOf(CategoryConflictError);
});
