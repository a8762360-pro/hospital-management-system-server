import 'dotenv/config';
import { GoogleGenAI } from "@google/genai";
import { ai_chatbot_collection, appointmentCollection } from "../../db/db.js";

const post_ai_chatbot = async (req, res) => {
    try {
        // console.log("ai body", req.body)
        // console.log("ai call");
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return res.status(500).send({ message: "GEMINI_API_KEY is missing in .env" });
        }

        const genAI = new GoogleGenAI({ apiKey });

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

        // ৩. Gemini 3.5 Flash-Lite মডেল কল করা
        const result = await genAI.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            config: {
                systemInstruction: systemPrompt,
            },
            contents: message,
        });

        const responseText = result.text;

        const ai_chat_id = req.body.chat_id;
        if (ai_chat_id) {
            await ai_chatbot_collection.updateOne(
                { chat_id: ai_chat_id },
                {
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
                }
            );
        };


        console.log()


        res.send({ reply: responseText });
    } catch (error) {
        console.error("Gemini API Error:", error);
        res.status(500).send({ message: "Failed to fetch response from AI", error: error.message });
    }
};



const get_user_ai_chat = async (req,res) =>{
    try {
        const id = req.params.id;
        console.log("id", id)
        const result = await ai_chatbot_collection.findOne({chat_id: id});
        console.log("all chat data", result)
        res.status(200).send({
            success: true,
            message: "ai chat dat retrive",
            data: result
        })
    } catch (error) {
        res.status(500).send({
            message: error.message
        })
    }
}

export const ai_controller = {
    post_ai_chatbot,
    get_user_ai_chat
};