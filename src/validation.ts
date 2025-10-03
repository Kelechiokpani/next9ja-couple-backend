import {array, boolean, date, InferType, mixed, number, object, string} from "yup";
import {Types} from "mongoose";
import {ErrorHandlers} from "./helpers/errorHandlers.js";
import {IPictureEnum} from "./models/housemate";
import {ITypeEnum} from "./models/posts.js";


const objectId = string().test("is-object-id", "Invalid ID", (value) =>
    Types.ObjectId.isValid(value as string)
);


const userCreationSchema = object({
    username: string().required('User name is required')
        .matches(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
    phoneNumber: string().required('Phone number is required'),
    password: string()
        .required('Password is required')
        .min(8, 'Password must be at least 8 characters')
        .matches(/[a-z]/, 'Password must contain at least one lowercase letter')
        .matches(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .matches(/[0-9]/, 'Password must contain at least one digit')
        .matches(/[!@#$%^&amp;*(),.?":{}|&lt;&gt;]/, 'Password must contain at least one special character'),
    countryCode: string().required("Country Code is required"),
});

const userUpdateSchema = object({
    userId: objectId.required("User Id is required"),
    username: string(),
    lastName: string(),
    firstName: string(),
    profilePix: string(),
    email: string().email('Invalid Email')
});


const userLoginSchema = object({
    usernameOrPhoneNumber: string().required('Username or phone number is required'),
    password: string()
        .required('Password is required')
        .min(8, 'Password must be at least 8 characters')
        .matches(/[a-z]/, 'Password must contain at least one lowercase letter')
        .matches(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .matches(/[0-9]/, 'Password must contain at least one digit')
        .matches(/[!@#$%^&amp;*(),.?":{}|&lt;&gt;]/, 'Password must contain at least one special character'),
});


const inviteSchema = object().shape({
    email: string().email().required(),
    invitedBy: string().required(), // Assuming this should be a string. Use the appropriate type.
    role: string().oneOf(['staff', 'admin']).required(),
    permissionGroupId: array().of(string().required()).when('role', {
        is: 'admin',
        then: schema => schema.notRequired(),
        otherwise: schema => schema.required()
    }),
});


const completeInvite = object({
    firstName: string().required('First name is required'),
    lastName: string().required('Last name is required'),
    otp: string().required(),
    phoneNumber: string().required(),
    username: string().required(),
    password: string()
        .required('Password is required')
        .min(8, 'Password must be at least 8 characters')
        .matches(/[a-z]/, 'Password must contain at least one lowercase letter')
        .matches(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .matches(/[0-9]/, 'Password must contain at least one digit')
        .matches(/[!@#$%^&amp;*(),.?":{}|&lt;&gt;]/, 'Password must contain at least one special character'),
    inviteId: string().required(),
});

const passwordChangeSchema = object({
    newPassword:  string()
        .required('Password is required')
        .min(8, 'Password must be at least 8 characters')
        .matches(/[a-z]/, 'Password must contain at least one lowercase letter')
        .matches(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .matches(/[0-9]/, 'Password must contain at least one digit')
        .matches(/[!@#$%^&amp;*(),.?":{}|&lt;&gt;]/, 'Password must contain at least one special character'),

    oldPassword: string().required('Old password field is required')
})

const resetPasswordSchema = object({
    password: string()
        .required('Password is required')
        .min(8, 'Password must be at least 8 characters')
        .matches(/[a-z]/, 'Password must contain at least one lowercase letter')
        .matches(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .matches(/[0-9]/, 'Password must contain at least one digit')
        .matches(/[!@#$%^&amp;*(),.?":{}|&lt;&gt;]/, 'Password must contain at least one special character'),

    otp: string().required('OTP is required'),
    userId: objectId.required("Identifier is required")
})






const socialsSchema = object().shape({
    type: string().oneOf(['instagram', 'tiktok', 'twitter']),
    url: string()
});


const housemateSchema = object().shape({
    phoneNumber: string().required('Phone number is required'),
    email: string().required('Email is required'),
    lastName: string().required('Last name is required'),
    firstName: string().required('First name is required'),
    seasonId: objectId.required('Season is required'),
    country: string().required('Country is required'),
    city: string().required('City is required'),
    description: string().required('Description is required'),
    pictures: array().of(string()),
    socials: array().of(socialsSchema)
})


const seasonShema = object().shape({
    title: string().required('Title is required'),
    subTitle:string(),
    description: string().required('Description is required'),
})

const housemateUpdateSchema = object().shape({
    housemateId: objectId.required("House mate is required"),
    phoneNumber: string(),
    email: string(),
    lastName: string(),
    firstName: string(),
    seasonId: objectId.required("Season is required"),
    description: string(),
    country: string(),
    city: string(),
    pictures: array().of(object({type:string().oneOf(['landscape', 'portrait']), key:string()})),
    socials: array().of(socialsSchema)
})

const seasonUpdateSchema = object().shape({
    seasonId: objectId.required('Season is required'),
    title: string(),
    subTitle:string(),
    description: string()
})

const commentSchema = object().shape({
    videoId: objectId.required('Episode is required'),
    message: string().required('Message is required'),
})

const liveCommentSchema = object().shape({
    message: string().required('Message is required'),
})

const replySchema = object().shape({
    message: string().required('Message is required'),
    commentId: string(),
    replyId:string()
})

const addPricingSchema = object().shape({
    seasonId: objectId.required('Season is required'),
    amount: number().required(),
    discount: number().required(),
    unit: string().required(),
    duration: number().required()
})


const addOrUpdateAppVersionSchema = object().shape({
    platform:string().oneOf(['android','ios']).required('Platform is required'),
    version: string().required("Version is required"),
    minimumVersion:string(),
    forceUpdate:boolean()
})


const updatePricingSchema = object().shape({
    pricingId: string().required('Pricing is required'),
    amount: number(),
    discount: number(),
    unit: string(),
    duration: number()
})

export type IUpdateSeason = InferType<typeof seasonUpdateSchema>

export type IAccountLogin = InferType<typeof userLoginSchema>;
export type ISeasonValidation = InferType<typeof seasonShema>;
export type IHousemateValidation = InferType<typeof housemateSchema>;
export type IHousemateUpdateValidation = InferType<typeof housemateUpdateSchema>;
export type IUserCreationValidation = InferType<typeof userCreationSchema>;
export type IUpdateUserValidation = InferType<typeof userUpdateSchema>;
export type IInviteValidation = InferType<typeof inviteSchema>;

export type IChangePValidation = InferType<typeof passwordChangeSchema>;

export type ICompleteValidation = InferType<typeof completeInvite>;
export type ICommentValidation = InferType<typeof commentSchema>;
export type IReplyValidation = InferType<typeof replySchema>;
export type IResetPValidation = InferType<typeof resetPasswordSchema>;
export type ILiveCommentValidation = InferType<typeof liveCommentSchema>;
export type IAddOrUpdateAppVersionValidation = InferType<typeof addOrUpdateAppVersionSchema>;


export class AccountValidation {
    createUser(loginData: IUserCreationValidation): Promise<IUserCreationValidation> {
        return new Promise((resolve, reject) => {
            userCreationSchema.validate(loginData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    userLogin(loginData: IAccountLogin) {
        return new Promise((resolve, reject) => {
            userLoginSchema.validate(loginData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }


    InviteValidation(data: IInviteValidation) {
        return new Promise((resolve, reject) => {
            inviteSchema.validate(data, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }


    changePasswordValidation(data: IChangePValidation) {
        return new Promise((resolve, reject) => {
            passwordChangeSchema.validate(data, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    CompleteInviteValidation(data: ICompleteValidation) {
        return new Promise((resolve, reject) => {
            completeInvite.validate(data, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    updateUser(updateData: IUpdateUserValidation): Promise<IUpdateUserValidation> {
        return new Promise((resolve, reject) => {
            userUpdateSchema.validate(updateData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    resetPassword(resetData: IResetPValidation): Promise<IResetPValidation> {
        return new Promise((resolve, reject) => {
            resetPasswordSchema.validate(resetData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

}


const videoProcessingSchema = object().shape({
    title: string().required(),
    seasonId: objectId.required(),
    description: string().required(),
    rawVideoKey: string().required(),
    type: string().oneOf(['freemium', 'premium']).required(),
})

export type IVideoProcessingValidation = InferType<typeof videoProcessingSchema>;

export class HousemateValidation {
    addHousemate(housemateData: IHousemateValidation): Promise<IHousemateValidation> {

        return new Promise((resolve, reject) => {
            housemateSchema.validate(housemateData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    updateHousemate(housemateData: IHousemateUpdateValidation): Promise<IHousemateUpdateValidation> {
        return new Promise((resolve, reject) => {
            housemateUpdateSchema.validate(housemateData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

}

export class SeasonValidation {
    createSeason(seasonData: ISeasonValidation): Promise<ISeasonValidation> {
        return new Promise((resolve, reject) => {
            seasonShema.validate(seasonData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    updateSeason(seasonData: IUpdateSeason): Promise<IUpdateSeason> {
        return new Promise((resolve, reject) => {
            seasonUpdateSchema.validate(seasonData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    addComment(commentData: ICommentValidation): Promise<ICommentValidation> {
        return new Promise((resolve, reject) => {
            commentSchema.validate(commentData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    addLiveComment(commentData: ILiveCommentValidation): Promise<ILiveCommentValidation> {
        return new Promise((resolve, reject) => {
            liveCommentSchema.validate(commentData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }



    addReply(replyData: IReplyValidation): Promise<IReplyValidation> {
        return new Promise((resolve, reject) => {
            replySchema.validate(replyData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }

    addVideo(videoData: IVideoProcessingValidation): Promise<IVideoProcessingValidation> {
        return new Promise((resolve, reject) => {
            videoProcessingSchema.validate(videoData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }
}


const questionSchema = object().shape({
    question: string().required('Question is required'),
    options: array().of(string()).required('Option is required'),
    answer: string().required('Answer is required'),
    amount:number().required("Amount to win is required"),
    seasonId: objectId.required('Season is required'),

})

const questionUpdateSchema = object().shape({
    questionId: objectId.required('Question is required'),
    question: string(),
    options: array().of(string()),
    answer: string(),
    amount:string(),
    seasonId: objectId.required('Season is required'),

})

export type IQuestionValidation = InferType<typeof questionSchema>
export type IQuestionUpdateValidation = InferType<typeof questionUpdateSchema>

export class QuestionValidation {
    createQuestion(queData: IQuestionValidation): Promise<IQuestionValidation> {
        return new Promise((resolve, reject) => {
            questionSchema.validate(queData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    };

    updateQuestion(queData: IQuestionUpdateValidation): Promise<IQuestionUpdateValidation> {
        return new Promise((resolve, reject) => {
            questionUpdateSchema.validate(queData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }
}


export type IUpdatePricing = InferType<typeof updatePricingSchema>

export type IAddPricing = InferType<typeof addPricingSchema>;

export class PricingValidation {
    addPricing(queData: IAddPricing): Promise<IAddPricing> {
        return new Promise((resolve, reject) => {
            addPricingSchema.validate(queData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    };
    addOrUpdateAppVersion(queData: IAddOrUpdateAppVersionValidation): Promise<IAddOrUpdateAppVersionValidation> {
        return new Promise((resolve, reject) => {
            addOrUpdateAppVersionSchema.validate(queData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    };

    updatePricing(queData: IUpdatePricing): Promise<IUpdatePricing> {
        return new Promise((resolve, reject) => {
            updatePricingSchema.validate(queData, {abortEarly: true})
                .then((data) => {
                    resolve(data);
                })
                .catch((err) => {
                    reject(new ErrorHandlers().ValidationError(err));
                });
        });
    }
}



const IUpload = object().shape({
    type: string().oneOf(['image', 'video', 'sticker']),
    url: string(),
    thumbnailUrl: string().url("Invalid thumbnail"),
});


const postSchema = object().shape({
    message: string(),
    uploads: array().of(mixed()),  // Replace mixed with IUpload validation if applicable
    type: string()
      .oneOf([ITypeEnum.Post, ITypeEnum.Ads])
      .required('Type is required'),
    startDate: date()
      .required('Start Date is required')
      .min(new Date(), 'Start Date cannot be in the past'),
    stopDate: date()
      .required('Stop Date is required')
      .min(new Date(), 'Stop Date cannot be in the past')
      .test('is-greater', 'Stop Date must be later than Start Date', function (value) {
          const { startDate } = this.parent;
          return value && startDate ? value > startDate : true;
      }),
    timePerDay: number()
      .required("Number of Time Per Day is required"),
    perUserPerDay: number()
      .required("Number of View Per User Per Day is required")
});

export type IPostValidation = InferType<typeof postSchema>
export class CommunityValidation {
    addPost(postData: IPostValidation): Promise<IPostValidation> {
        return new Promise((resolve, reject) => {
            postSchema.validate(postData, {abortEarly: true})
              .then((data) => {
                  resolve(data);
              })
              .catch((err) => {
                  reject(new ErrorHandlers().ValidationError(err));
              });
        });
    }


}

