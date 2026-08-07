export interface AuthCredentials { email: string; password: string }
export interface CurrentSession { user: { id: string; email: string; [key: string]: unknown }; [key: string]: unknown }
