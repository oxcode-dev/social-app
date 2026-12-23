import z from "zod";

export const userDetailsSchema = z.object({
    first_name: z.string().min(2, { message: "First name must be at least 2 characters long" }),
    last_name: z.string().min(2, { message: "Last name must be at least 2 characters long" }),
    username: z.string().min(2, { message: "Username must be at least 2 characters long" }),
    bio: z.string().optional(),
    email: z.string().email({ message: "Invalid email address" }).trim().toLowerCase(),
    isPrivate: z.boolean().optional(),
})

export const changePasswordSchema = z.object({
    current_password: z.string().min(1, "Current password is required"),
    password: z.string().min(6, "Password must be at least 6 characters")
        .regex(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/,
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
        )
,
    confirm_password: z.string().min(6, "Confirm password must be at least 6 characters")
}).refine((data) => data.password === data.confirm_password, {
    message: "Passwords don't match", path: ["confirm_password"]
})