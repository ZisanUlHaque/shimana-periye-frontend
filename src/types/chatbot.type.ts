export interface IChatHistoryItem {
  role: "user" | "model";
  text: string;
}

export interface IChatRequestPayload {
  message: string;
  history?: IChatHistoryItem[];
  currentPath?: string;
}

export interface ISuggestedOpportunity {
  id: string;
  title: string;
  type: string;
  fieldOfStudy: string;
  universityName: string;
  country: string;
  deadline: string | null;
  fundingTypes: string[];
}

export interface ISuggestedMentor {
  id: string;
  userId: string;
  name: string;
  imageUrl: string;
  institution: string | null;
  designation: string | null;
  expertise: string[];
}

export interface IChatResponseData {
  reply: string;
  suggestedOpportunities: ISuggestedOpportunity[];
  suggestedMentors: ISuggestedMentor[];
  followUpQuestions: string[];
  source: "gemini" | "fallback";
}

export interface IChatbotUiMessage {
  id: string;
  role: "user" | "model";
  text: string;
  suggestedOpportunities?: ISuggestedOpportunity[];
  suggestedMentors?: ISuggestedMentor[];
  followUpQuestions?: string[];
  createdAt: string;
}
