import { Router } from "express";
import { news_controller } from "./news.controller.js";

const news_router = Router();

news_router.get("/", news_controller.get_all_news);

export default news_router;