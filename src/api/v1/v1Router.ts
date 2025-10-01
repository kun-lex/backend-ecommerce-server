import express, { Router } from "express";
import { workloadRouter } from "./workLoad/workloadRoute";

export const v1Router: Router = express.Router();

v1Router.use("/workloads", workloadRouter);
