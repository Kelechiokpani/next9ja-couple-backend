import DefaultCountries from './defaultData/countries.json' assert {type: 'json'}
import DefaultPermission from "./defaultData/defaultPermission.json" assert {type: "json"}
import defaultAdmin from "./defaultData/admin.json" assert {type: "json"}
import defaultAdminConfig from "./defaultData/liveStreamDomain.json" assert {type: "json"}
import __Account from './models/user.js'
import __Permission from './models/permissions.js'
import __Countries from './models/countries.js'
import generalController from "./helpers/generalController.js";
import {DEFAULT_ADMIN_PASSWORD} from "./config/config.js";
import __AdminConfig from './models/generalAdminConfig.js'
import defaultUsers from './defaultData/appTestAccount.js'

export default class DefaultScripts {
    constructor() {
        this.addDefaultAdmin().catch((error) => console.log("Error Adding Default Admin", error));
        this.addDefaultCountries().catch(() => console.log("Error Adding Default Countries"))
        this.addDefaultPermission().catch((error) => console.log("Error Adding Default Permission", error));
        this.addDefaultLiveDomain().catch((error) => console.log("Error Adding Default Domain", error));
        this.addDefaultTestUsers().catch((error) => console.log("Error Adding Default Test User", error));
    }

    async addDefaultAdmin() {
        const defaultAdminData = await __Account().countDocuments({});
        if (!defaultAdminData) {
            const hashPassword = await new generalController().hashPassword(DEFAULT_ADMIN_PASSWORD as string)
            await __Account().create({...defaultAdmin, password: hashPassword});
            return console.log("Default Admin Added Successfully")
        }
        return console.log("Default Admin Already Added")
    }

    async addDefaultPermission() {
        const serviceProviders = await __Permission().countDocuments();
        if (serviceProviders === 0) {
            await __Permission().create(DefaultPermission);
            console.log("Default Permission Added")
        } else {

            const updates = DefaultPermission.map(({_id, ...data}) => {
                return __Permission().updateOne({_id: _id}, {$set: data}, {upsert: true});
            });
            await Promise.all(updates)
            console.log("Default Permission Updated")
        }

    }

    async addDefaultCountries() {
        const countries = await __Countries.countDocuments();
        if (countries === 0) {
            await __Countries.create(DefaultCountries);
            console.log("Default Countries Added")
        } else {

            const updates = DefaultCountries.map(({_id, ...data}) => {
                return __Countries.updateOne({_id: _id}, {$set: data}, {upsert: true});
            });
            await Promise.all(updates)
            console.log("Default Countries Updated")
        }

    }

    async addDefaultLiveDomain() {
        const config = await __AdminConfig.countDocuments();
        if (config === 0) {
            await __AdminConfig.create(defaultAdminConfig);
            console.log("Default Live Domain Added")
        } else {

            console.log("Default Live Domain Alread Exist")
        }

    }

    async addDefaultTestUsers(): Promise<void> {
        const generalCtrl = new generalController();

        const updates = defaultUsers.map(async({_id, ...data}) => {
            const password = await generalCtrl.hashPassword(data.password);
            return __Account().updateOne({_id: _id}, {$set: {...data, password}}, {upsert: true});
        });
        await Promise.all(updates)

    }

}

