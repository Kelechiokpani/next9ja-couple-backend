export interface IStaffResponse {
    email: string,
    phoneNumber: string,
    username: string,
    role: "user" | "staff" | "admin",
    phoneVerified: boolean,
    isActive: boolean
}

export interface ILoginResponse {
    message: string,
    error: boolean,
    accessToken?: string,
    stage?: string,
    userId?: string
    username?: string,
}