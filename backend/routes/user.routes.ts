import { Router } from "express";
import {
  getUserAnalytics,
  getTelemetryAnalytics,
} from "../controller/user.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// All user routes require authentication
router.use(authenticate);

// GET /api/users/analytics — lifetime stats for the dashboard
router.get("/analytics", getUserAnalytics);

// GET /api/users/analytics/telemetry — comprehensive AI performance and cost
router.get("/analytics/telemetry", getTelemetryAnalytics);

export default router;
