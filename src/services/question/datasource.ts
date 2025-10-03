import {
    IQuestionUpdateValidation, IQuestionValidation,
    QuestionValidation,
} from '../../validation.js';
import Base from '../../base.js';
import {ErrorHandlers} from '../../helpers/errorHandlers.js';
import __Question, {IQuestion} from "../../models/question.js";
import __GameResult, {IGameResult, IWinner} from '../../models/gameResult.js'
import {gameResultWinnerPipeline} from "../../helpers/statisticsPipeline.js";
import __Season from '../../models/season.js'
import moment from 'moment'


class QuestionDatasource extends Base {
    async addQuestion(data: IQuestionValidation): Promise<string> {
        await new QuestionValidation().createQuestion(data);
        await this.handleMongoError(__Question().create(data))
        return 'Added successfully'
    }

    async updateQuestion(data: IQuestionUpdateValidation): Promise<string> {
        await new QuestionValidation().updateQuestion(data);
        const {questionId, ...body} = data
        const updated = await __Question().updateOne({_id: questionId}, {$set: body})
        if (updated.matchedCount > 0) return 'Updated successfully'
        throw new ErrorHandlers().UserInputError("Unable to update this question")
    }

    async getAllQuestions(seasonId: string): Promise<IQuestion[] | null> {
        const data: IQuestion[] | null = await __Question().find({seasonId});
        return this.convertDecimal128ToFloat(data);
    }

    async getQuestionById(questionId: string): Promise<IQuestion | null> {
        const data: IQuestion | null = await __Question().findOne({_id: questionId});
        return this.convertDecimal128ToFloat(data);
    }

    async disableOrEnableQuestion(questionId: string, disabled: boolean): Promise<string> {
        const isUpdated: any = await __Question().updateOne({_id: questionId}, {$set: {disabled}});
        if (isUpdated.matchedCount > 0)  return `Question ${disabled ? 'disabled ' : 'enabled'} successfully.`

        throw new ErrorHandlers().ValidationError('Unable to perform this operation');
    }


    async publishOrUnpublishQuestion(questionId: string, published: boolean, startDate: Date, endDate: Date): Promise<string> {
        const isUpdated: any = await __Question().updateOne({_id: questionId}, {$set: {published, endDate, startDate}});

        if (isUpdated.matchedCount > 0) {
            return `Question ${published ? 'published ' : 'unpublished'} successfully.`
        }
        throw new ErrorHandlers().ValidationError('Unable to perform this operation');
    }



    async UnpublishQuestion(questionId: string,): Promise<string> {
        const isUpdated: any = await __Question().updateOne({_id: questionId}, {$set: {published:false}});

        if (isUpdated.matchedCount > 0) {
            return `Question unpublished successfully.`
        }
        throw new ErrorHandlers().ValidationError('Unable to perform this operation');
    }

    async getPublishedQuestions(): Promise<{ question: string, _id: string, options: string[] } | null> {
        const currentSeason = await __Season().findOne({isActive: true})
        if (currentSeason) {
            const result:any = await __Question().findOne({published: true, seasonId: currentSeason._id}, {
                options: 1,
                published: 1,
                amount:1,
                question: 1,
                startDate: 1,
                endDate: 1,
                updatedAt: 1,
                createdAt: 1
            });

            if(!result) {
                throw new ErrorHandlers().ValidationError('Game not found');
            }
            const currentTime = moment()
            const gameTime = moment(result.startDate)


            if(currentTime.isAfter(gameTime)) {
                return null
            }

            return this.convertDecimal128ToFloat(result)
        }else{
            return null
        }


    }

    async getPublishedQuestionsDashboard(seasonId: string)
        : Promise<any[] | null> {
        const season = await __Season().findOne({_id:seasonId})

        if (season) {
             const result = await __Question().find({seasonId: season._id, published:true });
            return this.convertDecimal128ToFloat(result)
        }
        return null
    }

    async myWinnings(userId: string): Promise<IGameResult[] | null> {
        return __GameResult().findOne({userId: userId, winner: IWinner.Winner}).lean();

    }
    async getGameWinner(seasonId: string, questionId: string,): Promise<IGameResult> {
        const [winner] = await __GameResult().aggregate(gameResultWinnerPipeline(seasonId, questionId)).allowDiskUse(true).exec()
        return winner
    }

    async playGame(questionId: string, seasonId: string, answer: string) {
        const isQuestion = await __Question().findOne({_id: questionId});
        if (!isQuestion) throw new ErrorHandlers().UserInputError("Game not found in our catalogue");

        if (!isQuestion.answer.includes(answer.toLowerCase())) throw new ErrorHandlers().UserInputError("Suspicious flow");

        const created = await __GameResult().create({
            answer,
            questionId
        });
        if (created) throw new ErrorHandlers().UserInputError("Cannot play game at the moment")
        return "Noted. We'll notify you if you win"

    }


}

export default QuestionDatasource