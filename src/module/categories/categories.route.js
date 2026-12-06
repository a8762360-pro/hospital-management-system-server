import { Router } from "express";
import { categories_controller } from "./categories.controller.js";

const categories_router = Router();

categories_router.get("/",categories_controller.get_categories);

export default categories_router;