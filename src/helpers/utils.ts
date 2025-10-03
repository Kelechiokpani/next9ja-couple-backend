import {IUser} from "../models/user";
import {ErrorHandlers} from "./errorHandlers.js";

type ApiKeyType = 'public' | 'secret' | 'unknown';
type ApiKeyEnvironment = 'test' | 'production' | 'unknown';

export interface ApiKeyInfo {
	type: ApiKeyType;
	environment: ApiKeyEnvironment;
	value: string;
}

export interface BothApiKeys {
	secretKey: ApiKeyInfo;
}


export const isAuthenticated = (user:IUser,method:string, global?:boolean )=>{

	if(!user) throw new ErrorHandlers().AuthenticationError("Invalid or expired session, kindly login.")

	//superuser access to dashboard
	if(user.role ==='admin') return true;

	//LoggedIn user accessing global route
	if(user.role && global) return true

	//Restricted resources
	if(!global && !user?.permissionGroups?.toString()?.includes(method)) throw new ErrorHandlers().ForbiddenError("You dont have access to this resources");

	return true
}