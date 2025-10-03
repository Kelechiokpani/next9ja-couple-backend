import gql from "graphql-tag";
import { typeDefs as scalarTypeDefs } from "graphql-scalars";
import UserSchema from "./services/user/typeDefs.js";
import SeasonSchema from "./services/season/typeDefs.js";
import HousemateSchema from "./services/housemate/typeDefs.js";
import QuestionSchema from "./services/question/typeDefs.js";
import SubscriptionSchema from "./services/subscription/typeDefs.js";
import StreamingSchema from "./services/streaming/typeDefs.js";
import ReactionSchema from "./services/reaction/typeDefs.js";
import {VERSION} from "./config/config.js";



const rootTypeDefs = gql`
  enum gender {
    male
    female
  }

  type Mutation {
    _: Boolean
  }

  type Query {
    _: Boolean
  }

  type Subscription {
    _: Boolean
  }
`;
const data = [
  rootTypeDefs,
  UserSchema,
  SeasonSchema,
  HousemateSchema,
  QuestionSchema,
  SubscriptionSchema,
  StreamingSchema,
  ReactionSchema,

  ...scalarTypeDefs,
]

export default data;
