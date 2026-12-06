import "dotenv/config";
import express from "express";
import cors from "cors";
import admin from "firebase-admin";
import serviceAccount from "../hospitaladmin.json" with { type: "json" };
import userRoute from "./module/users/user.routes.js";
import doctorRequestRout from "./module/doctorRequest/doctorReq.route.js";
import doctot_router from "./module/doctors/doctor.route.js";
import services_router from "./module/services/services.route.js";
import appoinments_router from "./module/appoinments/appoinments.route.js";
import message_router from "./module/message/message.route.js";
import admin_router from "./module/admin_state/admin.route.js";
import news_router from "./module/news/news.route.js";
import patients_router from "./module/patients/patients.route.js";
import categories_router from "./module/categories/categories.route.js";
import ai_router from "./module/AIChatbot/ai_chatbot.route.js";

const app = express();

app.use(express.json());
app.use(cors());
app.use(express.urlencoded({ extended: true }));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

app.use("/users", userRoute);
app.use("/doctorSignupRequest", doctorRequestRout);
app.use("/doctors", doctot_router);
app.use("/news", news_router);
app.use("/services", services_router);
app.use("/appoinments", appoinments_router);
app.use("/messages", message_router);
app.use("/admin-stats", admin_router);
app.use("/patients", patients_router);
app.use("/categories", categories_router);
app.use("/api/chat", ai_router);

app.get("/", (req, res) => {
    res.json({
        "server is run": true,
    });
});

export default app;