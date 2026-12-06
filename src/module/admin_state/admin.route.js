import { Router } from "express";
import { admin_sate } from "./admin.controller.js";

const admin_router = Router();

admin_router.get("/",admin_sate.admin_get_data);


export default admin_router