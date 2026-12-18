import express, { type Express } from "express";
import v1Routes from "./routes/v1";
require("dotenv").config();

import { supabase } from "./config/supabaseClient";
import type { Database } from "@palenque/database-types";

const app: Express = express();

app.use(express.json());

app.use("/api/v1", v1Routes);

export default app;
