import { Router } from "express";
import { doctor_request_controller } from "./doctorReq.controller.js";
import { middleware } from "../../middleware/middleware.js";

const doctorRequestRout = Router();

doctorRequestRout.post("/", doctor_request_controller.postDoctorRuquest)
doctorRequestRout.get("/",middleware.verifyFirebaseToken, doctor_request_controller.getAllDoctorRequest)
doctorRequestRout.get("/:id",middleware.verifyFirebaseToken, doctor_request_controller.getSingleDoctorReq)
doctorRequestRout.patch("/approve/:id",middleware.verifyFirebaseToken, doctor_request_controller.approveDoctorRequest)
doctorRequestRout.delete("/reject/:id",middleware.verifyFirebaseToken, doctor_request_controller.deleteDoctorRequest)
doctorRequestRout.patch("/:id",middleware.verifyFirebaseToken, doctor_request_controller.doctorStatusUpdate)

export default doctorRequestRout;