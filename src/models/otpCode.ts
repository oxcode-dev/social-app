import mongoose, { Schema } from "mongoose";


export interface IOtpCode {
  _id: string;
  email: string;
    code: string;
  expires_at: Date;
}

const otpCodeSchema = new Schema<IOtpCode>({
    email: {
        type: String,
        required: true,
        unique: true,
    },
    code: {
        type: String,
        required: true,
        minlength: 64,
        maxlength: 64,
    },
    expires_at: {
        type: Date,
        required: true,
    },
}, {timestamps: true});

otpCodeSchema.set('toObject', { virtuals: true });
otpCodeSchema.set('toJSON', { virtuals: true });
otpCodeSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export const OtpCode = mongoose.model('social_OtpCode', otpCodeSchema);