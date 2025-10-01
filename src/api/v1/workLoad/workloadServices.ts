import { WorkloadModel, WorkloadInput } from "./workloadModel";

export const addWorkload = async (data: WorkloadInput) => {
  const workload = new WorkloadModel({
    ...data,
    timestamp: new Date(data.timestamp)
  });
  return await workload.save();
};

export const calculateStats = async () => {
  const totalRequests = await WorkloadModel.countDocuments();

  const aggregation = await WorkloadModel.aggregate([
    {
      $group: {
        _id: null,
        totalData: { $sum: "$dataSize" },
        avgDataPerRequest: { $avg: "$dataSize" }
      }
    }
  ]);

  const result = aggregation[0] || { totalData: 0, avgDataPerRequest: 0 };

  return {
    totalRequests,
    totalData: result.totalData,
    avgDataPerRequest: result.avgDataPerRequest
  };
};
