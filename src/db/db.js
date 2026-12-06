import "dotenv/config";
import { MongoClient, ServerApiVersion } from 'mongodb';

const uri = process.env.MONGO_DB_PASS;
console.log(uri)


const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});


const db = client.db('hospital');

export const doctorsCollection = db.collection('doctors');
export const categoriesCollection = db.collection('categories');
export const servicesCollection = db.collection('services');
export const newsCollection = db.collection('news');
export const appointmentCollection = db.collection('appoinments');
export const usersCollection = db.collection('users');
export const messagesCollection = db.collection('message');
export const doctorSignupRequestCollection = db.collection('doctorSignupRequest');
export const ai_chatbot_collection = db.collection('ai_chatbot');

const InitDb = async () => {
    try {
        await client.connect();
        console.log("Successfully connected to MongoDB!");
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

export default InitDb;