import { availableParents, familyFor } from "./life-family";
import { envelopeEvent, envelopeTitle } from "./life-found-property";
import { conversationTopics, type ConversationCircle, type ConversationTopic } from "./life-conversation-topics";
import { retirementAge } from "./life-long";
import { createPerson, socialState, spendTime, type Person } from "./life-social";
import { decide, event, type AdultContext, type ChoiceImpact, type WeeklyChoice, type WeeklyEvent } from "./life-weekly-choice";

type Reaction = { label: string; reply: string; impact?: ChoiceImpact };
type Opinion = { text: string; preferred: number };
export type Conversation = { speaker: string; topic?: string; opening: string; reactions: Reaction[]; opinion: Opinion; staged?: boolean };
type Speaker = { name: string; circle: ConversationCircle; role: string; person?: Person };
const changedBond = (bond: number, points: number) => Math.min(100, Math.max(0, bond + points));

export function buildConversation(context: AdultContext, speaker: Speaker, extra: WeeklyChoice[] = []) {
  const { life, state, draw } = context;
  const circle = speaker.circle;
  const pendingEnvelope = state.followUps?.some(item => item.type === "found-property");
  const topics = conversationTopics[circle].map((topic: ConversationTopic, index) => ({ topic, id: "discussion-" + circle + "-" + index }))
    .filter(({ topic }) => !pendingEnvelope || topic[0] !== envelopeTitle);
  const unseen = topics.filter(item => !state.correspondence?.some(entry => entry.id === item.id));
  const pool = unseen.length ? unseen : topics;
  const { id, topic: [title, opening, suggestion, followUp, advice] } = pool[Math.floor(draw(19333) * pool.length)];
  const opinion = { text: advice.opinion, preferred: 1 };
  if (title === envelopeTitle && speaker.person) {
    return stagedConversation(envelopeEvent(context, id), speaker.person, opinion);
  }
  const reactions = [
    { label: suggestion, reply: "Tu proposes une autre piste. " + speaker.name + " accepte de l’essayer.", impact: { ties: 5 } },
    { label: advice.action, reply: "Vous vous mettez d’accord sur la piste de " + speaker.name + ".", impact: { ties: 6 } },
    { label: "Je préfère qu’on en reparle une autre fois", reply: "Vous laissez le sujet en suspens pour le moment." },
  ];
  const invitation = circle === "family" ? speaker.name + ", " + speaker.role + ", t’appelle et aimerait discuter."
    : speaker.name + " (" + speaker.role + ") te demande si tu as un moment pour parler.";
  const archive = (note: string) => ({ id, title: "Conversation · " + title, note, week: state.week });
  const scene = event(id, circle === "family" ? "Un appel de " + speaker.name : speaker.name + " veut te parler", invitation,
    decide(circle === "family" ? "Décrocher et discuter" : "Accepter de discuter", "Vous prenez le temps de discuter.", {
      dialoguePrompt: true,
      resolve: (_, input) => {
        const match = /^(avis:)?([0-2])$/.exec(input);
        if (!match) return {};
        const asked = Boolean(match[1]);
        const index = Number(match[2]);
        if (index === opinion.preferred && !asked) return {};
        const reaction = reactions[index];
        const transcript = asked ? " Tu demandes son avis. " + speaker.name + " te répond : « " + opinion.text + " »" : "";
        const note = speaker.name + " · " + opening + transcript + " Ta décision : « " + reaction.label + " » " + reaction.reply;
        const nextMessage = index === 0 ? followUp : index === opinion.preferred ? advice.followUp : undefined;
        const family = familyFor(life);
        const social = socialState(state.social);
        const points = reaction.impact?.ties ?? 0;
        const partner = social.partner;
        const activePartner = partner && circle === "couple" && speaker.person?.seed === partner.person.seed;
        const changeSocial = circle === "friendship" || activePartner;
        return {
          note, ties: points, correspondence: archive(note),
          family: circle === "family" && points ? { ...family, bond: changedBond(family.bond, points) } : undefined,
          social: changeSocial && points ? {
            ...social,
            partner: activePartner ? spendTime(partner, state.week, points) : partner,
            friends: social.friends.map(friend => friend.person.seed === speaker.person?.seed ? spendTime(friend, state.week, points) : friend),
          } : undefined,
          followUps: nextMessage ? [...(state.followUps ?? []),
            { type: "conversation" as const, due: state.week + 2 + Math.floor(draw(19339) * 3), topic: title, speaker: speaker.name, message: nextMessage, person: speaker.person }] : undefined,
        };
      },
    }),
    ...extra,
    decide(circle === "family" ? "Laisser sonner" : "Décliner la discussion", "Tu ne participes pas à la discussion."));
  return { ...scene, person: speaker.person, conversation: { speaker: speaker.name, topic: title, opening, reactions, opinion } };
}

export function conversationEvent(context: AdultContext, circle?: ConversationCircle) {
  const { life, state, draw } = context;
  if (state.week < 4 || state.recent.slice(0, 3).some(id => id.startsWith("discussion-"))) return;
  if (!circle && draw(19331) >= .31) return;
  const family = familyFor(life);
  const social = socialState(state.social);
  const speakers: Speaker[] = [
    ...availableParents(life, family).map(parent => ({ name: parent.name, circle: "family" as const, role: parent.role === "mother" ? "ta mère" : "ton père" })),
    ...family.background.siblings.map(sibling => ({ name: sibling.name, circle: "family" as const, role: sibling.role === "brother" ? "ton frère" : "ta sœur" })),
    ...social.friends.map(friend => ({ name: friend.person.name, circle: "friendship" as const, role: "une personne de ton cercle d’amis", person: friend.person })),
    ...(social.acquaintances ?? []).filter(contact => contact.source !== "work" || state.work.status === "working").map(contact => ({
      name: contact.person.name, circle: contact.source === "work" ? "work" as const : "neighborhood" as const,
      role: contact.source === "work" ? "collègue" : "voisinage", person: contact.person,
    })),
  ];
  if (social.partner && social.partner.status !== "separated") speakers.push({
    circle: "couple", role: "ton ou ta partenaire", name: social.partner.person.name, person: social.partner.person,
  });
  const neighbor = createPerson(Math.floor(draw(19337) * 2 ** 31), [life.name, ...speakers.map(item => item.name)], life.areaNames, life.countryCode);
  speakers.push({ name: neighbor.name, person: neighbor, circle: "neighborhood", role: "quartier" });
  if (state.work.status === "working" && life.age < retirementAge) {
    const colleague = createPerson(Math.floor(draw(19338) * 2 ** 31), [life.name, ...speakers.map(item => item.name)], life.areaNames, life.countryCode);
    speakers.push({ name: colleague.name, person: colleague, circle: "work", role: "collègue" });
  }
  const eligible = speakers.filter(speaker => !circle || speaker.circle === circle);
  const circles = [...new Set(eligible.map(speaker => speaker.circle))];
  const selected = circles[Math.floor(draw(19332) * circles.length)];
  const group = eligible.filter(speaker => speaker.circle === selected);
  const speaker = group[Math.floor(draw(19335) * group.length)];
  return speaker ? buildConversation(context, speaker) : undefined;
}

export function stagedConversation(scene: WeeklyEvent, speaker: Person, opinion: Opinion) {
  const options = scene.options.map(choice => ({
    ...choice,
    dialoguePrompt: true,
    resolve: (context: AdultContext, input: string) => {
      const effect = choice.resolve?.(context, input);
      const note = effect?.note ?? choice.note;
      const transcript = input === "avis" ? speaker.name + " te répond : « " + opinion.text + " » " : "";
      return { ...effect, note: transcript + note, correspondence: {
        id: scene.id, week: context.state.week, title: "Conversation · " + scene.title,
        note: scene.story + " " + transcript + " Ta décision : « " + choice.label + " » " + note,
      } };
    },
  }));
  return { ...scene, options, person: speaker, story: speaker.name + " te demande de prendre un moment pour en parler.",
    conversation: { speaker: speaker.name, topic: scene.title, opening: scene.story, reactions: scene.options.map(choice => ({ label: choice.label, reply: choice.note, impact: choice })), opinion, staged: true },
  };
}
