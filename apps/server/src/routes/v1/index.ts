import express from "express";
import type { Router } from "express";
import authRoutes from "./auth.routes";

const router: Router = express.Router();

router.use(authRoutes);

export default router;
