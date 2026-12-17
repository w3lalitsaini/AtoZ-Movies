import { Router } from "express";
import {
  getMovieBySlug,
  getSearchSuggestions,
  listMovies,
} from "../controllers/movie.controller.js";

const router = Router();

router.get("/", listMovies);
router.get("/suggestions", getSearchSuggestions);
router.get("/:slug", getMovieBySlug);

export default router;
