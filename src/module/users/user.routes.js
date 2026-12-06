import { Router } from "express";
import { userController } from "./user.controller.js";
import { middleware } from "../../middleware/middleware.js";

const userRoute = Router();
userRoute.post("/", userController.createUser)
userRoute.get("/",middleware.verifyFirebaseToken, userController.getAllUsers)
userRoute.get("/:email", userController.getSingleUser)


export default userRoute;