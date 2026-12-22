export type LearningModule = {
  id: string
  title: string
  introduction: string
  lessons: { heading: string; body: string }[]
  practice: string[]
  references: string[]
  note?: string
}

export const fiqhModules: LearningModule[] = [
  {id:'taharah',title:'Taharah · Purification',introduction:'Taharah prepares a Muslim for worship and teaches physical cleanliness alongside care for the heart. The details below are introductory study notes; rules can differ by school and circumstance.',lessons:[
    {heading:'Wudu (ablution)',body:'Learn the conditions and required acts of wudu, the Sunnah practices, what invalidates it, and how to avoid waste. The Qur’an describes washing the face and arms, wiping the head and washing the feet in Al-Ma’idah 5:6.'},
    {heading:'Ghusl (ritual bath)',body:'Study when ghusl becomes obligatory, its essential requirements and recommended manner. Distinguish ritual purification from ordinary bathing; ask a qualified teacher about personal circumstances.'},
    {heading:'Tayammum',body:'Tayammum is a prescribed form of purification when water is unavailable or its use would cause harm under the relevant conditions. Study the evidence and practical method in Qur’an 4:43 and 5:6.'},
    {heading:'Cleanliness and impurities',body:'Learn how to identify and remove najasah, keep clothing and prayer spaces clean, and avoid obsessive doubts. Do not treat every uncertain stain or thought as proof of impurity.'}
  ],practice:['Prepare a clean place and suitable water before prayer.','Learn the wudu sequence from a trusted teacher in your school.','Use water responsibly and avoid waswasah (intrusive doubts).'],references:['Qur’an 5:6','Qur’an 4:43','Sahih al-Bukhari · Book of Wudu','Sahih Muslim · Book of Purification'],note:'Menstruation, postnatal bleeding and other personal rulings require careful, school-aware guidance.'},
  {id:'salah',title:'Salah · Prayer',introduction:'Salah is a central pillar of Islam. Study its conditions, times, pillars, obligations, Sunnah actions and the meaning of what is recited.',lessons:[
    {heading:'Preparation and conditions',body:'Study the entrance of prayer time, purification, covering the awrah, facing the qiblah and intention. Learn what to do when a condition cannot be met normally.'},
    {heading:'Pillars and required actions',body:'Learn the opening takbir, standing where able, recitation, bowing, prostration, sitting and closing salams according to a recognised school. Do not confuse pillars with recommended actions.'},
    {heading:'Khushu and understanding',body:'Work toward attentiveness by learning the meanings of Al-Fatihah and common adhkar, slowing down and removing avoidable distractions.'},
    {heading:'Congregation, travel and missed prayers',body:'Study the virtue and rules of congregational prayer, joining late, shortening or combining during travel where applicable, and making up missed prayers according to qualified guidance.'}
  ],practice:['Learn the prayer times for your location from a trusted local timetable.','Memorise the meanings of Al-Fatihah and the main prayer phrases.','Review one part of your prayer method with a knowledgeable teacher.'],references:['Qur’an 2:43','Qur’an 4:103','Qur’an 29:45','Sahih al-Bukhari · Book of Adhan'],note:'The exact classification of some prayer actions differs among the recognised schools.'},
  {id:'sawm',title:'Sawm · Fasting',introduction:'Fasting trains taqwa, self-restraint, gratitude and concern for others. Its legal details include intention, exemptions and making up missed days.',lessons:[
    {heading:'Intention and the fast',body:'Study the intention requirements for obligatory and voluntary fasts, the time from true dawn to sunset, and the difference between a valid fast and its spiritual quality.'},
    {heading:'What breaks the fast',body:'Learn the established categories that invalidate fasting and the differences scholars discuss in specific cases. Do not issue rulings from a social-media list.'},
    {heading:'Exemptions and making up days',body:'The Qur’an gives concessions for illness and travel and mentions feeding a needy person in relevant circumstances. Study the details of qada, fidyah and expiation with qualified guidance.'},
    {heading:'Character while fasting',body:'Guard speech, patience and conduct. Fasting is not only abstaining from food and drink; it should also restrain harmful behaviour.'}
  ],practice:['Plan suhoor and iftar without excess.','Keep a record of obligatory fasts and any days requiring follow-up.','Protect the fast from gossip, insults and avoidable arguments.'],references:['Qur’an 2:183–187','Sahih al-Bukhari · Book of Fasting','Sahih Muslim · Book of Fasting']},
  {id:'zakah',title:'Zakah · Obligatory charity',introduction:'Zakah purifies wealth and supports eligible recipients. Correct calculation depends on the type of wealth and the applicable conditions.',lessons:[
    {heading:'Nisab and hawl',body:'Study the minimum threshold (nisab), the lunar-year condition where applicable, ownership and the different rules for cash, savings, trade goods, crops and livestock.'},
    {heading:'Eligible recipients',body:'Qur’an 9:60 names eight categories of recipients. Learn the categories and do not assume every charitable cause automatically qualifies as zakah.'},
    {heading:'Calculating wealth',body:'Make a clear inventory of zakatable assets and relevant liabilities. Use a reliable local scholar or zakah body for complex business, investment and debt questions.'},
    {heading:'Zakah and voluntary sadaqah',body:'Distinguish obligatory zakah from voluntary charity. Both have value, but voluntary giving does not automatically discharge an outstanding zakah duty.'}
  ],practice:['Keep a private annual record of relevant assets and dates.','Check current nisab values with a reliable local authority.','Give through trustworthy channels and protect recipients’ dignity.'],references:['Qur’an 9:60','Qur’an 2:267','Qur’an 9:103'],note:'This module does not calculate an individual’s zakah liability or replace specialist advice.'},
  {id:'hajj-umrah',title:'Hajj and Umrah',introduction:'Pilgrimage joins worship, remembrance, sacrifice, equality and patience. Learn the rites in sequence before travelling.',lessons:[
    {heading:'Ihram and miqat',body:'Study the intention to enter ihram, the miqat boundaries, clothing guidance and restrictions that apply during ihram.'},
    {heading:'Tawaf and sa‘i',body:'Learn the rites around the Ka‘bah and the walk between Safa and Marwah, including the relevant supplications and etiquette.'},
    {heading:'The days of Hajj',body:'Study the standing at Arafah, Muzdalifah, Mina, stoning, sacrifice where required, shaving or trimming and the order of rites.'},
    {heading:'Ability, health and planning',body:'Hajj is obligatory once for those who meet the conditions of ability. Health, finances, safety and travel arrangements matter; use official guidance and qualified scholars.'}
  ],practice:['Study the rites using a recognised Hajj manual before departure.','Prepare documents, medication and practical travel arrangements early.','Treat fellow pilgrims with patience, dignity and care.'],references:['Qur’an 2:196–203','Qur’an 3:97','Sahih Muslim · Book of Hajj']},
  {id:'family',title:'Family, rights and relationships',introduction:'Islamic family law includes mutual rights, duties, mercy, justice and protection from harm. Personal cases require qualified, confidential advice.',lessons:[
    {heading:'Marriage and mutual responsibilities',body:'Study consent, the marriage contract, mahr, kindness, financial duties and the rights of both spouses. Cultural custom should not be confused with a religious requirement.'},
    {heading:'Parents, children and relatives',body:'Learn the duty of kindness to parents, care for children, family ties and the limits of obedience where wrongdoing or harm is involved.'},
    {heading:'Separation and divorce',body:'Divorce and reconciliation have detailed rules, procedures and consequences. Never rely on a short online post for a real case; consult a qualified scholar and appropriate legal professional.'},
    {heading:'Inheritance',body:'Islamic inheritance has fixed shares and complex cases. A complete calculation requires the family structure, debts, bequests and applicable law; use a qualified specialist.'}
  ],practice:['Use respectful communication and avoid coercion or humiliation.','Keep agreements and financial responsibilities clear.','Seek qualified help early when safety, rights or legal status are at stake.'],references:['Qur’an 4:1','Qur’an 4:7–14','Qur’an 17:23–24','Qur’an 30:21'],note:'This is educational material, not legal advice, a fatwa or a substitute for safeguarding support.'},
  {id:'muamalat',title:'Mu‘amalat · Trade, work and finance',introduction:'Islamic transactions emphasise consent, honesty, clarity, fulfilling contracts and avoiding exploitation.',lessons:[
    {heading:'Honest trade',body:'Study truthful description of goods, fair measurement, transparent pricing, disclosure of defects and the prohibition of cheating.'},
    {heading:'Contracts and debts',body:'Make agreements clear, record debts and repayment terms, and fulfil promises. Qur’an 2:282 gives guidance on documenting deferred debts.'},
    {heading:'Riba and uncertainty',body:'Learn the principles concerning riba and excessive gharar from qualified scholarship. Modern financial products can be complex and should not be judged from their labels alone.'},
    {heading:'Workplace trust',body:'Pay people fairly and on time, honour work agreements, protect entrusted information and do not misuse another person’s property or time.'}
  ],practice:['Write down important agreements and deadlines.','Disclose defects and avoid misleading claims.','Ask a qualified specialist before entering a complex financial product.'],references:['Qur’an 2:275–282','Qur’an 4:29','Qur’an 83:1–3','Sahih Muslim · Book of Transactions']},
  {id:'usul',title:'Usul al-fiqh and scholarly differences',introduction:'Fiqh is human scholarly understanding of practical rulings from evidence. Usul al-fiqh studies the principles used to interpret and apply that evidence.',lessons:[
    {heading:'Sources and evidence',body:'Study the Qur’an and Sunnah and how scholars assess authenticity, language, context, consensus and analogy within their legal methodologies.'},
    {heading:'Why schools differ',body:'Differences can arise from hadith authentication, interpretation of wording, reconciling evidence, legal principles and local circumstances.'},
    {heading:'Adab al-ikhtilaf',body:'Respect qualified disagreement. Do not mock other Muslims, declare people deviant casually or turn a difference of practice into hostility.'},
    {heading:'Following qualified scholarship',body:'A learner should ask reliable scholars, understand the method behind a ruling and avoid selecting opinions merely to justify a desired outcome.'}
  ],practice:['Record the evidence and school behind a ruling you are studying.','Say “I do not know” when you lack knowledge.','Discuss differences with humility and good manners.'],references:['Qur’an 16:43','Qur’an 4:59','Qur’an 17:36','Qur’an 49:11–12']}
]

export const sirahTimeline = [
  {period:'Before the first revelation',date:'Makkah · c. 570–610 CE',title:'Birth, family and early character',detail:'The Prophet Muhammad ﷺ was born in Makkah in the Year of the Elephant according to the traditional chronology. He grew up amid loss, family care and the society of Quraysh. His reputation for trustworthiness is a central theme in the Sirah tradition.',lesson:'Reflect on mercy, trustworthiness, patience and care for vulnerable people.',references:'Qur’an 93:6–11; 94:1–8'},
  {period:'The beginning of revelation',date:'Makkah · c. 610 CE',title:'The first revelation',detail:'The first revealed verses of Surah Al-‘Alaq began the prophetic mission. The earliest call centred on worshipping Allah, moral accountability and the dignity of knowledge.',lesson:'Knowledge begins with humility before Allah and responsibility in how it is used.',references:'Qur’an 96:1–5; 74:1–7'},
  {period:'The early Muslim community',date:'Makkah · early years',title:'Private teaching and first believers',detail:'The first Muslims formed a small community grounded in tawhid, prayer, truthfulness and mutual support. The Qur’an shaped their faith and conduct under pressure.',lesson:'Build conviction, sincerity and supportive communities without arrogance.',references:'Qur’an 6:162–163; 103:1–3'},
  {period:'Public proclamation',date:'Makkah · before Hijrah',title:'Public call and opposition',detail:'The message was proclaimed publicly. Muslims faced social pressure and persecution; the Sirah records migration by some believers and the importance of steadfastness.',lesson:'Hold firmly to truth while avoiding injustice and responding with patience.',references:'Qur’an 16:125; 29:2–3; 41:34'},
  {period:'A new home',date:'622 CE',title:'The Hijrah to Madinah',detail:'The migration to Madinah marked a major turning point. It was a movement of faith, planning, sacrifice and the establishment of a community with new responsibilities.',lesson:'Trust in Allah while taking wise, practical steps and supporting those in transition.',references:'Qur’an 8:30; 9:40; 16:41'},
  {period:'Building a community',date:'Madinah · 622 CE onward',title:'Brotherhood and community agreements',detail:'The Madinan community developed bonds between migrants and helpers and organised relations among different groups. The period highlights worship, social duties, covenants and public responsibility.',lesson:'Community strength requires justice, reliable agreements and care for neighbours.',references:'Qur’an 3:103; 4:36; 59:9'},
  {period:'Tests and defence',date:'Madinah · 2–5 AH',title:'Badr, Uhud and the Trench',detail:'The early community faced major military and political crises. These events are studied with their full historical context; they are not permission for private violence or present-day vigilantism.',lesson:'Study courage alongside discipline, consultation, restraint and accountability.',references:'Qur’an 3:121–175; 8:1–19; 33:9–27'},
  {period:'Treaties and wider relations',date:'Madinah · 6–8 AH',title:'Hudaybiyyah and the opening of Makkah',detail:'The Treaty of Hudaybiyyah demonstrated the importance of negotiation and long-term judgement. The opening of Makkah is remembered for restraint and a broad act of clemency.',lesson:'Peaceful agreements, patience and forgiveness can achieve what anger cannot.',references:'Qur’an 48:1–29; 110:1–3'},
  {period:'The final years',date:'Madinah · 9–10 AH',title:'Delegations and the Farewell Pilgrimage',detail:'Delegations came to Madinah and the Prophet ﷺ delivered enduring teachings during the Farewell Pilgrimage, including reminders about rights, dignity and responsibility.',lesson:'Protect life, property, dignity and the rights of others.',references:'Qur’an 5:3; 49:13; 17:70'},
  {period:'The Prophetic legacy',date:'632 CE',title:'The final illness and enduring example',detail:'The Prophet ﷺ passed away in Madinah. Muslims continue to study his Sunnah, character and mission through reliable Qur’anic and hadith sources and recognised scholarship.',lesson:'Love of the Prophet ﷺ is reflected in learning, following his example and good character.',references:'Qur’an 33:21; 68:4'}
]

export const adabModules: LearningModule[] = [
  {id:'speech',title:'Truthful and beautiful speech',introduction:'Speech can heal, teach and reconcile, or harm reputations and relationships. Islamic adab calls for truth, restraint and kindness.',lessons:[
    {heading:'Truthfulness',body:'Speak truthfully and avoid exaggeration, false testimony and misleading claims. Keep promises and correct mistakes when you discover them.'},
    {heading:'Avoid backbiting and mockery',body:'Do not ridicule people, expose private faults or spread rumours. Qur’an 49:11–12 warns against mockery, suspicion and backbiting.'},
    {heading:'Choose words carefully',body:'A good word, silence when unsure and respectful disagreement are often better than a quick angry reply.'}
  ],practice:['Pause before forwarding a claim.','Apologise when your words cause harm.','Avoid gossip and humiliating jokes.'],references:['Qur’an 33:70','Qur’an 49:11–12','Sahih al-Bukhari 6018; Sahih Muslim 47']},
  {id:'parents',title:'Parents, elders and family',introduction:'Kindness to parents and maintaining family ties are emphasised in the Qur’an and Sunnah, while wrongdoing and harm are not to be obeyed.',lessons:[
    {heading:'Kindness to parents',body:'Speak respectfully, help them where possible and make du‘a for them. Qur’an 17:23–24 places kindness to parents immediately after the command to worship Allah alone.'},
    {heading:'Family ties',body:'Maintain family relationships with wisdom and safety. Reconciliation should not be used to force someone to remain in an abusive or dangerous situation.'},
    {heading:'Care for children',body:'Children deserve mercy, protection, education, fairness and responsible guidance.'}
  ],practice:['Call or visit a family member with sincere kindness.','Offer practical help without humiliating the recipient.','Set respectful boundaries where harm is present.'],references:['Qur’an 17:23–24','Qur’an 31:14–15','Qur’an 4:36']},
  {id:'neighbours',title:'Neighbours, guests and community',introduction:'Good character extends beyond family to neighbours, guests, strangers and the wider community.',lessons:[
    {heading:'Neighbourly care',body:'Avoid causing harm, respect privacy and offer help when possible. Neighbourhood rights are not limited to people from one background.'},
    {heading:'Hospitality',body:'Welcome guests with generosity within your means, without showing off or placing yourself under harmful financial pressure.'},
    {heading:'Public responsibility',body:'Care for shared spaces, keep promises, obey just agreements and contribute to community welfare.'}
  ],practice:['Check on a neighbour who may need help.','Keep noise and shared spaces considerate.','Offer hospitality without waste or pressure.'],references:['Qur’an 4:36','Sahih al-Bukhari 6018; Sahih Muslim 47']},
  {id:'honesty',title:'Trustworthiness and promises',introduction:'Amanah includes responsibilities, entrusted property, private information, work and agreements.',lessons:[
    {heading:'Return what is entrusted',body:'Protect other people’s property, documents, passwords and private information. Do not misuse access or authority.'},
    {heading:'Fulfil agreements',body:'Take commitments seriously. If circumstances prevent fulfilment, communicate early and seek a fair solution.'},
    {heading:'Honesty in study and work',body:'Avoid cheating, plagiarism, falsifying records and taking credit for another person’s effort.'}
  ],practice:['Write down important promises and deadlines.','Return borrowed property in good condition.','Be honest about your contribution and mistakes.'],references:['Qur’an 4:58','Qur’an 17:34','Qur’an 23:8']},
  {id:'humility',title:'Humility, gratitude and patience',introduction:'Humility does not mean weakness; it means recognising blessings and limits without looking down on others.',lessons:[
    {heading:'Avoid arrogance',body:'Do not treat wealth, education, family or influence as proof of superiority. Honour people and remain willing to learn.'},
    {heading:'Practise gratitude',body:'Recognise blessings and use them responsibly. Gratitude is expressed through the heart, speech and action.'},
    {heading:'Respond to hardship',body:'Patience includes steady effort, seeking help, avoiding despair and not committing injustice when under pressure.'}
  ],practice:['Thank someone who helped you.','Admit when another person knows more.','Respond to a setback with a practical next step.'],references:['Qur’an 31:18–19','Qur’an 14:7','Qur’an 2:153']},
  {id:'cleanliness',title:'Cleanliness, modesty and personal care',introduction:'Cleanliness and modesty shape worship, public conduct and care for oneself and others.',lessons:[
    {heading:'Physical cleanliness',body:'Care for the body, clothing, home and shared environment. Avoid waste and do not turn cleanliness into obsessive doubt.'},
    {heading:'Modesty and dignity',body:'Modesty includes dress, gaze, speech, online behaviour and respecting boundaries. Apply teachings with knowledge, not humiliation.'},
    {heading:'Digital conduct',body:'Protect privacy, avoid indecent or harmful content, and remember that online actions affect real people.'}
  ],practice:['Keep your study and worship space clean.','Respect personal boundaries and privacy.','Think before posting images or personal details.'],references:['Qur’an 7:31','Qur’an 24:30–31','Qur’an 33:59']},
  {id:'anger',title:'Anger, forgiveness and reconciliation',introduction:'Islamic character calls for self-control, fairness and repair after conflict. Forgiveness does not require accepting ongoing harm.',lessons:[
    {heading:'Restrain anger',body:'Pause, seek refuge in Allah, change posture or setting and delay a response until you can speak fairly.'},
    {heading:'Forgive with wisdom',body:'Forgiveness is virtuous, but safety, accountability and justice also matter. Do not pressure victims to return to unsafe situations.'},
    {heading:'Repair harm',body:'Acknowledge what happened, restore rights where possible and seek mediation when both sides can participate safely.'}
  ],practice:['Take a pause before replying in anger.','Make amends for a specific wrong.','Seek safe mediation for a difficult dispute.'],references:['Qur’an 3:134','Qur’an 42:40','Qur’an 41:34']},
  {id:'learning',title:'Adab of seeking knowledge',introduction:'Knowledge should increase humility, careful speech and beneficial action, not pride or arguments.',lessons:[
    {heading:'Verify before sharing',body:'Check quotations, references and context. Never attribute a statement to Allah or the Prophet ﷺ without evidence.'},
    {heading:'Respect teachers and learners',body:'Ask sincere questions, listen carefully, acknowledge uncertainty and correct errors without humiliating people.'},
    {heading:'Act on beneficial knowledge',body:'Turn learning into good conduct and service. Avoid collecting information only to win arguments.'}
  ],practice:['Keep a notebook of questions and verified references.','Credit the source and author of material you use.','Choose one beneficial lesson to practise this week.'],references:['Qur’an 17:36','Qur’an 16:43','Qur’an 20:114']},
  {id:'justice',title:'Justice, fairness and public trust',introduction:'Justice is required even when it is difficult or when the other person is disliked. Authority is a trust, not permission to exploit.',lessons:[
    {heading:'Fair judgement',body:'Do not let anger, friendship, wealth or status distort your judgement. Hear relevant sides and avoid spreading unverified accusations.'},
    {heading:'Fairness in trade and work',body:'Use honest measures, pay agreed wages and avoid discrimination, bribery and exploitation.'},
    {heading:'Leadership as service',body:'A leader protects rights, consults, explains decisions and accepts accountability.'}
  ],practice:['Apply the same standard to friends and strangers.','Give credit fairly and share responsibilities.','Correct an unfair decision when you have the power to do so.'],references:['Qur’an 4:135','Qur’an 5:8','Qur’an 16:90']},
  {id:'charity',title:'Mercy, generosity and service',introduction:'Mercy is shown through practical care, generosity and respect for the dignity of people in need.',lessons:[
    {heading:'Give within your means',body:'Voluntary charity can be money, time, knowledge, a kind word or removing harm. Do not give in a way that neglects essential dependants.'},
    {heading:'Protect dignity',body:'Do not shame people receiving help or use charity to control them. Privacy and respect matter.'},
    {heading:'Serve consistently',body:'Small, reliable acts can benefit families and communities more than occasional public displays.'}
  ],practice:['Offer one quiet act of help.','Share useful knowledge without showing off.','Support a trustworthy community effort.'],references:['Qur’an 2:261–263','Qur’an 76:8–9','Qur’an 107:1–7']}
]
