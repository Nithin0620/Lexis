import { Router } from "express";
import {
  startCall,
  joinCall,
  leaveCall,
  endCall,
  getCallDetails,
  saveTranscriptSegment,
  getCallTranscript,
  getCallContext,
  recordAgentTelemetry,
  saveMeetingSummary,
  generateCallSummary,
  getCallHistory,
  getUserTasks,
  toggleTaskStatus,
} from "../controller/call.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// All call routes require authentication
router.use(authenticate);

// Aggregated history and tasks (MUST be before /:id)
router.get("/history", getCallHistory);
router.get("/tasks", getUserTasks);
router.patch("/:callId/tasks/:taskId", toggleTaskStatus);

// Call lifecycle
router.post("/start", startCall);
router.post("/join", joinCall);
router.post("/leave", leaveCall);
router.put("/:id/end", endCall);
router.get("/:id", getCallDetails);

// Transcripts
router.post("/transcript/segment", saveTranscriptSegment);
router.get("/:callId/transcript", getCallTranscript);
router.get("/:callId/context", getCallContext);

// Agent telemetry
router.post("/telemetry", recordAgentTelemetry);

// Meeting Summary Document
router.post("/summary", saveMeetingSummary);
router.post("/:id/generate-summary", generateCallSummary);

export default router;
