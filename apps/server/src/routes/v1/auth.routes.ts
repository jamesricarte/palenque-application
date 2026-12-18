import express from "express";
import type { Router } from "express";
import { getAuth } from "../../controllers/v1/auth";

const router: Router = express.Router();

router.get("/auth", getAuth);

export default router;
