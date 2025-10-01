import { Router } from "express";
import { recordWorkload, getWorkloadStats } from "./workloadController";

export const workloadRouter: Router = Router();

workloadRouter.post("/", recordWorkload);      // Add workload record
workloadRouter.get("/stats", getWorkloadStats); // Get workload stats
