import { Router } from "express";
import { ai_controller } from "./ai_chatbot.controller.js";

const ai_router = Router();

ai_router.post("/", ai_controller.post_ai_chatbot);
ai_router.get("/:id", ai_controller.get_user_ai_chat)

export default ai_router; 
