import 'dotenv/config';
import { GoogleGenAI, Type } from "@google/genai";
import {
    ai_chatbot_collection,
    appointmentCollection,
    usersCollection,
    doctorsCollection
} from "../../db/db.js";

const post_ai_chatbot = async (req, res) => {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return res.status(500).send({ message: "GEMINI_API_KEY is missing in .env" });
        }

        const genAI = new GoogleGenAI({ apiKey });
        const { message, userEmail, chat_id } = req.body;

        if (!message) {
            return res.status(400).send({ message: "Message is required" });
        }

        const isGuest = !userEmail || userEmail === 'Guest';

        // ১. ডাটাবেজ থেকে লাইভ ডাটা ও চ্যাট হিস্ট্রি আনা
        const [
            currentUser,
            totalDoctors,
            doctorsList,
            totalAppointments,
            uniquePatientsCount,
            userAppointments,
            chatDoc
        ] = await Promise.all([
            !isGuest && usersCollection
                ? usersCollection.findOne({ email: userEmail }, { projection: { password: 0 } })
                : null,
            doctorsCollection ? doctorsCollection.countDocuments() : 0,
            doctorsCollection
                ? doctorsCollection
                    .find({}, {
                        projection: {
                            _id: 1,
                            name: 1,
                            specialist: 1,
                            department: 1,
                            availableDays: 1,
                            availableTime: 1,
                            consultationFee: 1,
                            roomNumber: 1,
                            image: 1
                        }
                    })
                    .toArray()
                : [],
            appointmentCollection ? appointmentCollection.countDocuments() : 0,
            appointmentCollection
                ? appointmentCollection
                    .aggregate([
                        { $match: { patientEmail: { $nin: [null, ""] } } },
                        { $group: { _id: "$patientEmail" } },
                        { $count: "total" }
                    ])
                    .toArray()
                    .then((r) => r[0]?.total || 0)
                : Promise.resolve(0),
            !isGuest && appointmentCollection
                ? appointmentCollection
                    .find({
                        $or: [
                            { patientEmail: userEmail },
                            { doctorEmail: userEmail }
                        ]
                    })
                    .limit(15)
                    .toArray()
                : [],
            chat_id && ai_chatbot_collection
                ? ai_chatbot_collection.findOne({ chat_id })
                : null
        ]);

        const [totalPatientsCount, totalNursesCount] = usersCollection
            ? await Promise.all([
                usersCollection.countDocuments({ role: "patient" }),
                usersCollection.countDocuments({ role: "nurse" })
            ])
            : [0, 0];

        // MongoDB ObjectId কে স্ট্রিংয়ে রূপান্তর
        const formattedDoctors = doctorsList.map((doc) => ({
            ...doc,
            _id: doc._id.toString()
        }));

        const recentHistory = (chatDoc?.messages || [])
            .slice(-10)
            .map((m) => `${m.senderEmail === "medin-ai" ? "MEDIN AI" : "User"}: ${m.sms}`)
            .join("\n");

        // ২. Smart Triage ও Context সহ সিস্টেম প্রম্পট
        const systemPrompt = `You are MEDIN AI, a senior healthcare triage and hospital management assistant for MEDIN General Hospital.

Current Logged-in User Profile:
- Name: ${currentUser?.name || (isGuest ? 'Guest User' : 'Not set')}
- Email: ${userEmail || 'Guest'}
- Role: ${currentUser?.role || (isGuest ? 'guest' : 'patient')}

Hospital Live Statistics & Doctors Directory:
- Total Doctors: ${totalDoctors}
- Total Registered Patients: ${totalPatientsCount || uniquePatientsCount}
- Total Nurses: ${totalNursesCount}
- Total Appointments: ${totalAppointments}
- Available Doctors: ${JSON.stringify(formattedDoctors)}

Current User's Appointments:
${JSON.stringify(userAppointments)}

Recent Conversation History:
${recentHistory || "No previous messages."}

Core Responsibilities:
1. **Symptom Triage & Doctor Recommendation**: When a user describes health symptoms (e.g., chest pain, skin rash, fever, toothache), identify the appropriate medical department, match the best doctor(s) from the Available Doctors list, mention their room number, schedule, and consultation fee, and include their exact "_id" in "recommendedDoctorIds". Never prescribe medications or give a definitive diagnosis.
2. **Urgent Red-Flag Warning**: If symptoms sound critical (e.g., severe chest pain, breathing difficulty, heavy bleeding, stroke signs), set "urgencyLevel" to "emergency" and advise immediate emergency room care.
3. **Appointment & Identity Queries**: Answer questions about user identity/role, hospital statistics, or appointment statuses accurately from the provided data.
4. **Language Matching**: Reply naturally in the exact language/style the user uses (Bangla, Banglish, or English).`;

        // ৩. Structured JSON Schema সহ Gemini কল
        const result = await genAI.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            config: {
                systemInstruction: systemPrompt,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        reply: {
                            type: Type.STRING,
                            description: "The conversational response to show in the chat bubble."
                        },
                        urgencyLevel: {
                            type: Type.STRING,
                            enum: ["normal", "moderate", "emergency"],
                            description: "Triage urgency level based on user query."
                        },
                        recommendedDepartment: {
                            type: Type.STRING,
                            description: "Suggested hospital department if symptoms were mentioned, otherwise empty string."
                        },
                        recommendedDoctorIds: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                            description: "Exact _id strings of matched doctors from Available Doctors list."
                        }
                    },
                    required: ["reply", "urgencyLevel", "recommendedDoctorIds"]
                }
            },
            contents: message,
        });

        const parsed = JSON.parse(result.text);

        // ৪. ম্যাচ করা ডাক্তারদের সম্পূর্ণ অবজেক্ট খুঁজে বের করা (ফ্রন্টএন্ড কার্ডের জন্য)
        const recommendedDoctors = formattedDoctors.filter((doc) =>
            parsed.recommendedDoctorIds?.includes(doc._id)
        );

        // ৫. চ্যাট হিস্ট্রি সেভ করা
        if (chat_id) {
            await ai_chatbot_collection.updateOne(
                { chat_id },
                {
                    $setOnInsert: { userEmail: userEmail || 'Guest', createdAt: new Date().toISOString() },
                    $push: {
                        messages: {
                            $each: [
                                {
                                    senderEmail: userEmail || 'Guest',
                                    sms: message,
                                    timestamp: new Date().toISOString()
                                },
                                {
                                    senderEmail: "medin-ai",
                                    sms: parsed.reply,
                                    urgencyLevel: parsed.urgencyLevel,
                                    recommendedDoctors,
                                    timestamp: new Date().toISOString()
                                }
                            ]
                        }
                    }
                },
                { upsert: true }
            );
        }

        res.send({
            reply: parsed.reply,
            urgencyLevel: parsed.urgencyLevel,
            recommendedDepartment: parsed.recommendedDepartment || "",
            recommendedDoctors
        });
    } catch (error) {
        console.error("Gemini API Error:", error);
        res.status(500).send({ message: "Failed to fetch response from AI", error: error.message });
    }
};

const get_user_ai_chat = async (req, res) => {
    try {
        const id = req.params.id;
        const result = await ai_chatbot_collection.findOne({ chat_id: id });
        res.status(200).send({
            success: true,
            message: "ai chat data retrieved",
            data: result
        });
    } catch (error) {
        res.status(500).send({
            message: error.message
        });
    }
};

export const ai_controller = {
    post_ai_chatbot,
    get_user_ai_chat
};