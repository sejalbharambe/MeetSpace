const User = require('../models/User');

const createSuperAdmin = async () => {
  try {
    const existingAdmin = await User.findOne({ email: 'hubbagamer2010@gmail.com' });
    
    if (!existingAdmin) {
      // Password will be hashed by User model pre-save hook
      await User.create({
        name: 'Hubba Gamer',
        email: 'hubbagamer2010@gmail.com',
        password: 'Hubba@2010', // Will be hashed by model
        role: 'super-admin',
        plan: 'premium',
        status: 'active',
        isVerified: true
      });
      
      console.log('✅ Super Admin created: hubbagamer2010@gmail.com');
    } else {
      console.log('ℹ️ Super Admin already exists');
    }
  } catch (error) {
    console.error('❌ Error creating Super Admin:', error.message);
  }
};

module.exports = createSuperAdmin;
