import UserDatasource from './datasource.js';
import {isAuthenticated} from '../../helpers/utils.js';
import {IUser} from "../../models/user";
import {Request, Response} from 'express'
import {
  IAccountLogin,
  ICompleteValidation, IResetPValidation,
  IUpdateUserValidation,
  IUserCreationValidation
} from "../../validation.js";
import {ILoginResponse, IStaffResponse} from "./type.js";
import {IInvitedUser} from "../../models/team.js";
import {cookieSettings} from "../../app.js";


export const UserMutation = {
  async userRegistration(__: unknown, {data}: { data: IUserCreationValidation }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<{ message: string, error: boolean, userId: string }> {
    return await new UserDatasource().userRegistration(data);
  },

  async userLogin(__: unknown, {data}: { data: IAccountLogin }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<ILoginResponse> {

    const user = await new UserDatasource().userLogin(data, false)
    const {accessToken, ...rest} = user
    context.res.cookie('n-token', accessToken, cookieSettings)
    return rest
  },


  async verifyLoginOtp(_: unknown, {otp, userId}: { otp: string, userId: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<{ message: string, error: boolean }> {
    return await new UserDatasource().verifyLoginOtp(otp, userId, false);
  },


  async updateUser(__: unknown, {data}: { data: IUpdateUserValidation }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<string> {
    isAuthenticated(context.user, this.updateUser.name, true)
    return await new UserDatasource().updateUser(data);
  },

  async disableOrEnableUser(__: unknown, {userId, isActive}: { userId: string, isActive: boolean }, context: {
    req: Request,
    res: Response,
    user: IUser
  }) {
    isAuthenticated(context.user, this.disableOrEnableUser.name)
    return await new UserDatasource().disableOrEnableUser(userId, isActive);
  },

  async mobileLogin(_: unknown, {otp, userId}: { otp: string, userId: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<{ message: string, accessToken?: string | null, error: boolean, username?: string, userId: string }> {
    return await new UserDatasource().verifyLoginOtp(otp, userId, true);
  },

  async mobilePasswordLogin(_: unknown, {usernameOrPhoneNumber, password}: {
    usernameOrPhoneNumber: string,
    password: string
  }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<{ message: string, error: boolean }> {
    return await new UserDatasource().userLogin({usernameOrPhoneNumber, password}, true);
  },

  async sendInvite(_: unknown, {data}: {
    data: { email: string, role: string, permissionGroups: string[] }
  }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<string> {
    isAuthenticated(context.user, this.sendInvite.name)
    return await new UserDatasource().sendInvite(data, context.user);
  },

  async completeInvite(_: unknown, {data}: { data: ICompleteValidation }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<string> {
    return await new UserDatasource().completeInvite(data);
  },

  async resendInvite(_: unknown, {inviteId}: { inviteId: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<string> {
    isAuthenticated(context.user, this.resendInvite.name)
    return await new UserDatasource().resendInvite(inviteId);
  },

  async logOut(_: unknown, {data}: { data: ICompleteValidation }, context: {
    req: Request,
    res: Response,
    user: IUser
  }) {
    let clearHeader = context.req.headers.authorization = ""
    const clearToken = context.res.clearCookie('n-token', cookieSettings) || clearHeader
    if (clearToken) return "Logout successful"
  },

  async createPermissionGroup(_: unknown, {permissions, title, description}: {
    description: string,
    permissions: string[],
    title: string
  }, context: {
    req: Request,
    res: Response,
    user: IUser
  }) {
    isAuthenticated(context.user, this.createPermissionGroup.name)
    return await new UserDatasource().createPermissionGroup(permissions, title, description);
  },

  async updatePermissionGroup(_: unknown, {permissionGroupId, permissions, description, title}: {
    permissionGroupId: string,
    permissions: string[]
    description: string
    title: string
  }, context: { req: Request, res: Response, user: IUser }) {
    isAuthenticated(context.user, this.updatePermissionGroup.name)
    return await new UserDatasource().updatePermissionGroup(permissionGroupId, permissions, description, title);
  },
  async assignPermissionGroupToUser(_: unknown, {permissionGroupId, userId}: {
    permissionGroupId: string,
    userId: string
  }, context: { req: Request, res: Response, user: IUser }) {
    isAuthenticated(context.user, this.assignPermissionGroupToUser.name)
    return await new UserDatasource().assignPermissionGroupToUser(permissionGroupId, userId);
  },

  async resendOtp(_: unknown, {userId}: { userId: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<{ message: string, error: boolean, time: number }> {
    return await new UserDatasource().resendOtp(userId);
  },
  async resetPassword(_: unknown, {emailOrPhone, channel}: {
    emailOrPhone: string,
    channel: 'phone' | 'email'
  }, context: {
    req: Request,
    res: Response,
    user: IUser
  }) {
    return await new UserDatasource().resetPassword(emailOrPhone, channel);
  },

  async completeResetPassword(_: unknown, {userId, otp, password}: IResetPValidation, context: {
    req: Request,
    res: Response,
    user: IUser
  }) {
    return await new UserDatasource().completeResetPassword(otp, userId, password);
  },

  async updateUserRoleAndPermission(_: unknown, {role, permissions, userId}: {
    role: 'user' | 'admin' | 'housemate' | 'staff',
    permissions: string[],
    userId: string
  }, context: {
    req: Request,
    res: Response,
    user: IUser
  }) {
    isAuthenticated(context.user, this.updateUserRoleAndPermission.name)
    return await new UserDatasource().updateUserRoleAndPermission(role, permissions, userId);
  },

  async deleteUser(_: unknown, {userId}: { userId: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<string> {
    isAuthenticated(context.user, this.deleteUser.name, true)
    return await new UserDatasource().deleteUser(context.user._id as string);
  },

  async CheckPassword2FA(_: unknown, {password}: { password: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<boolean> {
    // isAuthenticated(context.user, this.CheckPassword2FA.name)
    console.log(context.user)
    return await new UserDatasource().CheckPassword2FA(context.user, password);
  },
};

export const UserQuery = {
  async getUserProfile(_: unknown, __: unknown, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<IUser | null> {
    isAuthenticated(context.user, this.getUserProfile.name, true)
    return context.user
  },

  async getPermissionGroupById(_: unknown, {permissionGroupId}: { permissionGroupId: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<any[]> {
    isAuthenticated(context.user, this.getPermissionGroupById.name)
    return await new UserDatasource().getPermissionGroupById(permissionGroupId);
  },

  async getAllPermissionGroups(_: unknown, __: unknown, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<any[]> {
    // isAuthenticated(context.user, this.getAllPermissionGroups.name)
    return await new UserDatasource().getAllPermissionGroups();
  },

  async getAllDefaultPermissions(_: unknown, __: unknown, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<any[]> {
    isAuthenticated(context.user, this.getAllDefaultPermissions.name)
    return await new UserDatasource().getAllDefaultPermissions();
  },
  async getAllStaff(_: unknown, {role}: { role: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<IStaffResponse[]> {
    isAuthenticated(context.user, this.getAllStaff.name)
    return await new UserDatasource().getAllStaff(role);
  },

  async getAllInvitedMember(_: unknown, {role}: { role: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<IInvitedUser[]> {
    isAuthenticated(context.user, this.getAllInvitedMember.name)
    return await new UserDatasource().getAllInvitedMember();
  },

  async getUserById(_: unknown, {userId}: { userId: string }, context: {
    req: Request,
    res: Response,
    user: IUser
  }): Promise<IUser> {
    isAuthenticated(context.user, this.getUserById.name)
    return await new UserDatasource().getUserById(userId);
  },


}
