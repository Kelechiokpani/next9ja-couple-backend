import  gql  from "graphql-tag";


const QuestionType = gql`
    extend type Query {
        getAllQuestions(seasonId:ID!): [IQuestionResponse]
        getQuestionById(questionId:ID!): IQuestionResponse
        getPublishedQuestions:IPublishQuestionResponse
        myWinnings:MyWinningResponse
        getGameWinner(seasonId:ID! questionId:ID):GameResultResponse
        getPublishedQuestionsDashboard(seasonId:ID! ):[IPublishQuestionResponse]
    }

    extend type Mutation {
        addQuestion(data: createQuestionInput!): String!
        updateQuestion(data: updateQuestionInput): String!
        enableOrDisableQuestion(questionId: ID! disabled:Boolean): String
        publishOrUnpublishQuestion(questionId:ID publish:Boolean endDate:DateTime startDate:DateTime): String
        UnpublishQuestion(questionId:ID ): String
        playGame(questionId:ID! answer:String!):String!
    }

    
    type MediaStatus{
        name: String
        progress: Int
        quality: String
    }
    
    type MyWinningResponse{
        userId: ID
        answer:String
        seasonId: ID
        questionId: ID
        winner:IWinner
    }

    enum IWinner {
        winner
        participant
    }
    type GameWinner {
        userId: ID
        questionId: ID
        datePlayed: String
        answer: String
        seasonId: ID
        status: String
    }

    type GameResultResponse {
        message: String
        data: GameWinner
        error: String
    }
    type IPublishQuestionResponse{
        _id:ID!
        question:String!
        options:[String!]
        published:Boolean
        amount:Float
        endDate:DateTime
        startDate:DateTime
        updatedAt:DateTime
        createdAt:DateTime
    }
    
    type IQuestionResponse{
        _id:ID!
        question: String!
        options: [String]!
        answer: String!
        amount:Float
        disabled:Boolean!
        seasonId:ID!
        published: Boolean!
        createdAt:DateTime!
        updatedAt:DateTime!
        
    }
  
    input createQuestionInput {
        seasonId:ID!
        question: String!
        amount:Float
        options: [String]!
        answer: String!
    }
    
    input updateQuestionInput{
        questionId:ID!
        seasonId:ID!
        amount:Float
        question: String
        options: [String]
        answer: String
    }
    
`;

export default QuestionType;
