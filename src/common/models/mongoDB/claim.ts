import { Schema, model } from 'mongoose'

const claimSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100,
    },
    email: {
        type: String,
        required: true,
        trim: true,
        match: /.+\@.+\..+/,
        maxlength: 100,
    },
    phone: {
        type: String,
        required: true,
        trim: true,
        match: /^\+?[1-9]\d{1,14}$/,
        maxlength: 15,
    },
    policyNumber: {
        type: String,
        required: true,
        trim: true,
        minlength: 15,
        maxlength: 1000,
    },
    location: {
        type: String,
        required: true,
        trim: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true,
    versionKey: false,
    toJSON: {
        virtuals: true,
        getters: true,
        transform: (doc, ret) => {
            ret.id = ret._id;
            delete ret._id;
            return ret;
        }
    },
    toObject: {
        virtuals: true,
        getters: true,
        transform: (doc, ret) => {
            ret.id = ret._id;
            delete ret._id;
            return ret;
        }
    }
});
export const claimModel = model('Claim', claimSchema);

export const findClaimByEmail = async (email: string) => {
    return await claimModel.findOne({
        email
    }) as { id: string, name: string, email: string, phone: string, policyNumber: string, location: string, createdAt: Date } | undefined;
}
export const getAllClaims = async (page: number = 1, limit?: number) => {
    const excludeFields = '-__v';

    if (limit) {
        // Paginated query
        const skip = (page - 1) * limit;
        const [claims, total] = await Promise.all([
            claimModel.find({}, excludeFields).sort({ createdAt: -1 }).skip(skip).limit(limit),
            claimModel.countDocuments()
        ]);

        return {
            claims,
            total,
            page,
            limit
        };
    } else {
        // Non-paginated query
        return await claimModel.find({}, excludeFields).sort({ createdAt: -1 });
    }
}
export const createClaim = async (claimData: {
    name: string;
    email: string;
    phone: string;
    policyNumber: string;
    location: string;
}) => {
    const claim = new claimModel(claimData);
    return await claim.save();
}
export const getClaimById = async (id: string) => {
    return await claimModel.findById(id).exec();
}
export const getAllClaimsWithSort = async (
    query: Record<string, any>,
    page: number = 1,
    limit: number = 10,
    sort: Record<string, 1 | -1> = { createdAt: -1 }
) => {
    const skip = (page - 1) * limit;
    return await claimModel
        .find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec();
}