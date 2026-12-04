'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Categories', [
      {
        name: 'street',
        description: 'Street skating - stairs, rails, ledges, gaps',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'park',
        description: 'Skatepark - bowls, ramps, transitions',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'vert',
        description: 'Vertical skating - halfpipes, vert ramps',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'flatground',
        description: 'Flatground tricks - flip tricks, manuals',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'transition',
        description: 'Transition skating - bowls, pools, ramps',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Categories', null, {});
  }
};