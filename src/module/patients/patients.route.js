import { Router } from "express";
import { middleware } from "../../middleware/middleware.js";
import { patient_controller } from "./patients.controller.js";

const patients_router = Router();

patients_router.get("/",middleware.verifyFirebaseToken, patient_controller.get_patients);

export default patients_router