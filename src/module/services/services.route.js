import { Router } from "express";
import { services_controller } from "./services.controller.js";
import { middleware } from "../../middleware/middleware.js";

const services_router = Router();
services_router.get("/", services_controller.get_services);


export default services_router