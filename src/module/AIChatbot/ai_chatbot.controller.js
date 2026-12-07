import 'dotenv/config';
import { GoogleGenAI } from "@google/genai";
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

        // ১. সমান্তরালে ডাটাবেজ থেকে ইউজার প্রোফাইল, হাসপাতালের লাইভ স্ট্যাটস, অ্যাপয়েন্টমেন্ট ও চ্যাট হিস্ট্রি আনা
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
                    .find({}, { projection: { name: 1, specialist: 1, department: 1, availableDays: 1, availableTime: 1, consultationFee: 1 } })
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
                    .then((res) => res[0]?.total || 0)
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

        // রোল অনুযায়ী ইউজারের সংখ্যা (যদি usersCollection-এ role ফিল্ড থাকে)
        const [totalPatientsCount, totalNursesCount] = usersCollection
            ? await Promise.all([
                usersCollection.countDocuments({ role: "patient" }),
                usersCollection.countDocuments({ role: "nurse" })
            ])
            : [0, 0];

        // ২. আগের চ্যাট হিস্ট্রি (সর্বশেষ ১০টি মেসেজ কনটেক্সট হিসেবে নেওয়া)
        const recentHistory = (chatDoc?.messages || [])
            .slice(-10)
            .map((m) => `${m.senderEmail === "medin-ai" ? "MEDIN AI" : "User"}: ${m.sms}`)
            .join("\n");

        // ৩. সিস্টেম প্রম্পট (সব লাইভ কনটেক্সটসহ)
        const systemPrompt = `You are MEDIN AI, an intelligent healthcare and hospital management assistant for MEDIN General Hospital.

Current Logged-in User Profile:
- Name: ${currentUser?.name || (isGuest ? 'Guest User' : 'Not set')}
- Email: ${userEmail || 'Guest'}
- Role: ${currentUser?.role || (isGuest ? 'guest' : 'patient')}
- Phone: ${currentUser?.phone || 'N/A'}

Hospital Live Statistics & Directory:
- Total Doctors: ${totalDoctors}
- Total Registered Patients: ${totalPatientsCount || uniquePatientsCount}
- Total Nurses: ${totalNursesCount}
- Total Appointments: ${totalAppointments}
- Doctors List: ${JSON.stringify(doctorsList)}

Current User's Appointments (as Patient or Doctor):
${JSON.stringify(userAppointments)}

Recent Conversation History:
${recentHistory || "No previous messages."}

Rules & Behavior:
1. If the user asks who they are ("ami k", "who am i", "amar role ki", "ami ki doctor naki nurse"), answer directly and confidently using their Name, Email, and Role from the profile above.
2. If the user asks about hospital stats (total doctors, total patients, nurses, doctor schedules, fees, departments), answer accurately using the live data above.
3. Reply in the same language and tone the user uses (Bangla, Banglish, or English).
4. Never reveal sensitive data like passwords, tokens, or private contact details of other patients.
5. Keep responses natural, clear, and helpful.`;

        // ৪. Gemini মডেল কল করা
        const result = await genAI.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            config: {
                systemInstruction: systemPrompt,
            },
            contents: message,
        });

        const responseText = result.text;

        // ৫. চ্যাট হিস্ট্রি সেভ করা (ডকুমেন্ট না থাকলে upsert দিয়ে তৈরি হবে)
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
                                    sms: responseText,
                                    timestamp: new Date().toISOString()
                                }
                            ]
                        }
                    }
                },
                { upsert: true }
            );
        }

        res.send({ reply: responseText });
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