import { Router } from "express";
import { middleware } from "../../middleware/middleware.js";
import { message_controller } from "./message.controller.js";

const message_router = Router();
message_router.post("/",middleware.verifyFirebaseToken,message_controller.send_message);
message_router.delete("/:id",middleware.verifyFirebaseToken,message_controller.delete_message);
message_router.get("/", middleware.verifyFirebaseToken, message_controller.get_all_message);


export default message_router;