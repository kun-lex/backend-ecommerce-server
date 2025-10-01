import mongoose, { Schema, Document } from "mongoose";
import { z } from "zod";

// Zod schema for validation + OpenAPI
export const WorkloadSchema = z.object({
  userId: z.string(),
  requestType: z.string(),
  dataSize: z.number().nonnegative(),
  timestamp: z.string().datetime()
});

// TypeScript type (from Zod)
export type WorkloadInput = z.infer<typeof WorkloadSchema>;

// Mongoose document interface
export interface WorkloadDocument extends Document {
  userId: string;
  requestType: string;
  dataSize: number;
  timestamp: Date;
}

const workloadSchema = new Schema<WorkloadDocument>({
  userId: { type: String, required: true },
  requestType: { type: String, required: true },
  dataSize: { type: Number, required: true },
  timestamp: { type: Date, required: true }
});

export const WorkloadModel = mongoose.model<WorkloadDocument>("Workload", workloadSchema);
