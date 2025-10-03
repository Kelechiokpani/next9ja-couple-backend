import {
  AccountValidation,
  IAccountLogin, ICompleteValidation,
  IUpdateUserValidation,
  IUserCreationValidation
} from '../../validation.js';
import __User, {IUser} from '../../models/user.js';
import Base from '../../base.js';
import {ErrorHandlers} from '../../helpers/errorHandlers.js';
import __InviteSchema, {IInvitedUser} from "../../models/team.js";
import {FRONTEND_BASE_URL} from "../../config/config.js";
import __Subscription from '../../models/subscription.js'
import mongoose, {ObjectId, PipelineStage, Schema, Types} from "mongoose";
import __PermissionGroup from "../../models/permissionGroup.js";
import __Permission, {IPermission} from "../../models/permissions.js";
import SmsService, {IPostData} from "../../helpers/smsHandler.js";
import {ILoginResponse, IStaffResponse} from "./type.js";
import {OTPRetryParams} from "../../helpers/generalController.js";
import {CountryCode} from "libphonenumber-js";
import __Country from '../../models/countries.js'
import {createPresignedUrl} from "../../api/uploadMiddleware.js";

class UserDatasource extends Base {
  async userRegistration(data: IUserCreationValidation): Promise<{
    message: string,
    error: boolean,
    userId: string
  }> {
    await new AccountValidation().createUser(data);
    const {countryCode, username, phoneNumber, password} = data

    const isUser: IUser | null = await __User().findOne({$or: [{username}, {phoneNumber}]});
    if (isUser?.deleted) throw new ErrorHandlers().ForbiddenError("Account currently been purged, please kindly contact support");
    if (isUser) throw new ErrorHandlers().UserInputError("User already exists");

    const formatedPhoneNumber = this.reformatPhoneNumber(countryCode as CountryCode, phoneNumber)
    const otp = this.generateOTP()

    const otpRetryTime = new Date()
    const otpCreationTime = new Date()

    const getCountry = await __Country.findOne({code: countryCode?.toUpperCase()});

    if (!getCountry) throw new ErrorHandlers().ValidationError("Invalid country code");
    if (!getCountry.isActive) throw new ErrorHandlers().ValidationError("Country not currently supported, please try again later.");

    await this.processSMS([{to: formatedPhoneNumber}], `Use ${otp} to complete your next9ja registration.`);
    const hashPassword: string = await this.hashPassword(password);

    const created: any = await this.handleMongoError(__User().create({
      username,
      phoneNumber,
      password: hashPassword,
      otp,
      otpCreationTime,
      otpRetryTime,
      retries: 1,
      countryId: getCountry?._id as ObjectId,
    }))

    await this.handleMongoError(__Subscription().create({userId: created._id, amount: 0}))
    return {message: 'OTP sent to your phone number', error: false, userId: created._id};
  }


  async userLogin(data: IAccountLogin, isMobile: boolean): Promise<ILoginResponse> {
    await new AccountValidation().userLogin(data);

    const isUser: IUser | null = await __User().findOne({
      $or: [
        {phoneNumber: data.usernameOrPhoneNumber},
        {email: data.usernameOrPhoneNumber},
        {username: data.usernameOrPhoneNumber}
      ]
    }).lean();

    if (!isUser) throw new ErrorHandlers().UserInputError("Invalid login credentials");

    if (!isUser?.isActive) throw new ErrorHandlers().UserInputError("You are disabled, kindly contact support");

    if (isUser.deleted) throw new ErrorHandlers().ForbiddenError("Account currently been purged, kindly contact support")

    const isMatch: boolean = await this.comparePasswords(data.password, isUser.password as string);
    if (!isMatch) throw new ErrorHandlers().UserInputError("Invalid login credentials");

    if (!isUser.phoneVerified) {
      return {
        message: "Kindly use the otp sent to your phone number",
        error: true,
        userId: isUser._id,
        stage: 'otp',
      }
    }

    const {password, ...body} = isUser
    const accessToken: string = await this.generateToken({user: body}, '1hr')

    return {
      message: "Login successful",
      error: false,
      accessToken,
      userId: isUser._id,
      username: isUser.username,
    }
  }

  async userOtpLogin(data: any): Promise<{ message: string, error: boolean, userId: string }> {
    // await new AccountValidation().userLogin(data);
    const isValid = this.isValidPhone(data.phoneNumber);
    if (!isValid) throw new ErrorHandlers().UserInputError("Invalid phone numbers");
    const otp = this.generateOTP()

    const isUser: IUser | null = await __User().findOne({...data, username: data.username.toLocaleLowerCase()});
    if (!isUser) throw new ErrorHandlers().UserInputError("Invalid login credentials");
    isUser.otp = otp
    await isUser.save()

    const otpData: IPostData = {
      messages: [
        {
          destinations: [
            {
              to: data.phoneNumber,
            },
          ],
          from: "Next9ja",
          text: `Your verification code is  ${otp}.`
        },

      ],

    }

    const sent = await new SmsService().send(otpData)
    if (sent !== null) return {message: "Otp sent to your phone number", error: false, userId: isUser._id};
    throw new ErrorHandlers().ValidationError("Unable to process your request");
  }


  async verifyLoginOtp(otp: string, userId: string, isMobile: boolean): Promise<{
    message: string,
    accessToken: string | null,
    error: boolean,
    username?: string
    userId: string
  }> {
    const isUser: IUser | null = await __User().findOne({_id: userId, otp});
    if (!isUser) throw new ErrorHandlers().UserInputError("Invalid credentials");

    if (!isUser.otp || isUser.otp !== otp) throw new ErrorHandlers().UserInputError("Invalid otp");
    const {password, ...body} = isUser
    const accessToken = await this.generateToken({user: body}, "1hr");
    isUser.otp = undefined
    isUser.phoneVerified = true
    await isUser.save()

    return {
      accessToken: isMobile ? accessToken : null,
      userId: isUser._id as string,
      username: isUser.username,
      message: "Verification complete",
      error: false
    }
  }

  async verifyOtp(otp: string, userId: string): Promise<{ message: string, error: boolean }> {
    const isUser: IUser | null = await __User().findOne({_id: userId, otp});
    if (!isUser) throw new ErrorHandlers().UserInputError("Invalid credentials");

    if (!isUser.otp || isUser.otp !== otp) throw new ErrorHandlers().UserInputError("Invalid otp");
    isUser.otp = ""
    isUser.retries = 0
    isUser.phoneVerified = true
    await isUser.save()

    return {message: "Verification complete", error: false}
  }

  async updateUser(data: IUpdateUserValidation): Promise<string> {
    const {userId, ...body} = data
    const updated = await __User().updateOne({_id: userId}, {$set: body});
    if (updated.matchedCount > 0) return "User updated successfully"
    throw new ErrorHandlers().ValidationError("Unable to perform this operation")
  }


  async getUserProfile(user: any): Promise<IUser | null> {
    const pipeline = [
      {
        $match: {
          $or: [
            {phoneNumber: user.username.toLowerCase()},
            {username: user.username.toLowerCase()},
            {email: user.username.toLowerCase()}
          ]
        },
      },
      {
        $lookup: {
          from: 'subscriptions',
          localField: '_id',
          foreignField: 'userId',
          as: 'sub',
        },
      },
      {
        $project: {
          _id: 1,
          username: 1,
          firstName: 1,
          phoneNumber: 1,
          lastName: 1,
          lastLogin: 1,
          permissionGroups: 1,
          phoneVerified: 1,
          isActive: 1,
          profilePix: 1,
          role: 1,
          createdAt: 1,
          updatedAt: 1,
          sub: {$arrayElemAt: ['$sub', 0]},
        },
      },
      {
        $lookup: {
          from: 'permission_groups',
          localField: 'permissionGroups',
          foreignField: '_id',
          as: 'permissionGroups',
        },
      },
      {
        $unwind: {
          preserveNullAndEmptyArrays: true,
          path: '$permissionGroups'
        }
      },
      {
        $lookup: {
          from: 'permissions',
          localField: 'permissionGroups.permissions',
          foreignField: '_id',
          as: 'permissions',
        },
      },
      {
        $group: {
          _id: '$_id',
          userId: {$first: '$userId'},
          username: {$first: '$username'},
          firstName: {$first: '$firstName'},
          phoneNumber: {$first: '$phoneNumber'},
          lastName: {$first: '$lastName'},
          lastLogin: {$first: '$lastLogin'},
          phoneVerified: {$first: '$phoneVerified'},
          isActive: {$first: '$isActive'},
          profilePix: {$first: '$profilePix'},
          role: {$first: '$role'},
          createdAt: {$first: '$createdAt'},
          updatedAt: {$first: '$updatedAt'},
          permissions: {$addToSet: '$permissions.method'},
          sub: {$first: '$sub'}
        },
      },
      {
        $project: {
          _id: 1,
          username: 1,
          firstName: 1,
          phoneNumber: 1,
          lastName: 1,
          lastLogin: 1,
          phoneVerified: 1,
          isActive: 1,
          profilePix: 1,
          role: 1,
          sub: 1,
          createdAt: 1,
          updatedAt: 1,
          permissionGroups: {
            $reduce: {
              input: '$permissions',
              initialValue: [],
              in: {$concatArrays: ['$$value', '$$this']},
            },
          },
        },
      },
    ];

    const [userData]: IUser[] = await __User().aggregate(pipeline).exec()
    if (userData?.profilePix && userData?.profilePix !== "") {
      const userPictureFromAWS: string = await createPresignedUrl(userData.profilePix, '', 6 * 60 * 60)
      userData.profilePix = userPictureFromAWS
    }
    return userData
  }


  async disableOrEnableUser(userId: string, isActive: boolean): Promise<string> {
    const isUpdated: any = await __User().updateOne({_id: userId}, {$set: {isActive}})
    if (isUpdated.matchedCount > 0) {
      return `User ${isActive ? 'enabled ' : 'disabled'} successfully.`
    }
    throw new ErrorHandlers().ValidationError('Unable to perform this operation');
  }


  async completeInvite(data: ICompleteValidation): Promise<string> {
    const {otp, inviteId, password, ...rest} = data

    const isInvited: IInvitedUser | null = await __InviteSchema().findOne({otp: otp, _id: inviteId})
    if (!isInvited) throw new ErrorHandlers().UserInputError("Invalid or expired invitation link")

    const isUserName: IUser | null = await __User().findOne({
      username: rest.username,
      phoneNumber: rest.phoneNumber
    })
    if (isUserName) throw new ErrorHandlers().UserInputError(`"${rest.username}" is already in use.`)

    const isUser: IUser | null = await __User().findOne({phoneNumber: rest.phoneNumber})
    if (isUser) return "On boarded already"
    const hashPassword: string = await this.hashPassword(password)
    await this.handleMongoError(__User().create({
      ...rest,
      role: isInvited.role,
      email: isInvited.email,
      password: hashPassword,
      permissionGroups: isInvited.permissionGroups,
      phoneVerified: true,
    }))

    isInvited.username = rest.username
    isInvited.phoneNumber = rest.phoneNumber
    isInvited.otp = undefined
    isInvited.verified = true
    await isInvited.save()

    return "On boarding complete, kindly login"
  }

  async sendInvite(payload: {
    email: string,
    role: string,
    permissionGroups: string[]
  }, user: IUser): Promise<string> {

    const isUser: IUser | null = await __User().findOne({email: payload.email})
    if (isUser) throw new ErrorHandlers().ValidationError(`${payload.email} already exist.`)

    const isInvited = await __InviteSchema().findOne({email: payload.email})
    if (isInvited) throw new ErrorHandlers().ValidationError("Kindly check your mail, invite already sent.")

    const otp: string = this.generateOTP()
    const created = await this.handleMongoError(__InviteSchema().create({...payload, invitedBy: user._id, otp}))
    const url: string = `${FRONTEND_BASE_URL}/invite/${created._id}?otp=${otp}`
    //Sending Invite message
    const mailPayload = {
      templateSlug: 'invite',
      fields: {
        email: payload.email,
        role: payload.role,

      },
      subject: "Invite",
      to: [payload.email],

    }


    const role = payload.role === "admin" ? `an ${payload.role}` : `a ${payload.role}`
    const html: string = `
    <div>
        <h2>Hey ${payload.email}</h2>
        <p>You have been invited to join Next9ja Integrated Platform as  <strong>${role}</strong>.</p>
        <p>Click <a href="${url}">here</a> to complete the onboarding process.</p>
        <p>Or kindly copy this link ${url} to your browser to complete the onboarding process. </p>
    </div>
`;
    this.processMailing(payload.email, "Next9ja Invite", html)

    return "Mail sent successfully"

  }

  async resendInvite(inviteId: string): Promise<string> {
    const isInvited = await __InviteSchema().findById(inviteId)
    if (!isInvited) throw new ErrorHandlers().ValidationError("Unable to verify invite")
    // await new AccountValidation().InviteValidation(value);
    const isUser: IUser | null = await __User().findOne({email: isInvited.email})
    if (isUser) throw new ErrorHandlers().ValidationError("Invite already accepted by user.")

    const otp: string = this.generateOTP()
    await __InviteSchema().updateOne({_id: inviteId}, {$set: {otp}})
    const url = `${FRONTEND_BASE_URL}/invite/${isInvited._id}`
    //Sending Invite message
    const mailPayload = {
      templateSlug: 'invite',
      fields: {
        email: isInvited.email,
        role: isInvited.role,

      },
      subject: "Invite",
      to: [isInvited.email],

    }

    const role = isInvited.role === "admin" ? `an ${isInvited.role}` : `a ${isInvited.role}`
    const html: string = `
            <div>
                <h2>Hey ${isInvited.email}</h2>
                <p>You have been invited to join Next9ja Integrated Platform as  <strong>${role}</strong>.</p>
                <p>Click <a href="${url}">here</a> and input the bellow otp to proceed.</p>
                <p>OTP: ${otp}</p>
            </div>
`;
    await this.processMailing(isInvited.email, "Next9ja Invite", html)

    return "Invite Sent Successfully Check Your Email"

  }

  async deleteUser(userId: string): Promise<string> {
    const isUser = await __User().findById(userId)
    if (!isUser) throw new ErrorHandlers().ValidationError("Service currently unavailable.")

    isUser.deleted = true
    await isUser.save()

    return "Account deletion in progress."
  }


  async getUserById(userId: string) {
    const pipeline = [
      {
        $match: {_id: new mongoose.Types.ObjectId(userId)}
      },
      {
        $lookup: {
          from: 'permission_groups',
          localField: 'permissionGroups',
          foreignField: '_id',
          as: 'permissionGroups'
        }
      },
      {
        $unwind: {
          path: '$permissionGroups',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: 'permissions',
          localField: 'permissionGroups.permissions',
          foreignField: '_id',
          as: 'permissionGroups.permissions'
        }
      },
      {
        $group: {
          _id: '$_id',
          username: {$first: '$username'},
          firstName: {$first: '$firstName'},
          lastName: {$first: '$lastName'},
          phoneNumber: {$first: '$phoneNumber'},
          email: {$first: '$email'},
          role: {$first: '$role'},
          isActive: {$first: '$isActive'},
          lastLogin: {$first: '$lastLogin'},
          profilePix: {$first: '$profilePix'},
          retries: {$first: '$retries'},
          otpCreationTime: {$first: '$otpCreationTime'},
          otpRetryTime: {$first: '$otpRetryTime'},
          stage: {$first: '$stage'},
          countryId: {$first: '$countryId'},
          permissionGroups: {
            $push: {
              _id: '$permissionGroups._id',
              title: '$permissionGroups.title',
              description: '$permissionGroups.description',
              createdAt: '$permissionGroups.createdAt',
              updatedAt: '$permissionGroups.updatedAt',
              disable: '$permissionGroups.disable',
              permissions: '$permissionGroups.permissions'
            }
          }
        }
      }
    ];
    const [isUser] = await __User().aggregate(pipeline).allowDiskUse(true).exec()
    if (!isUser) throw new ErrorHandlers().ValidationError("User not found.")
    return isUser
  }

//Permission
  async getAllDefaultPermissions(): Promise<IPermission[]> {
    return __Permission().find({display: true}, {method: 0})
  }

  async createPermissionGroup(permissionIds: string[], title: string, description: string) {
    if (!permissionIds.length) throw new ErrorHandlers().UserInputError('Kindly select permission(s)');
    await this.handleMongoError(__PermissionGroup().create({title, permissions: permissionIds, description}))
    return "Permission Group Created Successfully"
  }

  async updatePermissionGroup(permissionId: string, permissions: string[], description: string, title: string) {
    const updated = await __PermissionGroup().updateOne({_id: permissionId}, {
      $set: {
        permissions,
        description,
        title
      }
    })
    if (updated.matchedCount > 0) return "Permission Group Updated Successfully"
    throw new ErrorHandlers().ValidationError('Unable to update permission group');
  }


  async getAllPermissionGroups() {
    const pipeline = [
      {
        $lookup: {
          from: 'permissions',
          localField: 'permissions',
          foreignField: '_id',
          as: 'permissions'
        }
      },
      {
        $project: {
          _id: 1,
          title: 1,
          disable: 1,
          updatedAt: 1,
          createdAt: 1,
          description: 1,
          permissions: {
            $map: {
              input: '$permissions',
              as: 'permission',
              in: {
                _id: '$$permission._id',
                method: '$$permission.method',
                title: '$$permission.title',
                description: '$$permission.description',
                disable: '$$permission.disable',
              }
            }
          }
        }
      }
    ]
    return await __PermissionGroup().aggregate(pipeline).allowDiskUse(true)
  }

  async getPermissionGroupById(permissionGroupId: string) {
    const pipeline = [
      {
        $match: {
          _id: new Types.ObjectId(permissionGroupId)
        }
      },
      {
        $lookup: {
          from: 'permissions',
          localField: 'permissions',
          foreignField: '_id',
          as: 'permissions'
        }
      },
      {
        $project: {
          _id: 1,
          title: 1,
          disable: 1,
          description: 1,
          permissions: {
            $map: {
              input: '$permissions',
              as: 'permission',
              in: {
                _id: '$$permission._id',
                method: '$$permission.method',
                title: '$$permission.title',
                description: '$$permission.description',
                disable: '$$permission.disable'
              }
            }
          }
        }
      }
    ]
    const [result] = await __PermissionGroup().aggregate(pipeline).allowDiskUse(true).exec()
    return result
  }

  async assignPermissionGroupToUser(permissionGroupId: string, userId: string) {
    const isUser = await __User().findOne({_id: userId});
    if (!isUser) throw new ErrorHandlers().UserInputError("User not found");

    if (!isUser.permissionGroups.includes(new Schema.Types.ObjectId(permissionGroupId))) {
      await __User().findOneAndUpdate(
        {_id: userId},
        {$push: {permissionGroups: permissionGroupId}},
        {new: true}
      );
    }
    return "Permission group assigned successfully";
  }

  async getAllStaff(role: string = 'admin'): Promise<IStaffResponse[]> {

    const query: any = {};

    if (role) {
      query.role = role;
    }

    const pipeline = [
      {
        $match: query
      },
      {
        $lookup: {
          from: 'permission_groups',
          localField: 'permissionGroups',
          foreignField: '_id',
          as: 'permissionGroups'
        }
      },
      {
        $unwind: {
          path: '$permissionGroups',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: 'permissions',
          localField: 'permissionGroups.permissions',
          foreignField: '_id',
          as: 'permissionGroups.permissions'
        }
      },
      {
        $group: {
          _id: '$_id',
          username: {$first: '$username'},
          firstName: {$first: '$firstName'},
          lastName: {$first: '$lastName'},
          phoneNumber: {$first: '$phoneNumber'},
          email: {$first: '$email'},
          role: {$first: '$role'},
          isActive: {$first: '$isActive'},
          lastLogin: {$first: '$lastLogin'},
          profilePix: {$first: '$profilePix'},
          retries: {$first: '$retries'},
          otpCreationTime: {$first: '$otpCreationTime'},
          otpRetryTime: {$first: '$otpRetryTime'},
          stage: {$first: '$stage'},
          countryId: {$first: '$countryId'},
          permissionGroups: {
            $push: {
              _id: '$permissionGroups._id',
              title: '$permissionGroups.title',
              description: '$permissionGroups.description',
              createdAt: '$permissionGroups.createdAt',
              updatedAt: '$permissionGroups.updatedAt',
              disable: '$permissionGroups.disable',
              permissions: '$permissionGroups.permissions'
            }
          }
        }
      }
    ];

    return __User().aggregate(pipeline).allowDiskUse(true).exec();
  }

  async resendOtp(userId: string): Promise<{ message: string, error: boolean, time: number }> {
    const isUser = await __User().findOne({_id: userId});
    if (!isUser) throw new ErrorHandlers().ForbiddenError("Verification failed");
    const isOtpType: OTPRetryParams = {
      otpCreatedTime: isUser.otpCreationTime.toString(),
      currentRetryCount: isUser.retries,
      lastRetryTime: isUser.otpRetryTime.toString()
    }

    const {retryCountExceeded, isOneHour} = this.isOTPRetryAllowed(isOtpType)
    const otp: string = this.generateOTP();

    //Max 3 times exceeded
    if (retryCountExceeded && isOneHour) {
      await __User().updateOne({_id: userId}, {$set: {otp},});
      throw new ErrorHandlers().ValidationError("Maximum retries exceeded, try again in an hour time.");
    }

    //It's more than an hour since last otp was sent
    if (retryCountExceeded && !isOneHour) {
      const otpRetryTime = new Date()
      await __User().updateOne({_id: userId}, {$set: {otp, otpRetryTime, retries: 0}});
      await this.processSMS([{to: isUser.phoneNumber}], `Use ${otp} to complete the process.`);
      return {message: "Otp sent successfully", error: false, time: 5}
    }

    //Less 1 hour and retries less 3, so send the otp
    const otpRetryTime = new Date()
    await __User().updateOne({_id: userId}, {$set: {otp, otpRetryTime}, $inc: {retries: 1},});
    await this.processSMS([{to: isUser.phoneNumber}], `Use ${otp} to complete the process.`);
    return {message: "Otp sent successfully", error: false, time: 5}
  }

  async getAllInvitedMember(): Promise<any[]> {
    const pipeline: PipelineStage[] = [
      {
        $lookup: {
          from: 'permission_groups',
          localField: 'permissionGroups',
          foreignField: '_id',
          as: 'permissionGroups'
        }
      },
      {
        $unwind: {
          path: '$permissionGroups',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: 'permissions',
          localField: 'permissionGroups.permissions',
          foreignField: '_id',
          as: 'permissionGroups.permissions'
        }
      },
      {
        $group: {
          _id: '$_id',
          invitedBy: {$first: '$invitedBy'},
          disable: {$first: '$disable'},
          otp: {$first: '$otp'},
          username: {$first: '$username'},
          phoneNumber: {$first: '$phoneNumber'},
          email: {$first: '$email'},
          role: {$first: '$role'},
          permissionGroups: {
            $push: {
              _id: '$permissionGroups._id',
              title: '$permissionGroups.title',
              description: '$permissionGroups.description',
              createdAt: '$permissionGroups.createdAt',
              updatedAt: '$permissionGroups.updatedAt',
              disable: '$permissionGroups.disable',
              permissions: '$permissionGroups.permissions'
            }
          }
        }
      }
    ];

    return __InviteSchema().aggregate(pipeline).allowDiskUse(true).exec();
  }


  async resetPassword(emailOrPhone: string, channel: string) {
    const isUser = await __User().findOne({$or: [{email: emailOrPhone}, {phoneNumber: emailOrPhone}]})
    if (!isUser) throw new ErrorHandlers().ForbiddenError("Verification failed");
    const otp = this.generateOTP()
    const otpRetryTime = new Date()
    const otpCreationTime = new Date()

    if (channel === "phone") {
      await this.processSMS([{to: emailOrPhone}], `Kindly user ${otp}  to reset your password`, "NextCouple")
      isUser.otp = otp
      isUser.otpRetryTime = otpRetryTime
      isUser.otpCreationTime = otpCreationTime
      await isUser.save()
      return {message: "Otp successfully sent to your phone number", userId: isUser._id, error: false}
    }

    const url = `${FRONTEND_BASE_URL}/reset/${isUser._id}`
    const emailPayload = ` 
            <div>
                <h2>Hey ${emailOrPhone}</h2>
                <p>Kindly use ${otp} to complete your reset password flow.</p>
                     <p>Click <a href="${url}">Here</a> and input the token</p>
            </div>
        `

    if (channel === "email") {
      await this.processMailing(emailOrPhone, "Password Reset OTP", emailPayload, 'NextCouple')
      isUser.otp = otp
      isUser.otpRetryTime = otpRetryTime
      isUser.otpCreationTime = otpCreationTime
      await isUser.save()
      return {message: "Otp successfully sent to your email", error: false}

    }

    throw new ErrorHandlers().ForbiddenError("Manipulation detected: Invalid reset password flow");
  }

  async completeResetPassword(otp: string, userId: string, password: string): Promise<string> {
    await new AccountValidation().resetPassword({otp, userId, password})

    const isUser: IUser | null = await __User().findOne({otp: otp, _id: userId})
    if (!isUser) throw new ErrorHandlers().UserInputError("Invalid or expired reset flow")

    const hashPassword: string = await this.hashPassword(password)
    isUser.password = hashPassword
    isUser.otp = undefined
    isUser.retries = 0
    isUser.otpRetryTime = ''
    isUser.phoneVerified = true

    await isUser.save()

    return "Password Reset Complete, Kindly Login"
  }

  async updateUserRoleAndPermission(
    role: 'user' | 'admin' | 'housemate' | 'staff',
    permissions: string[],
    userId: string
  ) {
    let update: any;

    if (role === 'admin') {
      update = {
        $set: { role: 'admin', permissionGroups: [] }
      };
    } else {
      update = {
        $set: { role, permissionGroups: permissions }
      };
    }

    const updated = await __User().updateOne(
      { _id: userId },
      update
    );

    if (updated.matchedCount > 0) {
      return "User's privilege updated successfully";
    }

    throw new ErrorHandlers().ValidationError("We are unable to complete this flow.");
  }

  async CheckPassword2FA(user: IUser, password: string): Promise<boolean> {

    const admin: any = await __User().findById(user._id)
    if (!admin && admin.role != "admin") throw new ErrorHandlers().ForbiddenError("Forbidden resources")
    const isMatch = await this.comparePasswords(password, admin.password)

    if (!isMatch) {
      return false
    } else {
      return true
    }
  }
}

export default UserDatasource