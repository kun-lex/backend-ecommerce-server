import { Request, Response } from "express";
import * as workloadService from "./workloadServices";
import { WorkloadSchema } from "./workloadModel";

export const recordWorkload = async (req: Request, res: Response) => {
  try {
    const parsed = WorkloadSchema.parse(req.body); // validate with Zod
    const workload = await workloadService.addWorkload(parsed);
    res.status(201).json(workload);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
};

export const getWorkloadStats = async (_req: Request, res: Response) => {
  try {
    const stats = await workloadService.calculateStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
};
