import { MEDIA_PROCESSING_BASE_URL } from "../config/config.js";
import axios from "axios";
import {ErrorHandlers} from "../helpers/errorHandlers.js";



const instance = axios.create({
    baseURL: MEDIA_PROCESSING_BASE_URL,
});

instance.interceptors.response.use(function (response) {
    return response;
}, function (error) {

    return Promise.reject(new ErrorHandlers().ValidationError(
        error?.response?.data?.message
        || error?.response?.data?.msg
        || error?.response?.data?.responseMessage
    ));
});

export default instance
