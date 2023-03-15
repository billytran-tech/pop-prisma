import { Request } from "express";

/// Extended Request interfact which applied auth middleware
/// has wallet field from authToken
export interface APIRequest extends Request {
    wallet?: string;
}
