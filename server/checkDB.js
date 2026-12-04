const { sequelize } = require('./src/models');

async function checkDB() {
  try {
    await sequelize.authenticate();
    console.log('Connection OK');
    
    const [spots] = await sequelize.query('SELECT * FROM spots');
    console.log('Spots:', spots);
    
    const [categories] = await sequelize.query('SELECT * FROM categories');
    console.log('Categories:', categories);
    
    await sequelize.close();
  } catch (err) {
    console.error('Error:', err);
  }
}

checkDB();