'use strict';

const { Op, QueryTypes } = require('sequelize');

const SPOT_NAMES = [
  'GBK Skatepark Senayan',
  'Monas Plaza',
  'Sirkuit Ancol Skatepark',
  'Kota Tua Fatahillah',
  'Arena Vert GBK',
  'Malioboro Street',
  'Taman Pintu Yogyakarta',
  'Trans Studio Bandung',
  'Asia Afrika',
  'Kuta Beach Skatepark',
];

const SPOTS = [
  {
    name: 'GBK Skatepark Senayan',
    description: 'Skatepark modern dengan bowl, street, dan area transition di kawasan GBK.',
    address: 'Jl. Pintu Satu Senayan, Jakarta Pusat',
    latitude: '-6.20880000',
    longitude: '106.79960000',
    category: 'park',
    imageUrl: null,
  },
  {
    name: 'Monas Plaza',
    description: 'Area flatground luas di sekitar Monas, cocok untuk flip tricks dan manuals.',
    address: 'Gambir, Jakarta Pusat',
    latitude: '-6.17540000',
    longitude: '106.82720000',
    category: 'flatground',
    imageUrl: null,
  },
  {
    name: 'Sirkuit Ancol Skatepark',
    description: 'Skatepark dengan lintasan transition dan ramp di kawasan Ancol.',
    address: 'Ancol, Jakarta Utara',
    latitude: '-6.12560000',
    longitude: '106.83400000',
    category: 'transition',
    imageUrl: null,
  },
  {
    name: 'Kota Tua Fatahillah',
    description: 'Spot street dengan paving dan ledge di area bersejarah Kota Tua.',
    address: 'Taman Fatahillah, Jakarta Barat',
    latitude: '-6.13520000',
    longitude: '106.81300000',
    category: 'street',
    imageUrl: null,
  },
  {
    name: 'Arena Vert GBK',
    description: 'Area vert dengan halfpipe untuk latihan trik udara.',
    address: 'Jl. Pintu V, Senayan, Jakarta',
    latitude: '-6.21500000',
    longitude: '106.80200000',
    category: 'vert',
    imageUrl: null,
  },
  {
    name: 'Malioboro Street',
    description: 'Jalan ikonik dengan permukaan mulus untuk street skating.',
    address: 'Jl. Malioboro, Yogyakarta',
    latitude: '-7.79560000',
    longitude: '110.36950000',
    category: 'street',
    imageUrl: null,
  },
  {
    name: 'Taman Pintu Yogyakarta',
    description: 'Area plaza dengan flatground dan obstacle ringan.',
    address: 'Jl. Kolbep Progo, Yogyakarta',
    latitude: '-7.77200000',
    longitude: '110.37600000',
    category: 'street',
    imageUrl: null,
  },
  {
    name: 'Trans Studio Bandung',
    description: 'Area skatepark dengan ramp dan bank di kawasan Trans Studio.',
    address: 'Jl. Ir. H. Juanda No.99, Bandung',
    latitude: '-6.93890000',
    longitude: '107.63600000',
    category: 'park',
    imageUrl: null,
  },
  {
    name: 'Asia Afrika',
    description: 'Jalan kota dengan flatground yang luas untuk sesi santai.',
    address: 'Jl. Asia Afrika, Bandung',
    latitude: '-6.90100000',
    longitude: '107.61000000',
    category: 'flatground',
    imageUrl: null,
  },
  {
    name: 'Kuta Beach Skatepark',
    description: 'Skatepark dekat pantai dengan bowl dan street section.',
    address: 'Pantai Kuta, Badung, Bali',
    latitude: '-8.71780000',
    longitude: '115.16900000',
    category: 'park',
    imageUrl: null,
  },
];

module.exports = {
  async up(queryInterface) {
    const users = await queryInterface.sequelize.query(
      'SELECT id FROM "Users" ORDER BY id ASC LIMIT 1',
      { type: QueryTypes.SELECT },
    );

    if (!users || users.length === 0) {
      console.log('SkateBase seeder: no users found, skipping spots seed.');
      return;
    }

    const createdBy = users[0].id;

    const categories = await queryInterface.sequelize.query(
      'SELECT id, name FROM "Categories"',
      { type: QueryTypes.SELECT },
    );
    const categoryByName = new Map(categories.map((c) => [c.name, c.id]));

    const existing = await queryInterface.sequelize.query(
      'SELECT name FROM "Spots"',
      { type: QueryTypes.SELECT },
    );
    const existingNames = new Set(existing.map((s) => s.name));

    const now = new Date();
    const rows = SPOTS
      .filter((s) => !existingNames.has(s.name))
      .map((s) => {
        const categoryId = categoryByName.get(s.category);
        if (categoryId === undefined) {
          throw new Error('SkateBase seeder: category not found: ' + s.category);
        }
        return {
          name: s.name,
          description: s.description,
          address: s.address,
          latitude: s.latitude,
          longitude: s.longitude,
          categoryId,
          imageUrl: s.imageUrl ?? null,
          createdBy,
          isPublic: true,
          createdAt: now,
          updatedAt: now,
        };
      });

    if (rows.length === 0) {
      console.log('SkateBase seeder: all spots already present, nothing to insert.');
      return;
    }

    await queryInterface.bulkInsert('Spots', rows, {});
    console.log('SkateBase seeder: inserted ' + rows.length + ' spot(s).');
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('Spots', { name: { [Op.in]: SPOT_NAMES } }, {});
  },
};