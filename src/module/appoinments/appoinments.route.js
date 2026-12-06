import { Router } from "express";
import { appoinments_controller } from "./appoinments.controller.js";
import { middleware } from "../../middleware/middleware.js";

const appoinments_router = Router();
appoinments_router.post("/", middleware.verifyFirebaseToken, appoinments_controller.create_appoinment);
appoinments_router.get("/", middleware.verifyFirebaseToken, appoinments_controller.get_all_appoinments);
appoinments_router.get("/:email", middleware.verifyFirebaseToken, appoinments_controller.get_single_appoinments);
appoinments_router.patch("/:id", middleware.verifyFirebaseToken, appoinments_controller.approve_appoinment);
appoinments_router.delete("/:id", middleware.verifyFirebaseToken, appoinments_controller.delete_appoinment);



export default appoinments_router;