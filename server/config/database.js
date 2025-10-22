import mongoose from 'mongoose';

class Database {
  constructor() {
    this.uri = process.env.MONGODB_URI;
    this.options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    };
  }

  async connect() {
    try {
      if (!this.uri) {
        throw new Error('MONGODB_URI is not defined in environment variables');
      }

      await mongoose.connect(this.uri, this.options);
      console.log('✅ Connected to MongoDB Atlas successfully');
      
      mongoose.connection.on('error', (error) => {
        console.error('❌ MongoDB connection error:', error);
      });
      
      mongoose.connection.on('disconnected', () => {
        console.log('⚠️ MongoDB disconnected');
      });
      
    } catch (error) {
      console.error('❌ Failed to connect to MongoDB Atlas:', error);
      process.exit(1);
    }
  }

  async disconnect() {
    try {
      await mongoose.disconnect();
      console.log('✅ Disconnected from MongoDB');
    } catch (error) {
      console.error('❌ Error disconnecting from MongoDB:', error);
    }
  }
}

export default new Database();