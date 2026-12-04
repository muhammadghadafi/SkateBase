jest.mock('../src/models', () => ({
  Favorite: { findOne: jest.fn() }
}));

const FavoriteController = require('../src/controllers/favoriteController');

describe('favoriteController unit branches', () => {
  it('remove when favorite not found', async () => {
    const { Favorite } = require('../src/models');
    Favorite.findOne.mockResolvedValue(null);
    const req = { params: { spotId: 999 }, loginInfo: { userId: 1 } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    await FavoriteController.remove(req, res, next);
    expect(next).toHaveBeenCalledWith({ name: 'NotFound', message: 'Favorite not found' });
  });
});