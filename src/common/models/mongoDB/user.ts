import { UserRolesTypes, UserSessionTypes, UserTypes } from '@/common/types/user'
import { Schema, model } from 'mongoose'

const userSchema = new Schema(
    {
        email: {
            type: String,
            unique: true
        },
        userId: {
            type: String,
            unique: true,
            required: false
        },
        name: String,
        phone: String,
        role: String,
        address: String,
        profilePicture: String,
        ABN: String,
        password: String,
        isEmailVerified: Boolean,
        isUserVerified: Boolean,
        disabled: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
        approvalStatus: {
            type: String,
            enum: ['Pending', 'Approved', 'Rejected'],
            default: 'Pending',
            required: function (this: any) {
                return this?.role === 'Agent';
            }
        }
    }
)

export const userModel = model('User', userSchema)

export const findUser = async (email: string) => {
    return await userModel.findOne({
        email
    }) as UserTypes & { __v: number } | undefined
}

export const findUserByUserId = async (userId: string) => {
    return await userModel.findById(userId) as UserTypes & { __v: number } | null;
}

export const getAllUsers = async (page: number = 1, limit?: number) => {
    const excludeFields = '-password -__v';

    if (limit) {
        // Paginated query
        const skip = (page - 1) * limit;
        const [users, total] = await Promise.all([
            userModel.find({}, excludeFields).sort({ createdAt: -1 }).skip(skip).limit(limit),
            userModel.countDocuments()
        ]);

        return {
            users,
            total,
            page,
            pages: Math.ceil(total / limit)
        };
    } else {
        // Get all users without pagination
        const [users, total] = await Promise.all([
            userModel.find({}, excludeFields).sort({ createdAt: -1 }),
            userModel.countDocuments()
        ]);

        return {
            users,
            total,
            page: 1,
            pages: 1
        };
    }
};


export const isUserExist = async (email: string) => {
    const user = await userModel.findOne({ email, role: { $in: ['User', 'Agent', 'Admin', 'SuperAdmin'] } }, 'name');
    return user ? user : null;
}

export async function updateUserPassword(email: string, newPassword: string) {
    await userModel.updateOne(
        { email: email },
        { $set: { password: newPassword } }
    );
}

export const createUser = async (
    data: Omit<UserTypes, 'createdAt' | '_id' | 'userId' | 'disabled'>
) => {
    const userCount = await userModel.countDocuments({ userId: { $regex: /^IAMI/ } });
    let newUserId = userCount + 1;
    let userExisted = true;
    let retry = 0;
    let lastError: any = null;

    while (userExisted && retry < 20) {
        try {
            const id = data.isUserVerified
                ? `IAMI${String(newUserId).padStart(4, '0')}`
                : `Agent${String(newUserId)}`;
            userExisted = false;

            const userPayload = {
                ...data,
                userId: id,
                ...(data.role === 'Agent' && { approvalStatus: 'Pending' })
            };

            return await userModel.create(userPayload);
        } catch (error) {
            lastError = error;
            if ((error as { code: number }).code === 11000) {
                userExisted = true;
                newUserId += 1;
            }
            retry += 1;
        }
    }

    // If we reach here, user creation failed
    throw new Error(`Failed to create user after ${retry} attempts. Last error: ${lastError?.message || 'Unknown error'}`);
};


export const getUserByRole = async (role: Omit<UserRolesTypes, 'SuperAdmin'>, page: number, limit: number = 10) => {
    const skip = (page - 1) * limit;
    const excludeField = role !== 'Agent' ? '-password -role -isEmailVerified -isUserVerified -__v -_id' : '-password -role -isEmailVerified -__v -_id';
    const users = await userModel.find({ role: role }, excludeField).sort({ isUserVerified: 1, createdAt: -1 }).skip(skip).limit(limit);

    return users;

}

export const getUserByRoleFilterUsingEmail = async (role: Omit<UserRolesTypes, 'SuperAdmin'>, email: string) => {
    const excludeField = role !== 'Agent' ? '-password -role -isEmailVerified -isUserVerified -__v -_id' : '-password -role -isEmailVerified -__v -_id';
    const users = await userModel.findOne({ role: role, email: email }, excludeField);
    return users;
}

export const getAllAgents = async (page: number = 1, limit: number = 50) => {
    const skip = (page - 1) * limit;
    const excludeFields = '-password -__v';

    const [agents, total] = await Promise.all([
        userModel.find({ role: 'Agent' }, excludeFields).sort({ createdAt: -1 }).skip(skip).limit(limit),
        userModel.countDocuments({ role: 'Agent' })
    ]);

    return {
        agents,
        total,
        page,
        pages: Math.ceil(total / limit)
    };
};
// Get agent by ID
export const getAgentById = async (agentId: string) => {
    const excludeFields = '-password -__v';

    const agent = await userModel.findOne(
        { _id: agentId, role: 'Agent' },
        excludeFields
    );

    if (!agent) {
        throw new Error('Agent not found');
    }

    return agent;
};

// Update agent profile
export const updateAgentProfile = async (agentId: string, updateData: any) => {
    const excludeFields = '-password -__v';

    // Remove fields that shouldn't be updated directly
    const { password, role, _id, __v, createdAt, ...allowedUpdates } = updateData;

    const updatedAgent = await userModel.findOneAndUpdate(
        { _id: agentId, role: 'Agent' },
        {
            ...allowedUpdates,
            updatedAt: new Date()
        },
        {
            new: true, // Return updated document
            runValidators: true, // Run schema validators
            select: excludeFields
        }
    );

    if (!updatedAgent) {
        throw new Error('Agent not found or update failed');
    }

    return updatedAgent;
};

// Function to update user status (common use case)
export const updateAgentStatus = async (
    email: string,
    status: {
        disabled?: boolean;
        approvalStatus?: 'Pending' | 'Approved' | 'Rejected';
    }
) => {
    const normalizedStatus = {
        ...status,
        approvalStatus: status.approvalStatus?.toLowerCase() as 'pending' | 'approved' | 'rejected' | undefined
    };
    return await updateUser(email, normalizedStatus);
};

// Add this function to your existing user functions
export const updateUser = async (
    identifier: string, // Can be email or userId
    updateData: Partial<Omit<UserTypes, '_id' | 'createdAt' | 'userId'>>,
    identifierType: 'email' | 'userId' = 'email'
) => {
    try {
        // Build the query based on identifier type
        const query = identifierType === 'email'
            ? { email: identifier }
            : { userId: identifier };

        // Remove any undefined or null values from updateData
        const cleanUpdateData = Object.entries(updateData).reduce((acc, [key, value]) => {
            if (value !== undefined && value !== null) {
                acc[key] = value;
            }
            return acc;
        }, {} as any);

        // If updating role to Agent, ensure approvalStatus is set
        if (cleanUpdateData.role === 'Agent' && !cleanUpdateData.approvalStatus) {
            cleanUpdateData.approvalStatus = 'pending';
        }

        // Update the user and return the updated document
        const updatedUser = await userModel.findOneAndUpdate(
            query,
            { $set: cleanUpdateData },
            {
                new: true, // Return the updated document
                runValidators: true, // Run schema validations
                select: '-password -__v' // Exclude sensitive fields
            }
        );

        return updatedUser;
    } catch (error) {
        if ((error as { code: number }).code === 11000) {
            throw new Error('Email already exists');
        }
        throw error;
    }
};

// Alternative function for updating specific user by ID
export const updateUserById = async (
    userId: string,
    updateData: Partial<Omit<UserTypes, '_id' | 'createdAt' | 'userId'>>
) => {
    return await updateUser(userId, updateData, 'userId');
};

// Function to update user status (common use case)
export const updateUserStatus = async (
    email: string,
    status: {
        isEmailVerified?: boolean;
        isUserVerified?: boolean;
        disabled?: boolean;
        approvalStatus?: 'pending' | 'approved' | 'rejected';
    }
) => {
    return await updateUser(email, status);
};

// Function to update user profile info
export const updateUserProfile = async (
    email: string,
    profileData: {
        name?: string;
        phone?: string;
        address?: string;
        profilePicture?: string;
        ABN?: string;
    }
) => {
    return await updateUser(email, profileData);
};