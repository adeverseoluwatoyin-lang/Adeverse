export type RelationshipEmotion =
  | 'joy' | 'sadness' | 'anger' | 'fear' | 'disgust' | 'surprise'
  | 'curiosity' | 'gratitude' | 'pride' | 'embarrassment' | 'guilt'
  | 'nostalgia' | 'admiration' | 'jealousy' | 'loneliness' | 'belonging'
  | 'rejection' | 'compassion' | 'affection' | 'attraction' | 'trust'
  | 'insecurity' | 'disappointment' | 'hope' | 'anxiety' | 'calm'
  | 'mixed' | 'neutral'

export type RelationshipProfile = {
  emotion: RelationshipEmotion
  userEmotion?: RelationshipEmotion
  mood: string
  intensity: number
  valence: number
  arousal: number
  trust: number
  closeness: number
  interactionCount: number
  lastInteraction: string
  memories: { text: string; emotion: RelationshipEmotion; at: string }[]
}

const clamp = (n:number,min:number,max:number) => Math.max(min,Math.min(max,n))
export const createRelationshipProfile = ():RelationshipProfile => ({
  emotion:'curiosity', userEmotion:'neutral', mood:'Curious', intensity:.35, valence:.15, arousal:.35,
  trust:10, closeness:5, interactionCount:0, lastInteraction:'',
  memories:[]
})

export function loadRelationshipProfile(id:string):RelationshipProfile {
  try {
    const raw=localStorage.getItem('adeverse-relationship-profile-'+id)
    if(raw) {
      const value=JSON.parse(raw)
      if(value && typeof value==='object') return {
        ...createRelationshipProfile(), ...value,
        trust:clamp(Number(value.trust)||0,0,100),
        closeness:clamp(Number(value.closeness)||0,0,100),
        memories:Array.isArray(value.memories)?value.memories.slice(-12):[]
      }
    }
  } catch {}
  return createRelationshipProfile()
}

export function saveRelationshipProfile(id:string,profile:RelationshipProfile) {
  try { localStorage.setItem('adeverse-relationship-profile-'+id,JSON.stringify(profile)) } catch {}
}

const signals:[RelationshipEmotion,RegExp,string,string][] = [
  ['gratitude',/\b(thank you|thanks|grateful|appreciate)\b/i,'That is thoughtful of you. What made that moment meaningful?','Grateful'],
  ['joy',/\b(happy|great|wonderful|fantastic|excited|good news|made my day|thrilled)\b/i,'That sounds like a bright moment. What was the best part of it?','Joyful'],
  ['sadness',/\b(sad|unhappy|down|crying|heartbroken|depressed|miss them|grieving)\b/i,'I am sorry this feels heavy. Would you like to tell me what happened, at your own pace?','Sad'],
  ['anger',/\b(angry|furious|annoyed|frustrated|fed up|irritated|rage)\b/i,'It sounds like something really got under your skin. What happened before you felt this way?','Frustrated'],
  ['fear',/\b(scared|afraid|terrified|frightened|unsafe|fearful)\b/i,'That sounds frightening. What is making you feel unsafe right now?','Concerned'],
  ['anxiety',/\b(anxious|worried|nervous|panic|overwhelmed|stress|stressed)\b/i,'It sounds like a lot is sitting on your mind. What feels most urgent right now?','Concerned'],
  ['loneliness',/\b(lonely|alone|no one|nobody cares|isolated|left out)\b/i,'Feeling alone can be painful. Do you want to talk about what has been making connection difficult?','Gentle'],
  ['disappointment',/\b(disappointed|let down|failed|failure|did not work|didn't work)\b/i,'That must be disappointing after hoping for a different result. What did you expect to happen?','Reflective'],
  ['affection',/\b(love you|care about you|miss you|dear|sweetheart|darling)\b/i,'That is affectionate of you to say. What does feeling close to someone mean to you?','Affectionate'],
  ['jealousy',/\b(jealous|envy|envious)\b/i,'Jealousy can point to something we value or fear losing. What do you think is underneath it?','Reflective'],
  ['pride',/\b(proud|achievement|achieved|accomplished|passed|succeeded)\b/i,'You deserve to recognise the effort behind that. What part are you proudest of?','Proud'],
  ['nostalgia',/\b(remember when|childhood|back then|old days|nostalgic|memories)\b/i,'Some memories stay vivid for a reason. What detail from that time comes back first?','Nostalgic'],
  ['curiosity',/\b(why|how does|curious|wonder|tell me about)\b/i,'I like that question. What part would you like us to explore first?','Curious'],
  ['hope',/\b(hope|dream|future|looking forward|one day)\b/i,'There is something energising about having a future to work toward. What would progress look like?','Hopeful'],
  ['calm',/\b(calm|peaceful|relaxed|okay now|better now)\b/i,'I am glad things feel a little steadier. What helped you reach this calmer place?','Calm'],
  ['embarrassment',/\b(embarrassed|awkward|ashamed of that moment|felt silly)\b/i,'Those moments can feel uncomfortable, but they do not define you. What part is still bothering you?','Gentle'],
  ['guilt',/\b(guilty|regret|I hurt|i shouldn't have|i should not have)\b/i,'It sounds like you are reflecting on something that matters to you. Is there a repair you would like to make?','Reflective'],
  ['admiration',/\b(admire|look up to|inspired by|respect them|incredible person)\b/i,'It sounds like you see something meaningful in them. What quality do you admire most?','Admiring'],
  ['belonging',/\b(belong|included|accepted|part of the group|welcomed)\b/i,'Feeling accepted can make a real difference. What helped you feel that you belonged?','Welcoming'],
  ['rejection',/\b(rejected|turned me down|excluded|ignored me|pushed away)\b/i,'Being rejected can sting. Do you want to talk through what happened and what you need now?','Compassionate'],
  ['compassion',/\b(they are suffering|feel for them|want to help|feel sorry for|compassion)\b/i,'It says something about you that their situation matters to you. What kind of support might help?','Compassionate'],
  ['attraction',/\b(attracted to|crush on|romantic feelings|falling for)\b/i,'Attraction can bring excitement and uncertainty together. What do you appreciate about this person?','Warm'],
  ['insecurity',/\b(not good enough|insecure|worthless|unlovable|not attractive)\b/i,'That sounds painful to carry. What has been making you question your worth?','Reassuring'],
  ['disgust',/\b(disgusted|repulsed|grossed out)\b/i,'That reaction sounds strong. Was it something that happened, or something that crossed an important boundary for you?','Reserved'],
  ['surprise',/\b(surprised|unexpected|shocked|did not expect|didn't expect)\b/i,'That caught you off guard. Was it a pleasant surprise or a difficult one?','Surprised']
]

export function processRelationshipMessage(
  characterName:string,
  message:string,
  previous:RelationshipProfile
):{profile:RelationshipProfile;reply:string} {
  const now=new Date().toISOString()
  const matches=signals.filter(([,pattern])=>pattern.test(message))
  const primary=matches[0]
  const userEmotion:RelationshipEmotion=matches.length>1?'mixed':primary?.[0]||'neutral'
  const positive=['gratitude','joy','affection','pride','hope','calm','admiration','belonging','compassion','attraction'].includes(userEmotion)
  const difficult=['sadness','anger','fear','anxiety','loneliness','disappointment','rejection','insecurity','guilt','disgust'].includes(userEmotion)
  // Keep the resident's emotional state separate from the emotion detected in the user's message.
  const emotion:RelationshipEmotion=difficult?'compassion':positive?'joy':userEmotion==='curiosity'?'curiosity':userEmotion==='surprise'?'surprise':'neutral'
  const mood=difficult?'Concerned':positive?'Warm':userEmotion==='curiosity'?'Curious':userEmotion==='surprise'?'Surprised':'Thoughtful'
  const intensity=clamp(.3+(matches.length ? .2 : 0)+(message.length>100 ? .1 : 0),.2,.85)
  const profile:RelationshipProfile={
    ...previous,
    emotion,
    userEmotion,
    mood,
    intensity,
    valence:clamp(previous.valence+(difficult ? .025 : positive ? .06 : .02),-1,1),
    arousal:clamp(previous.arousal+(['joy','surprise','curiosity'].includes(emotion) ? .04 : -.015),0,1),
    trust:clamp(previous.trust+.55,0,100),
    closeness:clamp(previous.closeness+.45,0,100),
    interactionCount:previous.interactionCount+1,
    lastInteraction:now,
    memories:[...previous.memories,{text:message.slice(0,180),emotion:userEmotion,at:now}].slice(-12)
  }
  let reply=primary?.[2]||'I am listening. What is the part of that which matters most to you?'
  if(matches.length>1) reply='It sounds like a few feelings are arriving together. That can happen. Which feeling is strongest for you right now?'
  else if(/\bhow are you\b/i.test(message)) reply='I am here and ready for a good conversation. How has your day been treating you?'
  else if(/\bwhat is your name\b|\bwho are you\b/i.test(message)) reply='I am '+characterName+', a fictional ADEVERSE resident. '+ 'I would like to learn what kinds of conversations and activities you enjoy.'
  else if(/\bmusic\b/i.test(message)) reply='Music can change the whole atmosphere. What have you been listening to lately, and what do you like about it?'
  else if(/\bwhere\b|\bexplore\b|\bvisit\b/i.test(message)) reply='We could meet at the Lagos Social Garden, London Riverside Café, Paris Arts Square or Dubai Marina Lounge. Which setting sounds right?'
  else if(/\bthank you\b|\bthanks\b/i.test(message)) reply='You are welcome. I appreciate the kindness in that. What shall we talk about next?'
  return {profile,reply}
}
