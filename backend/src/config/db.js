import mongoose from 'mongoose';
import dns from 'dns';

if (dns.getServers().includes('127.0.0.1')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 30000,
    });
    console.log(` Also and also be a the🚀 MongoDB connected ${uri}`);
  } catch (err) {
    console.error('[Fatal Error] MongoDB connection failed:', err.message);
    process.exit(1);
  }
};

export default connectDB;
