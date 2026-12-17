import { Router } from "express";
import { listGenresAndCategories } from "../controllers/genre.controller.js";

const router = Router();

router.get("/", listGenresAndCategories);

export default router;
