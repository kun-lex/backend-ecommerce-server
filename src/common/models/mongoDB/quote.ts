import { UserSessionTypes } from '@/common/types/user'
import { Schema, model } from 'mongoose'
import { findUserByUserId } from './user'

interface Quote {
    _id: string;
    meta?: {
        createdAt?: string;
        email?: string;
        role?: string;
        [key: string]: any; // catch-all for other unknown meta fields
    };
    [key: string]: any; // catch-all for other unknown fields
}


// Schemas

const createQuoteDebugSchema = new Schema(
    {}, { strict: false }
)

const policiesSchema = new Schema(
    {}, { strict: false }
)

const createQuoteResponseDebugSchema = new Schema(
    {}, { strict: false }
)

const periodPaymentSchema = new Schema(
    {}, { strict: false }
)

// Models

export const createQuoteDebugModel = model('CreateQuote-Debug', createQuoteDebugSchema)
const createQuoteResponseDebugModel = model('CreateResponseQuote-Debug', createQuoteResponseDebugSchema)
export const policiesModel = model('Policies', policiesSchema)
const periodPaymentModel = model('PeriodPayment', periodPaymentSchema)

// Function 

export const createQuoteDebug = async (data: Object) => {
    return await createQuoteDebugModel.create(data)
}

export const createQuoteResponseDebugModelQuote = async (data: Object) => {
    const createdQuote = await createQuoteResponseDebugModel.create(data)
    return createdQuote._id
}

export const policies = async (data: Object) => {
    const createdQuote = await policiesModel.create(data)
    return createdQuote._id
}

export const policiesGet = async (id: string, email: string) => {
    return await policiesModel.findOne({ _id: id, "meta.email": email }) as {
        _id: string,
        meta: Object,
        data: Object,
        status: Object
    };
}

export const policiesGetAll = async () => {
    return await policiesModel.find()
        .sort({ "meta.createdAt": -1 })
        .lean() as unknown as {
            _id: string,
            meta: Object,
            data: Object,
            status: Object
        }[];
}

export const getAgentPolicies = async (userId: string, page: number = 1, limit: number = 10) => {
    const skip = (page - 1) * limit;

    const user = await findUserByUserId(userId);
    if (!user || user.role !== "Agent") {
        throw new Error("User is not an agent or not found");
    }

    return await policiesModel.find({
        "meta.email": user.email
    })
        .sort({ "meta.createdAt": -1 })
        .skip(skip)
        .limit(limit)
        .lean();
}

export const policiesDelete = async (id: string, email: string) => {
    return await policiesModel.deleteOne({ _id: id, "meta.email": email })
}

export const policiesUpdateCreateQuote = async (id: string, data: {
    data: Object,
    status: Object[]
}) => {
    const { "form-id": _, ...filteredData } = data.data as any;

    return await policiesModel.updateOne({ _id: id }, {
        $set: {
            "data": filteredData,
            "status": data.status,
            "meta.createdAt": new Date()
        }
    })
}

export const policiesUpdateBlockQuote = async (id: string, summary: Object, blockquote: Object, status: Object[]) => {
    return await policiesModel.updateOne({ _id: id }, {
        $set: {
            "data.premium-summary": summary,
            "data.block-quote": blockquote,
            "status": status
        }
    })
}

export const policiesUpdateFullQuote = async (id: string, quote: Object) => {
    return await policiesModel.updateOne({ _id: id }, {
        $set: {
            "data.quote-summary": quote,
            "status.3.status": "completed",
            "payment": true,
        }
    })
}

export const quotedData = async (page: number, limit: number = 10, query: Object, search?: string) => {
    const skip = (page - 1) * limit;

    // Base aggregation pipeline
    const pipeline: any[] = [
        { $match: query },
        { $sort: { "meta.createdAt": -1 } },
        { $skip: skip },
        { $limit: limit },
        {
            $project: {
                CreatedAt: "$meta.createdAt",
                BusinessName: "$data.create-quote.BusinessName",
                EffectiveDate: "$data.create-quote.EffectiveDate",
                QuoteNo: "$data.create-quote.CarrierQuoteNumber",
                ReferenceNo: "$data.create-quote.CarrierReferenceNumber",
                TransactionType: {
                    $cond: [
                        { $eq: ["$data.create-quote.IsRenewable", "Y"] },
                        "New Business",
                        "Renewal"
                    ]
                },
                PolicyStatus: {
                    $switch: {
                        branches: [
                            { case: { $eq: ["$data.create-quote.ProposalStatus", "1"] }, then: "Entry" },
                            { case: { $eq: ["$data.create-quote.ProposalStatus", "2"] }, then: "Bound" },
                            { case: { $eq: ["$data.create-quote.ProposalStatus", "3"] }, then: "Issued" },
                            { case: { $eq: ["$data.create-quote.ProposalStatus", "4"] }, then: "Rejected" },
                        ],
                        default: "Underwriting"
                    }
                },
                Coverages: "$data.coverage-selection.Coverages"
            }
        }
    ];

    // Add search condition if search term is provided
    if (search) {
        const searchRegex = new RegExp(search, 'i'); // Case-insensitive regex

        // Insert $match stage after the initial query match but before sorting
        pipeline.splice(1, 0, {
            $match: {
                $or: [
                    { "data.create-quote.BusinessName": { $regex: searchRegex } },
                    { "data.create-quote.CarrierQuoteNumber": { $regex: searchRegex } },
                    { "data.create-quote.CarrierReferenceNumber": { $regex: searchRegex } },
                    { "meta.createdAt": { $regex: searchRegex } }, // If createdAt is a string
                    { "data.create-quote.EffectiveDate": { $regex: searchRegex } } // If EffectiveDate is a string
                ]
            }
        });
    }

    return await policiesModel.aggregate(pipeline);
};


export const blockedData = async (page: number, limit: number = 10, query: Object, search?: string) => {
    const skip = (page - 1) * limit;

    // Base aggregation pipeline
    const pipeline: any[] = [
        { $match: query },
        { $sort: { "meta.createdAt": -1 } },
        { $skip: skip },
        { $limit: limit },
        {
            $project: {
                CreatedAt: "$meta.createdAt",
                BusinessName: "$data.block-quote.BusinessName",
                EffectiveDate: "$data.block-quote.EffectiveDate",
                QuoteNo: "$data.block-quote.CarrierQuoteNumber",
                ReferenceNo: "$data.block-quote.CarrierReferenceNumber",
                TransactionType: {
                    $cond: [
                        { $eq: ["$data.block-quote.IsRenewable", "Y"] },
                        "New Business",
                        "Renewal"
                    ]
                },
                PolicyStatus: {
                    $switch: {
                        branches: [
                            { case: { $eq: ["$data.block-quote.ProposalStatus", "1"] }, then: "Entry" },
                            { case: { $eq: ["$data.block-quote.ProposalStatus", "2"] }, then: "Bound" },
                            { case: { $eq: ["$data.block-quote.ProposalStatus", "3"] }, then: "Issued" },
                            { case: { $eq: ["$data.block-quote.ProposalStatus", "4"] }, then: "Rejected" }
                        ],
                        default: "Underwriting"
                    }
                },
                Coverages: "$data.coverage-selection.Coverages",
                ProposalNo: "$data.block-quote.ProposalNo"
            }
        }
    ];

    // Add search condition if search term is provided
    if (search) {
        const searchRegex = new RegExp(search, 'i');
        pipeline.splice(1, 0, {
            $match: {
                $or: [
                    { "data.block-quote.BusinessName": { $regex: searchRegex } },
                    { "data.block-quote.CarrierQuoteNumber": { $regex: searchRegex } },
                    { "data.block-quote.CarrierReferenceNumber": { $regex: searchRegex } },
                    { "data.block-quote.EffectiveDate": { $regex: searchRegex } }
                ]
            }
        });
    }

    return await policiesModel.aggregate(pipeline);
};

export const issuedData = async (page: number, limit: number = 10, query: Object, search?: string) => {
    const skip = (page - 1) * limit;

    // Base aggregation pipeline
    const pipeline: any[] = [
        { $match: query },
        { $sort: { "meta.createdAt": -1 } },
        { $skip: skip },
        { $limit: limit },
        {
            $project: {
                ProposalNo: "$data.block-quote.ProposalNo",
                CreatedAt: "$meta.createdAt",
                BusinessName: "$data.quote-summary.BusinessName",
                EffectiveDate: "$data.quote-summary.EffectiveDate",
                ExpiryDate: "$data.quote-summary.ExpiryDate",
                ReferenceNo: "$data.quote-summary.CarrierReferenceNumber",
                TransactionType: {
                    $cond: {
                        if: { $eq: ["$data.quote-summary.IsRenewable", "Y"] },
                        then: "New Business",
                        else: "Renewal"
                    }
                },
                PolicyStatus: {
                    $cond: {
                        if: { $eq: ["$data.quote-summary.PolicyStatus", 1] },
                        then: "Not Issued",
                        else: {
                            $cond: {
                                if: { $eq: ["$data.quote-summary.PolicyStatus", 2] },
                                then: "Issued",
                                else: "Cancelled"
                            }
                        }
                    }
                },
                Coverages: "$data.coverage-selection.Coverages",
                PolicyNo: "$data.quote-summary.PolicyNo",
                NetPremium: "$data.quote-summary.DuePremium",
                NetCommission: {
                    $add: [
                        { $ifNull: [{ $toDouble: "$data.quote-summary.BrokerFee" }, 0] },
                        { $ifNull: [{ $toDouble: "$data.quote-summary.GSTBrokerFee" }, 0] }
                    ]
                },
            }
        }
    ];

    if (search) {
        const searchRegex = new RegExp(search, 'i');
        pipeline.splice(1, 0, {
            $match: {
                $or: [
                    { "data.quote-summary.BusinessName": { $regex: searchRegex } },
                    { "data.quote-summary.CarrierReferenceNumber": { $regex: searchRegex } },
                    { "data.quote-summary.PolicyNo": { $regex: searchRegex } },
                    { "data.quote-summary.EffectiveDate": { $regex: searchRegex } },
                    { "data.quote-summary.ExpiryDate": { $regex: searchRegex } }
                ]
            }
        });
    }

    return await policiesModel.aggregate(pipeline);
};

// declinedData function is already correct - no changes needed
export const declinedData = async (
    page: number,
    limit: number = 10,
    search: string = '',
    userEmail?: string
) => {
    const skip = (page - 1) * limit;

    // Build base query
    const baseQuery: {
        "meta.errorResponse.CloverErrorResponse.statusCode": string;
        "meta.email"?: string;
    } = {
        "meta.errorResponse.CloverErrorResponse.statusCode": "declined"
    };

    // Add user email if provided
    if (userEmail) {
        baseQuery["meta.email"] = userEmail;
    }

    // Add search if provided
    const query = buildSearchQuery(search, baseQuery);

    return await createQuoteDebugModel.find(query)
        .sort({ "meta.createdAt": -1 })
        .skip(skip)
        .limit(limit)
        .lean();
};

export const getQuotes = async (
): Promise<Quote[]> => {
    return await createQuoteDebugModel.find()
        .sort({ "meta.createdAt": -1 })
        .lean() as Quote[];
};

// Helper function to build search query
const buildSearchQuery = (search: string, baseQuery: any = {}) => {
    if (!search) return baseQuery;

    return {
        ...baseQuery,
        $or: [
            { "meta.firstName": { $regex: search, $options: 'i' } },
            { "meta.lastName": { $regex: search, $options: 'i' } },
            { "meta.email": { $regex: search, $options: 'i' } },
            // Add any other fields you want to search on
            { BusinessName: { $regex: search, $options: 'i' } }
        ]
    };
};



export const periodPayment = async (data: Object) => {
    const createdQuote = await periodPaymentModel.create(data)
    return createdQuote._id
}


// ...existing code...

export const filterPoliciesQuery = async (
    queryObject: Object,
    type: "quoted" | "blocked" | "issued" | "declined",
    filters: {
        name?: string,
        num?: string,
        effectiveAt?: string,
        createdAt?: string,
    } = {}
) => {

    const query: any = queryObject;

    if (type === 'quoted') {

        if (filters.name) {
            query["data.create-quote.BusinessName"] = {
                $regex: filters.name,
                $options: 'i'
            };
        }

        if (filters.num) {
            query["data.create-quote.CarrierQuoteNumber"] = {
                $regex: filters.num,
                $options: 'i'
            };
        }

        if (filters.effectiveAt) {

            query["data.create-quote.EffectiveDate"] = {
                $eq: filters.effectiveAt,
            };

        }

    }


    if (type === 'blocked') {

        if (filters.name) {
            query["data.block-quote.BusinessName"] = {
                $regex: filters.name,
                $options: 'i'
            };
        }

        if (filters.num) {
            query["data.block-quote.CarrierQuoteNumber"] = {
                $regex: filters.num,
                $options: 'i'
            };
        }

        if (filters.effectiveAt) {

            query["data.block-quote.EffectiveDate"] = {
                $eq: filters.effectiveAt,
            };

        }

    }


    if (type === 'issued') {

        if (filters.name) {
            query["data.quote-summary.BusinessName"] = {
                $regex: filters.name,
                $options: 'i'
            };
        }

        if (filters.num) {
            query["data.quote-summary.PolicyNo"] = {
                $regex: filters.num,
                $options: 'i'
            };
        }

        if (filters.effectiveAt) {

            query["data.quote-summary.EffectiveDate"] = {
                $eq: filters.effectiveAt,
            };

        }

    }


    if (type === 'declined') {

        if (filters.name) {
            query["data.declined-quote.BusinessName"] = {
                $regex: filters.name,
                $options: 'i'
            };
        }

        if (filters.num) {
            query["data.declined-quote.CarrierQuoteNumber"] = {
                $regex: filters.num,
                $options: 'i'
            };
        }

        if (filters.effectiveAt) {

            query["data.declined-quote.EffectiveDate"] = {
                $eq: filters.effectiveAt,
            };

        }

    }



    if (filters.createdAt) {

        // Get the start of the day in UTC
        const startDate = new Date(filters.createdAt);
        startDate.setUTCHours(0, 0, 0, 0);

        // Get the start of the next day in UTC
        const endDate = new Date(startDate);
        endDate.setUTCDate(endDate.getUTCDate() + 1);

        // Use range query with $gte and $lt (not $lte)
        query["meta.createdAt"] = {
            $gte: startDate,
            $lt: endDate
        };

    }

    return query;

}