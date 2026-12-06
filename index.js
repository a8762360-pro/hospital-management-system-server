const express = require('express');
const { GoogleGenAI } = require("@google/genai");
const cors = require('cors');
require("dotenv").config();
const bcrypt = require("bcrypt");
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
// const admin = require("firebase-admin");

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json()); 

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// // Firebase Admin Initialization
// const serviceAccount = require('./admin.json');

// admin.initializeApp({
//     credential: admin.credential.cert(serviceAccount)
// });

const admin = require("firebase-admin");

const serviceAccount = JSON.parse(
    Buffer.from(
        process.env.FIREBASE_SERVICE_ACCOUNT,
        "base64"
    ).toString("utf8")
    
);

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

// Database Connection & Routes...


// Middleware
app.use(cors());
app.use(express.json());

// Verify Firebase Token Middleware
const verifyFirebaseToken = async (req, res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization) {
        return res.status(401).send({ message: 'Unauthorized access: No token provided' });
    }
    const token = authorization.split(' ')[ 1 ];
    if (!token) {
        return res.status(401).send({ message: 'Unauthorized access: Invalid token format' });
    }
    try {
        const decodedToken = await admin.auth().verifyIdToken(token);
        req.patient_email = decodedToken.email;
        next();
    } catch (error) {
        console.error('Invalid Token:', error);
        return res.status(401).send({ message: "Unauthorized access: Invalid token" });
    }
};

// MongoDB Connection String
// const uri = `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-tnfghrx-shard-00-00.i4vs1nh.mongodb.net:27017,ac-tnfghrx-shard-00-01.i4vs1nh.mongodb.net:27017,ac-tnfghrx-shard-00-02.i4vs1nh.mongodb.net:27017/?ssl=true&replicaSet=atlas-pgcyip-shard-0&authSource=admin&appName=Cluster0`
const uri = process.env.DB;
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

app.get('/', (req, res) => {
    res.send('Hospital Management Server Running');
});

async function run() {
    try {
        await client.connect();
        const db = client.db('hospital');

        const doctorsCollection = db.collection('doctors');
        const categoriesCollection = db.collection('categories');
        const servicesCollection = db.collection('services');
        const newsCollection = db.collection('news');
        const appointmentCollection = db.collection('appoinments');
        const usersCollection = db.collection('users');
        const messagesCollection = db.collection('message');
        const doctorSignupRequestCollection = db.collection('doctorSignupRequest');

        // ================= DOCTOR SIGNUP REQUEST APIS ================= //



        // ai chatebot
        // AI Chatbot Route
        app.post('/api/chat', async (req, res) => {
            try {
                const { message, userEmail } = req.body;

                if (!message) {
                    return res.status(400).send({ message: "Message is required" });
                }

                // ১. ডাটাবেজ থেকে ইউজারের অ্যাপয়েন্টমেন্ট ডাটা রিট্রিভ করা
                let patientAppointments = [];
                if (userEmail && userEmail !== 'Guest' && typeof appointmentCollection !== 'undefined') {
                    patientAppointments = await appointmentCollection.find({ patientEmail: userEmail }).toArray();
                }

                // ২. সিস্টেম প্রম্পট
                const systemPrompt = `You are MEDIN AI, an intelligent healthcare and appointment management assistant for MEDIN General Hospital.
        User Email: ${userEmail || 'Guest'}.
        User's Appointments: ${JSON.stringify(patientAppointments)}.
        
        Always keep responses friendly, helpful, and concise. If the user asks about their appointments, refer directly to their appointment data.`;

                // ৩. Gemini 2.5 Flash মডেল কল করা
                const result = await genAI.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: `${systemPrompt}\n\nUser Question: ${message}`,
                });
                const responseText = result.text;

                res.send({ reply: responseText });
            } catch (error) {
                console.error("Gemini API Error:", error);
                res.status(500).send({ message: "Failed to fetch response from AI", error: error.message });
            }
        });



        // Get all doctor signup requests
        // app.get('/doctorSignupRequest', verifyFirebaseToken, async (req, res) => {
        //     const result = await doctorSignupRequestCollection.find().toArray();
        //     res.send(result);
        // });

        // // patch status
        // app.patch('/doctorSignupRequest/:id', async (req, res) => {
        //     const id = req.params.id;
        //     const status = req.body.status;   // client থেকে আসা status
        //     const query = { _id: new ObjectId(id) };
        //     const updateDoc = {
        //         $set: {
        //             status: status   // এখানে status ব্যবহার করো
        //         },
        //     };
        //     const result = await doctorSignupRequestCollection.updateOne(query, updateDoc);
        //     res.send(result);
        // })


        // get single doctor signup request by id
        // app.get('/doctorSignupRequest/:id', verifyFirebaseToken, async (req, res) => {
        //     const id = req.params.id;
        //     const query = { _id: new ObjectId(id) };
        //     const result = await doctorSignupRequestCollection.findOne(query);
        //     res.send(result);
        // });

        // Submit doctor signup request
        // app.post('/doctorSignupRequest', async (req, res) => {
        //     const doctorData = req.body;
        //     const result = await doctorSignupRequestCollection.insertOne(doctorData);
        //     res.send(result);
        // });

        // APPROVE Doctor Request: Move doctor to 'doctors' & 'users' collection, then delete request
        // app.post('/doctorSignupRequest/approve/:id', async (req, res) => {
        //     const id = req.params.id;
        //     const query = { _id: new ObjectId(id) };

        //     const requestData = await doctorSignupRequestCollection.findOne(query);
        //     if (!requestData) {
        //         return res.status(404).send({ message: "Request not found" });
        //     }

        //     // Remove Mongo default ID to re-insert cleanly
        //     const { _id, ...doctorInfo } = requestData;
        //     doctorInfo.status = "active";

        //     // Add to doctors & users collection
        //     const doctorResult = await doctorsCollection.insertOne(doctorInfo);
        //     await usersCollection.insertOne(doctorInfo);

        //     // Delete from pending requests
        //     await doctorSignupRequestCollection.deleteOne(query);

        //     res.send({ message: "Doctor Approved Successfully", result: doctorResult });
        // });

        // REJECT Doctor Request: Delete from pending collection
        // app.delete('/doctorSignupRequest/reject/:id', async (req, res) => {
        //     const id = req.params.id;
        //     const query = { _id: new ObjectId(id) };
        //     const result = await doctorSignupRequestCollection.deleteOne(query);
        //     res.send(result);
        // });

        // create doctor
        // create doctor
        // app.patch('/doctorSignupRequest/approve/:id', async (req, res) => {
        //     try {
        //         // Step 1: ID যাচাই ও কোয়েরি তৈরি
        //         const id = req.params.id;
        //         const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };

        //         const doctorRequest = await doctorSignupRequestCollection.findOne(query);
        //         if (!doctorRequest) {
        //             return res.status(404).send({ success: false, message: "Doctor request not found" });
        //         }

        //         const {
        //             name, email, number, image, age, gender, password,
        //             role, degree, bmdcRegNo, workplace, consultationFee,
        //             department, experience
        //         } = doctorRequest;

        //         // Step 2: Firebase User তৈরি বা বিদ্যমান ইউজার খোঁজা
        //         let firebaseUser;
        //         try {
        //             firebaseUser = await admin.auth().createUser({
        //                 email: email,
        //                 password: password, // ডিফল্ট পাসওয়ার্ড নিরাপদ রাখতে
        //                 displayName: name,
        //                 photoURL: image,
        //             });
        //         } catch (authError) {
        //             // ইমেইল আগেই থাকলে বিদ্যমান ফায়ারবেজ ইউজার বের করবে
        //             if (authError.code === 'auth/email-already-exists') {
        //                 firebaseUser = await admin.auth().getUserByEmail(email);
        //             } else {
        //                 throw authError; // অন্য কোনো ফায়ারবেজ এরর হলে বাইরে ক্যাচ হবে
        //             }
        //         }

        //         // Step 3: নতুন ডাক্তার অবজেক্ট তৈরি (পাসওয়ার্ড বাদ দিয়ে)
        //         const newDoctor = {
        //             name,
        //             email,
        //             number,
        //             image,
        //             age,
        //             gender,
        //             degree,
        //             bmdcRegNo,
        //             role: role || "doctor",
        //             workplace,
        //             consultationFee,
        //             department,
        //             experience,
        //             firebaseUid: firebaseUser.uid,
        //             status: "accepted",
        //             createdAt: new Date(),
        //         };

        //         // Step 4: ডাটাবেজ অপারেশনস
        //         await doctorsCollection.insertOne({ ...newDoctor });
        //         await usersCollection.insertOne({ ...newDoctor });

        //         // রিকোয়েস্ট কালেকশন থেকে রিমুভ করা
        //         await doctorSignupRequestCollection.deleteOne(query);

        //         res.send({
        //             success: true,
        //             message: "Doctor user created in Firebase and moved to Doctors collection successfully!",
        //             uid: firebaseUser.uid,
        //         });

        //     } catch (err) {
        //         console.error("Error approving doctor request:", err);
        //         res.status(500).send({
        //             success: false,
        //             message: "Error processing approval",
        //             error: err.message
        //         });
        //     }
        // });

        // ================= DOCTOR APIS ================= //

        // app.get("/doctors", async (req, res) => {
        //     const result = await doctorsCollection.find().toArray();
        //     res.send(result);
        // });

        // app.get('/doctors/:id', async (req, res) => {
        //     const id = req.params.id;
        //     const query = { _id: new ObjectId(id) };
        //     const result = await doctorsCollection.findOne(query);
        //     res.send(result);
        // });

        // ================= OTHER APIS ================= //

        // app.get("/news", async (req, res) => {
        //     const result = await newsCollection.find().toArray();
        //     res.send(result);
        // });

        // app.get("/services", async (req, res) => {
        //     const result = await servicesCollection.find().toArray();
        //     res.send(result);
        // });

        app.get("/categories", async (req, res) => {
            const result = await categoriesCollection.find().toArray();
            res.send(result);
        });

        // Appointment APIs
        // app.post('/appoinments', async (req, res) => {
        //     const result = await appointmentCollection.insertOne(req.body);
        //     res.send(result);
        // });

        // app.get('/appoinments', verifyFirebaseToken, async (req, res) => {
        //     const result = await appointmentCollection.find().toArray();
        //     res.send(result);
        // });

        // app.get('/appoinments/:email', verifyFirebaseToken, async (req, res) => {
        //     const email = req.params.email;
        //     console.log(req.headers.token)
        //     const result = await appointmentCollection.find({ email }).toArray();
        //     res.send(result);
        // });

        // accept or cancel appointment
        // const { ObjectId } = require('mongodb');

        // app.patch('/appoinments/:id', verifyFirebaseToken, async (req, res) => {
        //     try {
        //         const id = req.params.id;
        //         const { status } = req.body;

        //         if (!ObjectId.isValid(id)) {
        //             return res.status(400).send({ message: "Invalid Appointment ID format" });
        //         }

        //         const query = { _id: new ObjectId(id) };
        //         const updateDoc = {
        //             $set: { status: status }
        //         };
                

        //         const result = await appointmentCollection.updateOne(query, updateDoc);
        //         res.send(result);

        //     } catch (error) {
        //         console.error("Error in /appoinments/:id route:", error);
        //         res.status(500).send({ message: "Internal server error", error: error.message });
        //     }
        // });

        // app.get('/admin-stats', verifyFirebaseToken, async (req, res) => {
        //     try {
        //         const totalDoctors = await doctorsCollection.countDocuments();
        //         const totalPatients = await usersCollection.countDocuments({ role: 'patient' });
        //         const totalAppointments = await appointmentCollection.countDocuments();

        //         res.send({
        //             doctors: totalDoctors,
        //             patients: totalPatients,
        //             appointments: totalAppointments
        //         });
        //     } catch (error) {
        //         res.status(500).send({ message: "Error fetching stats", error: error.message });
        //     }
        // });

        // app.get("admin-patients", async())

        // delete appointment by ID
        // app.delete('/appoinments/:id', async (req, res) => {
        //     const id = req.params.id;
        //     if (!ObjectId.isValid(id)) {
        //         return res.status(400).send({ message: "Invalid Appointment ID format" });
        //     }
        //     const query = { _id: new ObjectId(id) };
        //     const result = await appointmentCollection.deleteOne(query);
        //     res.send(result);
        // })

        // app.get('/recentAppoinments', verifyFirebaseToken, async (req, res) => {
        //     const result = await appointmentCollection.find().limit(5).sort({ date: -1 }).toArray();
        //     res.send(result);
        // });

        // User APIs


        // app.post('/users', async (req, res) => {
        //     try {
        //         const { name, email, number, password, role, image, age, gender, patientBlod, status, degree, bmdcRegNo, workplace, consultationFee, department, experience, firebaseUid, createdAt } = req.body;
        //         console.log(req.body)
        //         // Password hash করা
        //         const hashedPassword = await bcrypt.hash(password, 12);

        //         if (role === "patient") {
        //             const data = {
        //                 name,
        //                 email,
        //                 number,
        //                 password: hashedPassword,
        //                 image,
        //                 age,
        //                 gender,
        //                 patientBlod,
        //                 role,
        //                 status
        //             };
        //             const result = await usersCollection.insertOne(data);
        //             return res.status(201).send({
        //                 success: true,
        //                 message: "Patient registered successfully",
        //                 insertedId: result
        //             });
        //         }

        //         res.status(400).send({
        //             success: false,
        //             message: "Invalid role"
        //         });

        //     } catch (error) {
        //         res.status(500).send({
        //             success: false,
        //             message: error.message
        //         });
        //     }
        // });

        // app.get('/users', verifyFirebaseToken, async (req, res) => {
        //     const result = await usersCollection.find().toArray();
        //     res.send(result);
        // });

        // app.get('/users/:email', async (req, res) => {
        //     const email = req.params.email;
        //     const result = await usersCollection.findOne({ email: email });
        //     res.send(result);
        // });

        // app.get("/patients", verifyFirebaseToken, async (req, res) => {
        //     const result = await usersCollection.find({ role: "patient" }).toArray();
        //     res.send(result);
        // })

        // Messages APIs
        // app.get('/messages', verifyFirebaseToken, async (req, res) => {
        //     const result = await messagesCollection.find().toArray();
        //     res.send(result);
        // });

        // app.post("/messages", verifyFirebaseToken, async (req, res) => {
        //     const result = await messagesCollection.insertOne(req.body);
        //     res.send(result);
        // });

        // DELETE message by ID
        // app.delete('/messages/:id', verifyFirebaseToken, async (req, res) => {
        //     const id = req.params.id;
        //     const query = { _id: new ObjectId(id) };
        //     const result = await messagesCollection.deleteOne(query);
        //     res.send(result);
        // });

        console.log("Successfully connected to MongoDB!");
    } catch (err) {
        console.error("MongoDB Connection Error:", err);
    }
}
run().catch(console.dir);

if (process.env.NODE_ENV !== "production") {
    app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
}

module.exports = app;