import axios, {AxiosResponse, AxiosError}  from 'axios';
import { INFOBIP_APP_KEY, INFOBIP_BASE_URL } from '../config/config.js';



export interface IPostData{
    messages: {
        destinations: {
            to: string;
        }[];
        from: string;
        text: string;
    }[];
};


class SmsService {

    async  send(data: IPostData) {
        const config: Record<string, any> = {
            headers: {
                'Authorization': `App ${INFOBIP_APP_KEY}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        };

        try{
            const res = await axios.post(`${INFOBIP_BASE_URL}/sms/2/text/advanced`, data, config)
            return res
        }catch(error){
            console.log(error, "Error Sending SMS VIA phone")
            return null
        }

    }
}

export default SmsService;
