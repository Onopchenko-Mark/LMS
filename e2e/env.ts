// The deployment under test: the frontend and the API origins, without a trailing slash.
export const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
export const API_URL = process.env.API_URL || "http://localhost:8080";
