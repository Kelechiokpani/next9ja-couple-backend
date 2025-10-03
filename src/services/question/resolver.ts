
import QuestionDatasource from './datasource.js';
import {IUser} from "../../models/user";
import { Request, Response } from 'express'
import {IQuestionValidation, IQuestionUpdateValidation } from "../../validation.js";
import {isAuthenticated} from "../../helpers/utils.js";
import {IQuestion} from "../../models/question.js";

export const QuestionMutation = {
    async addQuestion(__: unknown, { data }: { data: IQuestionValidation }, context:{req:Request, res:Response, user:IUser}):Promise<string> {

        isAuthenticated(context.user, this.addQuestion.name)
        return await new QuestionDatasource().addQuestion(data)
    },

    async updateQuestion(__: unknown, { data }: { data: IQuestionUpdateValidation }, context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.updateQuestion.name)
        return await new QuestionDatasource().updateQuestion(data)
    },

    async publishOrUnpublishQuestion(_:unknown, {questionId, publish, startDate, endDate}:{questionId:string, publish:boolean, endDate:Date, startDate:Date},context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.publishOrUnpublishQuestion.name)
        return await new QuestionDatasource().publishOrUnpublishQuestion(questionId, publish, startDate, endDate)
    },


    async UnpublishQuestion(_:unknown, {questionId}:{questionId:string},context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.UnpublishQuestion.name)
        return await new QuestionDatasource().UnpublishQuestion(questionId)
    },

    async enableOrDisableQuestion(_:unknown, {questionId, disabled}:{questionId:string, disabled:boolean},context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.enableOrDisableQuestion.name)
        return await new QuestionDatasource().disableOrEnableQuestion(questionId, disabled)
    },

    async playGame(_:unknown, {questionId,seasonId, answer}:{questionId:string,seasonId:string, answer:string},context:{req:Request, res:Response, user:IUser}):Promise<string> {
        isAuthenticated(context.user, this.playGame.name, true)
        return await new QuestionDatasource().playGame(questionId,seasonId, answer)
    }

};

export const QuestionQuery = {

    async getQuestionById(_: unknown, {questionId}: { questionId:string }, context:{req:Request, res:Response, user:IUser}):Promise<IQuestion | null> {
        isAuthenticated(context.user, this.getQuestionById.name)
        return await new QuestionDatasource().getQuestionById(questionId);
    },

    async getAllQuestions(__: unknown, {seasonId}: { seasonId:string }, context:{req:Request, res:Response, user:IUser}):Promise<IQuestion[] | null> {
        isAuthenticated(context.user, this.getAllQuestions.name, false)
        return await new QuestionDatasource().getAllQuestions(seasonId);
    },

async getPublishedQuestions(__: unknown, _:unknown, context:{req:Request, res:Response, user:IUser}):Promise<{question:string, _id:string, options:string[]}| null> {
        isAuthenticated(context.user, this.getPublishedQuestions.name,true)
        return await new QuestionDatasource().getPublishedQuestions();
    },

    async getPublishedQuestionsDashboard(__: unknown, {seasonId}: { seasonId:string }, context:{req:Request, res:Response, user:IUser}):Promise<any[]| null> {
        isAuthenticated(context.user, this.getPublishedQuestionsDashboard.name,false)
        return await new QuestionDatasource().getPublishedQuestionsDashboard(seasonId);
    },

    async getGameWinner(__: unknown, { seasonId, questionId}: { seasonId:string, questionId:string }, context:{req:Request, res:Response, user:IUser}) {
    isAuthenticated(context.user, this.getGameWinner.name)
    return await new QuestionDatasource().getGameWinner(seasonId, questionId);
},

    async myWinnings(__: unknown, {seasonId, questionId}: { seasonId:string, questionId:string }, context:{req:Request, res:Response, user:IUser}) {
        isAuthenticated(context.user, this.myWinnings.name, true)
        return await new QuestionDatasource().myWinnings(context.user._id)
    },


};
