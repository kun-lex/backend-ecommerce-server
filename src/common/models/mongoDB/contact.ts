import { Schema, model } from 'mongoose'

const contactSchema = new Schema({
    firstName: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100,
    },
    lastName: {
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
    message: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 1000,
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
export const contactModel = model('Contact', contactSchema);

export const createContact = async (contactData: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    message: string;
}) => {
    const contact = new contactModel(contactData);
    return await contact.save();
}
export const getContactById = async (id: string) => {
    return await contactModel.findById(id).exec();
}

export const getAllContacts = async (query: Record<string, any>, page: number = 1, limit: number = 10) => {
    const skip = (page - 1) * limit;
    return await contactModel.find(query).skip(skip).limit(limit).exec();
}
export const getAllContactsWithSort = async (
    query: Record<string, any>,
    page: number = 1,
    limit: number = 10,
    sort: Record<string, 1 | -1> = { createdAt: -1 }
) => {
    const skip = (page - 1) * limit;
    return await contactModel
        .find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec();
};