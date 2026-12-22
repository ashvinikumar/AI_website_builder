import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    credits: { type: Number, default: () => Number(process.env.INITIAL_CREDITS ?? 2) },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return { _id: this._id, name: this.name, email: this.email, credits: this.credits, createdAt: this.createdAt };
};

export default mongoose.models.User || mongoose.model('User', userSchema);
