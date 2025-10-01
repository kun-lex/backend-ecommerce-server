import request from "supertest";
import { app } from "../../../server";

describe("Workload API", () => {
  it("should return ok on /health-check", async () => {
    const res = await request(app).get("/health-check");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("status", "ok");
    expect(res.body).toHaveProperty("uptime");
  });

  it("should record a workload", async () => {
    const payload = {
      userId: "user123",
      requestType: "GET_PRODUCTS",
      dataSize: 150,
    };

    const res = await request(app).post("/api/v1/workloads").send(payload);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId: payload.userId,
      requestType: payload.requestType,
      dataSize: payload.dataSize,
    });
    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("timestamp");
  });

  it("should return workload stats", async () => {
    const res = await request(app).get("/api/v1/workloads/stats");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("totalRequests");
    expect(res.body).toHaveProperty("totalData");
    expect(res.body).toHaveProperty("avgDataPerRequest");
  });
});
