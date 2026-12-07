import { Router } from "express";
import { doctors_controller } from "./doctores.controller.js";

const doctot_router = Router();
doctot_router.get("/",doctors_controller.get_all_doctors);
doctot_router.get("/:email",doctors_controller.get_single_doctor);


export default doctot_router