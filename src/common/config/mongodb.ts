import mongoose from 'mongoose';
import { env } from './env';


export async function mongoDB() {
    const { MONGODB_URI } = env;
    const clientOptions = { serverApi: { version: "1" as const, strict: true, deprecationErrors: true } };
    await mongoose.connect(MONGODB_URI, clientOptions);
    await mongoose.connection.db?.admin().command({ ping: 1 });
}
