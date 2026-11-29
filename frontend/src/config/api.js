/**
 * Central API configuration.
 * All frontend files import API_BASE_URL from here.
 * To change the backend URL, update REACT_APP_API_URL in frontend/.env
 */
const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

export default API_BASE_URL;
