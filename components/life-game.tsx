"use client";
import { useRouter } from "next/navigation";
import { MysteryBoard, MysteryPortrait, SideJobPanel } from "./life-missions";
import { optimizeDebtBudget } from "../lib/life-debt-budget";
import { takeDayJob } from "../lib/life-side-jobs";
import { canPlayMystery, missionArtifactEffect, missionFor } from "../lib/life-mystery-missions";
import { EmployerBadge, RecruiterBadge } from "./life-employer";
import { LifeArt } from "./life-art";
import { resolveDebtRescue } from "../lib/life-debt-rescue";
import { bankNotice, chooseBank, resolveBankNotice } from "../lib/life-bank-account";
import { BankMessage, BankPortrait, ChooseBank } from "./life-bank-account";
import { LifeLetterDialog } from "./life-letter-dialog";
import { useLifeAudio } from "./life-audio";
import { RecapPanel } from "./life-recap";
import { outingGuests, canPlanOuting, planOuting, planSharedOuting, type OutingTarget } from "../lib/life-planned-outing";
import { offerContactGift, endContactRelationship } from "../lib/life-contact-actions";
import type { ContactActionProps } from "./contact-actions";
import { GiftChoices, GiftRecipientCard } from "./life-gifts";
import { emptySavings, savingsKinds } from "../lib/life-savings";
import { InsuranceAndSavings } from "./life-insurance";
import { buyPhone, phoneCatalog, repairPhone, repairPrice } from "../lib/life-phones";
import { travelRestricted } from "../lib/life-justice";
import type { LinkedPlayer } from "../lib/player-relationships";
import { IncomingPlayerMessage, MessageButton, PlayerMessages } from "./player-messages";
import { applyAccountGifts, type SocialAction, type SocialActionKind } from "../lib/player-social-actions";
import { playerProfileName } from "../lib/player-relationships";
import { usePlayerMessages } from "./use-player-messages";
import { PlayerConnections } from "./player-connections";
import { playerDatabase, usePlayerSession } from "./player-session";
import { PlayerSaveSlots, readPlayerLife } from "./player-save-slots";
import { CharacterCreator } from "./character-creator";
import { LifeBirthdays } from "./life-birthdays";
import { MealPlanner } from "./life-meals";
import { saveFoodPlan } from "../lib/life-meals";
import { foodBudget } from "../lib/life-expenses";
import { AdventureStatus, ConversationPanel, CorrespondenceArchive, GossipPanel } from "./life-story-panel";
import { investigationClues } from "../lib/life-investigations";
import { landscapeForOrigin, type Landscape } from "../lib/life-landscape";
import { TravelMarket, FurnitureMarket, ReceivedGiftThumbnail } from "./life-markets";
import { birthdayGifts, giftLabel, receiveBirthdayGifts, sellReceivedGift } from "../lib/life-birthday-gifts";
import { lifeBackstory } from "../lib/life-backstory";
import { WeekNotice } from "./life-week-notice";
import { reserveTrip } from "../lib/life-travel-market";
import { payWardrobeRepair, tradeFurniture } from "../lib/life-furniture";
import { adventureCatalog, resumeAfterAdventure, startAdventure, useAdventureSupply } from "../lib/life-adventure";
import { changeChildClub } from "../lib/life-leisure";
import { LeisurePanel, SportShop } from "./life-leisure";
import { BankMarket } from "./life-bank";
import { dueLottery } from "../lib/life-lottery";
import { LotteryDialog, LotteryResultDialog } from "./life-lottery";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { eventText, lastAge, startAtAdultAge, startLife, startingAge, type Life, type PlayerCharacter } from "../lib/life-game";
import { adultState, advanceCustody, advanceQuietWeeks, advanceVacation, calendar, canAdvanceQuietly, previewExpenses, situation, takeWeek, weeksPerMonth } from "../lib/life-adult";
import { annualLeave, leaveBalance } from "../lib/life-leave";
import { eligibleEmergencyHoliday, emergencyHolidayCost, emergencyStressRelief, startEmergencyHoliday, tripTotal, tripWeeks } from "../lib/life-holidays";
import { EncounterProfile, HouseholdBudgetPanel, SelfProfile, SocialPanel } from "./life-social";
import { LifeComparison } from "./life-project";
import { LifePlanner } from "./life-planner";
import { celebrateWedding, movePlanReserve, renewPlan, startPlannedTrip, updatePlan } from "../lib/life-planner";
import { startYearAbroad, trackGoal } from "../lib/life-projects";
import { replayLife } from "../lib/life-replay";
import { LifeArrival, LifeStartTutorial, LifeTour } from "./life-onboarding";
import { starterMotel } from "../lib/life-housing";
import { CharacterDevelopmentProfile, CountryFlag, NewItemsBadge, ProfileSection } from "./character-profile";
import { LifeChildren, LifeDailyHabits, LifeHousingProfile, LifePets } from "./life-household";
import { equipmentKey, inventoryEntries, trackInventory, type InventoryKey, type InventorySection } from "../lib/life-inventory";
import { LifeNameDialog } from "./life-name-dialog";
import { LifeTimeline, NeedsPanel, RecoveryChoices, SkillGuide, TrainingPanel } from "./life-care";
import { careAction, criticalGauges, needsFor, type RecoveryAction } from "../lib/life-needs";
import { impactText } from "../lib/life-weekly-choice";
import { skillBonus, trainingFocus } from "../lib/life-training";
import { assignTenant } from "../lib/life-rentals";
import { GamePanel } from "./game-panel";
import { CloseOneLoans, FamilyBudget, VehicleMarket } from "./life-money-tools";
import { borrowFromCloseOne, requestFamilyAllowance } from "../lib/life-support";
import { changeVehicle, ownsVehicle, selectTransit, sellVehicle, startLicense } from "../lib/life-vehicles";
import { queueApproach } from "../lib/life-approaches";
import { CardTables } from "./card-table";
import { OutingCatalog } from "./life-outing-catalog";
import { approachBond, isFamilyContact, rememberContact } from "../lib/life-social-contacts";
import { personGender, socialState, type Person } from "../lib/life-social";
import { changeHouseholdBudget } from "../lib/life-household-budget";
import { PetPlacementMenu } from "./life-pet-placement";
import { placePet } from "../lib/life-pet-placement";
import { PropertyMarket } from "./life-property";
import { tradeProperty } from "../lib/life-property";
import { petNamePrompt } from "../lib/life-pets";
import { KarmaBadge, KarmaRecord } from "./life-karma";
import { ProfileTransport } from "./life-transport";
import { inCustody, reentryPenalty, sentenceLength, stopRiskyPath } from "../lib/life-justice";
import { hasLuck } from "../lib/life-luck";
import { debtLimit, longState, retirementAge } from "../lib/life-long";
import { birthDateAtWeek, birthDateFor, birthdayLabel, calendarMonthLabel, durationLabel, isBirthdayWeek } from "../lib/life-calendar";
import { LifeFamily } from "./life-family";
import { commuteEventId, selectCommute } from "../lib/life-commute";
import { CommuteOverview, CommutePanel } from "./life-commute";
import { CareerCenter } from "./career-center";
import { occupationById } from "../lib/life-career-catalog";
import { ExpenseReview } from "./expense-review";
import { MonthStatement } from "./month-statement";
import { originLabel, type LifeOrigin } from "../lib/life-origin";
import { GameLandscapeBanner } from "./game-landscape-banner";
import { LifeExploration } from "./life-exploration";
import { explorations, type Exploration } from "../lib/life-exploration";
import { LifePortrait, LifeScene } from "./life-portrait";
import { euros, keys, useLocal } from "./use-local";

function money(value: number) { return euros.format(value); }

const adventureLandscapes: Landscape[] = ["coast", "city", "desert", "aurora", "forest", "coast", "city"];

const meters = [
  ["Bien-être", "well"],
  ["Compétences", "skills"],
  ["Entourage", "ties"],
] as const;

type NameDialog = {
  title: string; label: string; initial?: string; onSave: (name: string) => void;
};

type GameWindow = "quit" | "save-and-quit" | "saves" | "profile" | "birthdays" | "budget" | "tools" | "journal" | "pet" | "loans" | "vehicles" | "needs" | "training" | "karma" | "travel" | "furniture" | "clothing" | "inventory" | "commute" | "meals" | "banks" | "account" | "hobbies" | "gifts" | "outings" | "sports" | "adventures" | "recap" | "phones" | "insurance" | "savings" | "career" | "property" | "review" | "statement" | "side-jobs" | "mystery" | "exploration" | "sms" | "wardrobe" | "owned-furniture" | "cards";

export function LifeGame() {
  const session = usePlayerSession();
  if (!session) return <p role="status">Chargement de la partie…</p>;
  return <LifeGameSession key={session.player ?? "guest"} player={session.player}/>;
}

function LifeGameSession({ player }: { player?: string }) {
  const router = useRouter();
  const quitCheckpoint = useRef<Life | null | undefined>(undefined);
  const [quitError, setQuitError] = useState("");
  const { value: savedLife, ready, save: storeLife, error } = useLocal<Life | null>(player ? keys.life + ":" + player : keys.life, null);
  const guest = useLocal<Life | null>(keys.life, null);
  const [creating, setCreating] = useState(false);
  const [showStartTutorial, setShowStartTutorial] = useState(false);
  const beginCreation = () => setShowStartTutorial(true);
  const [linkedFamily, setLinkedFamily] = useState<LinkedPlayer[]>([]);
  const [loadingSlot, setLoadingSlot] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const handledGameLink = useRef(false);
  const { value: tourSeen, ready: tourReady, save: saveTour } = useLocal(keys.lifeTour, false);
  const [tourStep, setTourStep] = useState<number>();
  const life = savedLife && startAtAdultAge(savedLife);
  const audio = useLifeAudio(Boolean(life));
  const turnHeading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const focusTurn = useRef(false);
  const starting = useRef(false);
  const [pending, setPending] = useState(false);
  const [budgetMessage, setBudgetMessage] = useState("");
  const [journalLimit, setJournalLimit] = useState(24);
  const [letterOption, setLetterOption] = useState<number>();
  const [gossipOption, setGossipOption] = useState<number>();
  const [lotteryOption, setLotteryOption] = useState<number>();
  const [nameDialog, setNameDialog] = useState<NameDialog>();
  const [coupleCelebration, setCoupleCelebration] = useState<string>();
  const { value: skillGuideSeen, ready: skillGuideReady, save: saveSkillGuide } = useLocal(keys.skillGuide, false);
  const [dismissedCareerResultWeek, setDismissedCareerResultWeek] = useState<number>();
  const [resultWeek, setResultWeek] = useState<number>();
  const [dismissedHealthNotice, setDismissedHealthNotice] = useState<string>();
  const [contactBirthdayWeek, setContactBirthdayWeek] = useState<number>();
  const [birthdayNoticeWeek, setBirthdayNoticeWeek] = useState<number>();
  const [focusCare, setFocusCare] = useState<RecoveryAction>();
  const [cardGuest, setCardGuest] = useState<OutingTarget["contact"]>();
  const [outingTarget, setOutingTarget] = useState<OutingTarget>({ group: "solo" });
  const [panels, setPanels] = useState<GameWindow[]>([]);
  const panel = panels.at(-1);
  const inbox = usePlayerMessages(player);
  const [smsContact, setSmsContact] = useState<string>();
  const [smsAction, setSmsAction] = useState<SocialActionKind>();
  const latestLife = useRef(savedLife);
  latestLife.current = savedLife;
  const seed = savedLife?.seed;
  function save(next: Life, replacement?: InventoryKey) {
    const updated = latestLife.current ? trackInventory(latestLife.current, next, replacement) : next;
    latestLife.current = updated;
    return storeLife(updated);
  }
  function reconcileGifts(rows: SocialAction[], expectedSeed: number) {
    const current = latestLife.current;
    if (!player || !current || current.seed !== expectedSeed) return;
    const next = applyAccountGifts(current, adultState(current), player, rows, id => {
      const profile = inbox.contacts.find(contact => contact.id === id)?.profile;
      return profile ? playerProfileName(profile) : "un contact lié";
    });
    if (next !== current) save(next);
  }
  useEffect(() => {
    if (!player || seed === undefined || !inbox.revision) return;
    let active = true;
    async function reconcile() {
      const rows: SocialAction[] = [];
      const db = playerDatabase();
      let cursor: string | undefined;
      do {
        let query = db.from("player_messages").select("id,sender,recipient,action_kind,action_code,action_status,action_price,source_seed,target_seed")
          .eq("action_kind", "gift").or("and(sender.eq." + player + ",source_seed.eq." + seed + "),and(recipient.eq." + player + ",target_seed.eq." + seed + ")")
          .order("id").limit(300);
        if (cursor) query = query.gt("id", cursor);
        const { data, error } = await query;
        if (error || !active) return;
        const batch = data as SocialAction[];
        rows.push(...batch);
        cursor = batch.length === 300 ? batch.at(-1)?.id : undefined;
      } while (cursor);
      if (active && seed !== undefined) reconcileGifts(rows, seed);
    }
    void reconcile();
    return () => { active = false; };
  }, [player, seed, inbox.revision]);
  const [dismissedSms, setDismissedSms] = useState<string>();
  function openSms(contact?: string, action?: SocialActionKind) {
    setSmsContact(contact);
    setSmsAction(action);
    if (inbox.newest?.unread_id) setDismissedSms(inbox.newest.unread_id);
    openPanel("sms");
  }
  const replayStatement = panels.includes("statement");
  function openPanel(next: GameWindow) {
    if (next === "mystery" && adult?.mystery?.active) audio.setMusicTheme("mystery");
    setPanels(current => current.at(-1) === next ? current : [...current, next]);
  }
  function closePanel() {
    if (panel === "mystery") audio.setMusicTheme("daily");
    setPanels(current => current.at(-1) === panel ? current.slice(0, -1) : current);
  }
  function closeAllPanels() {
    if (panel === "mystery") audio.setMusicTheme("daily");
    setPanels([]);
  }
  const adult = life && adultState(life);
  const event = life && life.age < lastAge && !adult?.ended ? situation(life) : undefined;
  const statement = adult?.lastStatement;
  const unreadStatement = statement && adult.acknowledgedMonth !== statement.month;

  useEffect(() => {
    if (focusTurn.current && turnHeading.current) {
      stage.current?.scrollTo({ top: 0 });
      turnHeading.current.focus({ preventScroll: true });
      focusTurn.current = false;
    }
  }, [life]);

  useEffect(() => {
    if (!coupleCelebration) return;
    const timeout = window.setTimeout(() => setCoupleCelebration(undefined), 1350);
    return () => window.clearTimeout(timeout);
  }, [coupleCelebration]);

  async function newGame(character?: PlayerCharacter) {
    if (starting.current) return;
    if (life && event && !window.confirm("Remplacer la partie en cours par une nouvelle vie ?")) return;
    audio.onGameInteraction(true);
    starting.current = true;
    setPending(true);
    let origin: LifeOrigin | undefined;
    try {
      const response = await fetch("/api/jeu-de-vie/origine", { signal: AbortSignal.timeout(2500) });
      if (response.ok) origin = await response.json() as LifeOrigin;
    } catch {
      // The local list keeps the game playable without a network response.
    }
    focusTurn.current = true;
    setJournalLimit(24);
    setBudgetMessage("");
    closeAllPanels();
    setDismissedHealthNotice(undefined);
    setResultWeek(undefined);
    setDismissedCareerResultWeek(undefined);
    setBirthdayNoticeWeek(undefined);
    setContactBirthdayWeek(undefined);
    save(startLife(crypto.getRandomValues(new Uint32Array(1))[0], life ?? undefined, origin, character));
    setCreating(false);
    starting.current = false;
    setPending(false);
  }

  function resumeLife(restored: Life) {
    quitCheckpoint.current = restored;
    focusTurn.current = true;
    setBudgetMessage("");
    setSaveMessage("");
    setJournalLimit(24);
    setDismissedHealthNotice(undefined);
    setResultWeek(undefined);
    setDismissedCareerResultWeek(undefined);
    setBirthdayNoticeWeek(undefined);
    setContactBirthdayWeek(undefined);
    closeAllPanels();
    storeLife(restored);
  }

  async function resumeSlot(slot: number) {
    if (!player || life && !window.confirm("Charger cette sauvegarde et remplacer la partie en cours sur cet appareil ?")) return;
    resumeLife(await readPlayerLife(player, slot));
  }

  useEffect(() => {
    if (!ready || handledGameLink.current) return;
    handledGameLink.current = true;
    quitCheckpoint.current = savedLife;
    const url = new URL(window.location.href);
    const slot = Number(url.searchParams.get("slot"));
    const fresh = url.searchParams.get("nouvelle") === "1";
    if (!fresh && !slot) return;
    url.searchParams.delete("slot");
    url.searchParams.delete("nouvelle");
    window.history.replaceState(window.history.state, "", url);
    if (fresh) { beginCreation(); return; }
    if (!player || !Number.isInteger(slot) || slot < 1 || slot > 10) {
      setSaveMessage("Connecte-toi au compte qui possède cette sauvegarde.");
      return;
    }
    setLoadingSlot(true);
    void resumeSlot(slot).catch(() => setSaveMessage("Impossible de reprendre cette sauvegarde. Réessaie depuis Mon espace."))
      .finally(() => setLoadingSlot(false));
  }, [ready, player]);

  const creator = showStartTutorial ? <LifeStartTutorial onClose={() => setShowStartTutorial(false)} onContinue={() => {
    setShowStartTutorial(false);
    setCreating(true);
  }}/> : creating && <CharacterCreator pending={pending} onClose={() => setCreating(false)} onStart={newGame}/>;
  if (!ready || !tourReady || loadingSlot) return <p role="status">Chargement de la partie…</p>;

  const smsPanel = panel === "sms" && player && <PlayerMessages player={player} inbox={inbox} contactId={smsContact} onContact={id => { setSmsContact(id); setSmsAction(undefined); }} onClose={closePanel}
    action={smsAction} character={life && adult && !adult.ended ? { seed: life.seed, cash: life.cash } : undefined}
    onGiftSent={gift => { if (gift.source_seed !== null) reconcileGifts([gift], gift.source_seed); }}/>;
  const smsPopup = player && !creating && !showStartTutorial && !panel && inbox.newest?.unread_id && inbox.newest.unread_id !== dismissedSms &&
    <IncomingPlayerMessage inbox={inbox} onReply={openSms} onDismiss={() => setDismissedSms(inbox.newest.unread_id ?? undefined)}/>;

  if (!life || !adult) return <>
    <section className="game-start card">
      <div><h2>Une vie à inventer</h2><p>Ton personnage a {startingAge} ans et commence sa vie active dès la première semaine.</p>
        {saveMessage && <p role="status">{saveMessage} <Link href="/compte">Ouvrir Mon espace</Link></p>}
        <div className="actions">
          <button type="button" className="button primary" onClick={beginCreation}>Nouvelle partie</button>
          {player && guest.value && <button type="button" className="button outline" onClick={() => {
            if (guest.value) resumeLife(guest.value);
          }}>Reprendre ma partie locale</button>}
          {player && <Link className="button outline" href="/compte#sauvegardes">Mes sauvegardes</Link>}
          {player && <MessageButton unread={inbox.unread} onClick={() => openSms()}/>}
        </div>
      </div>
      <LifeScene seed={1972} landscape="countryside"/>
    </section>
    {creator}
    {smsPopup}
    {smsPanel}
  </>;

  const arrival = Boolean(life.introPending && adult.week === 0);
  const tourActive = tourStep !== undefined || arrival && !tourSeen;
  const when = calendar(adult.week);
  const birth = life.birthDate ?? birthDateFor(life.seed, life.age, adult.week);
  const birthday = Boolean(event && !inCustody(adult) && !adult.adventure && event.id !== "adventure-start" && isBirthdayWeek(birth, adult.week));
  const long = longState(adult.long);
  const inventory = inventoryEntries(life);
  const unreadInventory = new Set((life.unreadInventory ?? []).filter(key => inventory.has(key)));
  const inventoryCounts: Record<InventorySection, number> = { furniture: 0, wardrobe: 0, objects: 0 };
  for (const key of unreadInventory) inventoryCounts[inventory.get(key)!]++;
  const initialInventory = panel === "owned-furniture" ? "furniture" : panel === "wardrobe" ? "wardrobe" : panel === "inventory" ? "objects" : undefined;
  const needs = needsFor(adult);
  const retired = life.age >= retirementAge;
  const detained = inCustody(adult);
  const adventure = adult.adventure;
  const sceneLandscape = adventure ? adventureLandscapes[adventure.world] : landscapeForOrigin(life.countryCode, life.landscape);
  const onAdventure = Boolean(adventure || event?.id === "adventure-start");
  const dailyActions = event && !detained && !onAdventure;
  const justiceFile = adult.justice?.case;
  const trip = adult.trip;
  const vacationWeeks = trip?.returns === undefined ? trip && tripWeeks(trip) : trip.returns - adult.week;
  const bankingAlert = bankNotice(life.cash, adult);
  const lottery = !bankingAlert && event?.id === "lottery-result" && dueLottery(life, adult);
  const noticesReady = !coupleCelebration && !arrival && !tourActive && !unreadStatement && !replayStatement && !lottery && !panel
    && gossipOption === undefined && letterOption === undefined && lotteryOption === undefined && !nameDialog;
  const outingAvailable = Boolean(dailyActions && canPlanOuting(adult));
  const reminderTarget = event?.outingTarget;
  const showOutings = (target: OutingTarget) => { setOutingTarget(target); openPanel("outings"); };
  const meetPerson = (person: Person) => {
    const social = rememberContact(adult.social, person, adult.week, event?.id.includes("work") ? "work" : "outing");
    const introduced = { ...life, adult: { ...adult, social } };
    const next = queueApproach(introduced, introduced.adult, person.seed, "talk");
    if (next !== introduced) { save(next); closeAllPanels(); }
  };
  const giveGift: NonNullable<ContactActionProps["onGift"]> = (contact, name, gift) => {
    const next = offerContactGift(life, adult, contact, name, gift);
    if (next === life) return "Cadeau indisponible. Vérifie ton solde et les cadeaux déjà offerts à cette personne cette semaine.";
    save(next);
    return "Ton cadeau a été offert à " + name + ".";
  };
  const proposeEncounterOuting = (person: Person) => {
    const social = socialState(adult.social);
    if (social.boundaries?.[person.seed]?.closed) return;
    const known = social.partner?.person.seed === person.seed || social.affair?.person.seed === person.seed || social.courtship?.person.seed === person.seed;
    if (!known) save({ ...life, adult: { ...adult, social: rememberContact(social, person, adult.week, event?.id.includes("work") ? "work" : "outing") } });
    showOutings({ group: known ? "partner" : "friends", contact: person.seed });
  };
  const mealAccess = dailyActions && long.care !== "residence";
  const critical = criticalGauges(needs, adult.stress);
  const marker = adult.week + ":" + critical.join(",");
  const resultEvent = event?.id === "license-result" || event?.id === "career-reply" ? event : undefined;
  const showBank = noticesReady && bankingAlert;
  const openAccount = noticesReady && adult.week === 0 && !adult.banking && !adult.ended;
  const showResult = noticesReady && !bankingAlert && !openAccount && resultEvent && (resultEvent.id === "career-reply"
    ? dismissedCareerResultWeek !== adult.week : resultWeek === adult.week);
  const healthNotice = noticesReady && !bankingAlert && !openAccount && !showResult && dailyActions && critical.length > 0 && dismissedHealthNotice !== marker;
  const messageKey = event?.incomingMessage && adult.week + ":" + event.id;
  const incomingMessage = noticesReady && !bankingAlert && !openAccount && !showResult && !healthNotice
    && adult.acknowledgedMessage !== messageKey ? event?.incomingMessage : undefined;
  const acknowledgeMessage = () => {
    if (messageKey) save({ ...life, adult: { ...adult, acknowledgedMessage: messageKey } });
  };
  const contactBirthday = noticesReady && !bankingAlert && !openAccount && !showResult && !healthNotice && !incomingMessage && contactBirthdayWeek !== adult.week ? event?.birthdayNotice : undefined;
  const birthdayNotice = noticesReady && !bankingAlert && !openAccount && !showResult && !healthNotice && !incomingMessage && !contactBirthday && birthday && birthdayNoticeWeek !== adult.week;
  const birthdayItems = birthdayNotice ? adult.birthdayReceived?.week === adult.week
    ? adult.birthdayReceived.gifts : birthdayGifts(life, adult) ?? [] : [];
  const closeBirthdayNotice = () => {
    setBirthdayNoticeWeek(adult.week);
    const next = receiveBirthdayGifts(life, adult);
    if (next !== life) save(next);
  };
  const last = life.journal.find(entry => entry.week !== undefined);
  const memory = event?.memory;
  const rememberedChoice = memory && life.journal.find(entry => entry.week === memory.week && entry.event === memory.title);
  const gender = personGender(life, life.countryCode);
  const origin = originLabel(life.countryCode ?? "FR");
  let ending = "Le parcours du personnage prend fin. Son journal retrace les choix qui ont compté.";
  if (adult.ended === "accident") ending = adult.ending ? adult.ending + "." : "Ton personnage est décédé dans un accident de la route.";
  if (adult?.ended === "life" || adult.ended === "adventure") ending = (adult.ending ?? "Fin de vie") + ".";
  if (adult?.ended === "debt") {
    ending = adult.ending ?? "Après plusieurs mois à découvert et un solde d’au plus " + money(debtLimit) + ", ton personnage perd son logement. C’est le seuil de fin de partie de cette simulation.";
  }
  const commitChoice = (index: number, input?: string) => {
    focusTurn.current = true;
    setBudgetMessage("");
    const updated = takeWeek(life, index, input);
    const previousPartner = adult.social?.partner;
    const nextPartner = updated.adult?.social?.partner;
    const advanced = updated.adult !== undefined && updated.adult.week !== adult.week;
    if (advanced && nextPartner && nextPartner.status !== "separated"
      && (!previousPartner || previousPartner.status === "separated" || nextPartner.person.seed !== previousPartner.person.seed)) {
      setCoupleCelebration(nextPartner.person.name);
      audio.play("heart");
    } else if (advanced) audio.play("confirm");
    if (advanced && event?.id === "career-reply" && updated.adult?.jobStartedWeek === updated.adult?.week) {
      setBudgetMessage("Poste confirmé · " + updated.job + " · " + money(updated.pay + skillBonus(updated.skills)) + "/mois simulés.");
    }
    save(updated);
  };
  const choose = (index: number) => {
    if (event?.id === "debt") {
      if (index === 0) openPanel("review");
      if (index === 1) {
        const optimized = optimizeDebtBudget(life);
        save(optimized.life);
        setBudgetMessage(optimized.message);
        audio.play("confirm");
      }
      if (index === 2) openPanel("side-jobs");
      return;
    }
    const choice = event?.options[index];
    if (choice?.letterPrompt) {
      setLetterOption(index);
      return;
    }
    if (choice?.dialoguePrompt) {
      setGossipOption(index);
      return;
    }
    if (choice?.numberPrompt) {
      setLotteryOption(index);
      return;
    }
    const target = choice?.namePrompt;
    if (!target) {
      commitChoice(index);
      return;
    }
    setNameDialog({
      title: target === "child" ? "Choisis le prénom de ton enfant" : petNamePrompt(target),
      label: target === "child" ? "Prénom de l’enfant" : "Nom de l’animal",
      onSave: name => commitChoice(index, name),
    });
  };
  function fastForward() {
    if (!life || !adult) return;
    const next = advanceQuietWeeks(life);
    const after = adultState(next);
    const skipped = after.week - adult.week;
    if (!skipped) return;
    audio.play("confirm");
    focusTurn.current = true;
    const closed = after.lastStatement?.month !== adult.lastStatement?.month;
    setBudgetMessage(skipped + " semaine" + (skipped > 1 ? "s tranquilles passées" : " tranquille passée") + "." + (closed ? " Le bilan du mois est prêt." : ""));
    save(next);
  }
  function sameStart() {
    if (!life) return;
    const restart = replayLife(life);
    if (!restart || event && !window.confirm("Repartir du même début et garder le parcours actuel comme référence ?")) return;
    focusTurn.current = true;
    setDismissedHealthNotice(undefined);
    setResultWeek(undefined);
    setDismissedCareerResultWeek(undefined);
    setBirthdayNoticeWeek(undefined);
    setContactBirthdayWeek(undefined);
    setBudgetMessage("");
    setJournalLimit(24);
    closeAllPanels();
    storeLife(restart);
  }

  function openTab(tab: "profile" | "budget" | "training" | "journal" | "tools") {
    audio.play("tab");
    setPanels([tab]);
  }

  return <div className="game-shell" onPointerDownCapture={() => audio.onGameInteraction()} onClickCapture={() => audio.onGameInteraction()}>
    {coupleCelebration && <div className="game-couple-pop" role="status">
      <span aria-hidden="true">♥</span><strong>En couple avec {coupleCelebration}</strong>
    </div>}
    <GameLandscapeBanner seed={life.seed} landscape={sceneLandscape}>
        <header className="game-hud">
          <button type="button" className="game-hud-identity game-profile-trigger" aria-haspopup="dialog"
            aria-label={"Ouvrir le profil de " + life.name + (unreadInventory.size ? " · " + unreadInventory.size + " " + (unreadInventory.size === 1 ? "nouvel objet" : "nouveaux objets") : "")} onClick={() => openTab("profile")}>
            <LifePortrait seed={life.seed} gender={gender} avatar={life.avatar}/><span><strong>{life.name}</strong>
              <small>{life.age} ans · {calendarMonthLabel(when.month)} · Sem. {when.weekInMonth}/{weeksPerMonth}</small></span>
            <NewItemsBadge count={unreadInventory.size}/>
          </button>
          <span id="game-tour-karma"><KarmaBadge score={adult.karma ?? 0} onClick={() => openPanel("karma")}/></span>
          <div className="game-hud-balance"><small>Solde</small><strong>{money(life.cash)}</strong></div>
          <button type="button" id="game-tour-quit" className="button outline" aria-haspopup="dialog"
            onClick={() => { setQuitError(""); openPanel("quit"); }}>Quitter</button>
        </header>
        <LifeTimeline age={life.age} needs={needs} stress={adult.stress} onNeeds={action => { setFocusCare(action); openPanel("needs"); }}/>
    </GameLandscapeBanner>
    <div ref={stage} className="game-stage" role="region" aria-label="Décision de la semaine">
      <dialog open className="card game-turn weekly-event-dialog" aria-labelledby="turn-heading" aria-busy={pending}>
        <p className="eyebrow">{onAdventure ? "Aventure" : adult.investigation || event?.id === "mission-offer" ? "Enquête" : detained ? "Prison" : trip?.returns !== undefined ? "Vacances" : retired ? "Retraite" : "Décision de la semaine"}</p>
        <h2 id="turn-heading" ref={turnHeading} tabIndex={-1}>{(resultEvent ? "Un résultat est disponible" : event?.title) ?? "Bilan de cette vie"}</h2>
        <progress value={when.weekInMonth} max={weeksPerMonth} aria-label="Semaine dans le mois"/>
        <div className="game-turn-content">
        {budgetMessage && <p role="status" className="hint">{budgetMessage}</p>}
        {dailyActions && justiceFile?.stage === "investigation" && adult.week < justiceFile.due && <button className="button outline" onClick={() => {
          if (!window.confirm("Couper les ponts et arrêter ces activités ?")) return;
          save(stopRiskyPath(life, adult));
          setBudgetMessage("Tu coupes les ponts. Cette histoire est terminée.");
        }}>Couper les ponts avec {justiceFile.contact?.name ?? "ce contact"}</button>}
        {event ? <>
          <p>{resultEvent ? "Ouvre le résultat pour découvrir la réponse." : eventText(event.story, life)}</p>
          {event.memory && <button type="button" className="text-button game-story-memory" onClick={() => openPanel("journal")}>
            Ça remonte à tes {event.memory.age} ans · {event.memory.title}
          </button>}
          {adventure && <>
            <AdventureStatus adventure={adventure} active/>
            <button type="button" className="button outline" disabled={!adventure.supplies || needs.food >= 100}
              onClick={() => save(useAdventureSupply(life, adult))}>Manger une provision · +18 santé · +7 énergie</button>
          </>}
          {adult.investigation && adult.investigation.clues.length > 0 && <details className="card">
            <summary>Carnet d’enquête</summary>
            <ul>{investigationClues(adult.investigation).map(clue => <li key={clue}>{clue}</li>)}</ul>
          </details>}
          {event.person && <EncounterProfile key={event.person.seed} person={event.person} playerSeed={life.seed} week={adult.week} social={adult.social} country={life.countryCode}
            onGift={dailyActions && !adult.social?.boundaries?.[event.person.seed]?.closed ? giveGift : undefined}
            onOuting={outingAvailable && !adult.social?.boundaries?.[event.person.seed]?.closed ? () => proposeEncounterOuting(event.person!) : undefined}
            onMeet={dailyActions && !isFamilyContact(life, event.person) && !approachBond(socialState(adult.social), event.person.seed)
              && !adult.social?.pendingApproach ? () => meetPerson(event.person!) : undefined}/>}
          {outingAvailable && reminderTarget && <button className="button primary game-market-link" type="button" aria-haspopup="dialog"
            onClick={() => showOutings(reminderTarget)}>Proposer une activité ensemble</button>}
          {event.id === commuteEventId && <button className="button primary" onClick={() => openPanel("commute")}>Choisir mon trajet</button>}
          {event.id === "transport-plan" && <div className="actions">
            {!retired && adult.work.status === "working" && <button className="button outline game-market-link" onClick={() => openPanel("commute")}>Comparer les trajets</button>}
            <button className="button outline game-market-link" onClick={() => openPanel("vehicles")}>Voir les annonces de véhicules</button>
          </div>}
          {(event.id === "holiday" || event.id === "holiday-start") && <button className="button outline game-market-link" onClick={() => openPanel("travel")}>Voir les offres de l’agence de voyages</button>}
          {event.id === "wardrobe" && <button className="button outline game-market-link" onClick={() => openPanel("clothing")}>Choisir mes vêtements en boutique</button>}
          {event.id === "install" && <button className="button outline game-market-link" onClick={() => openPanel("furniture")}>Ouvrir la boutique d’équipement</button>}
          {event.id === "home-purchase" && <button className="button outline game-market-link" onClick={() => openPanel("property")}>Voir les annonces immobilières</button>}
            {resultEvent ? <button className="button primary" onClick={() => { setResultWeek(adult.week); setDismissedCareerResultWeek(undefined); }}>{event.id === "license-result" ? "Visualiser les résultats" : "Voir la réponse à ma candidature"}</button> : event.conversation?.staged
              ? <div className="game-choices"><button type="button" className="button outline" onClick={() => setGossipOption(0)}>Accepter de discuter</button></div>
              : event.giftRecipient ? <div className="game-choices">
                <GiftRecipientCard recipient={event.giftRecipient} country={life.countryCode}/>
                <button className="button primary" type="button" onClick={() => openPanel("gifts")}>Ouvrir la boutique de cadeaux</button>
                <div className="actions gift-alternatives">{event.options.slice(0, 2).map((option, index) => <button type="button" className="text-button"
                  key={option.label} disabled={pending} onClick={() => choose(index)}>{option.label}</button>)}</div>
              </div>
              : event.options.map((choice, index) => {
              const { cost, detail } = choice;
              const projected = cost ? life.cash - cost : undefined;
              const impact = event.id === "debt" ? "" : impactText(choice);
              return <div className="game-choices" key={choice.label}><button className="button outline" disabled={pending} onClick={() => choose(index)}>
                <span>{choice.employerOccupation && <EmployerBadge occupation={choice.employerOccupation}/>}
                  {eventText(choice.label, life)}{detail && <small className="game-choice-hint">{detail}</small>}{impact && <small className="game-choice-hint">{impact}</small>}{projected !== undefined && projected < 0 && <small className="game-choice-hint">Solde après achat · {money(projected)}</small>}</span>
                {cost ? <strong>{money(cost)}</strong> : <span aria-hidden="true">↗</span>}
              </button></div>;
            })}
          {vacationWeeks && (event.id === "holiday-start" || event.id === "holiday-week") && <div className="life-fast-forward">
            <button type="button" className="button outline" disabled={pending} onClick={() => {
              const next = advanceVacation(life);
              const after = adultState(next);
              const elapsed = after.week - adult.week;
              if (!elapsed) return;
              focusTurn.current = true;
              const change = next.well - life.well;
              setBudgetMessage(elapsed + (elapsed === 1 ? " semaine de vacances passée." : " semaines de vacances passées.")
                + " Bien-être " + (change > 0 ? "+" : "") + change + " · Solde " + money(next.cash) + "."
                + (after.trip?.returns !== undefined ? " Le séjour est toujours en cours." : ""));
              save(next);
            }}>{event.id === "holiday-start" ? "Partir et passer " + Math.min(vacationWeeks, 3) + (vacationWeeks === 1 ? " semaine" : " semaines")
              : vacationWeeks > 3 ? "Avancer de 3 semaines de vacances"
              : vacationWeeks === 1 ? "Passer la dernière semaine de vacances" : "Passer le reste des vacances"}</button>
            <p className="hint">Ta récupération est appliquée au retour. Le calendrier et le budget continuent d’avancer.</p>
          </div>}
          {detained && justiceFile && (event.id === "justice-custody" || event.id === "justice-separation") && <div className="life-fast-forward">
            <button type="button" className="button outline" onClick={() => {
              const next = advanceCustody(life);
              const elapsed = adultState(next).week - adult.week;
              if (!elapsed) return;
              focusTurn.current = true;
              const separated = adult.social?.partner && (!adultState(next).social?.partner || adultState(next).social?.partner?.status === "separated");
              setBudgetMessage(sentenceLength(elapsed) + " écoulés. Solde " + money(next.cash) + " (" + (next.cash - life.cash > 0 ? "+" : "") + money(next.cash - life.cash) + ")."
                + (separated ? " Ton couple s’est séparé pendant la peine." : ""));
              save(next);
            }}>Passer le reste de la peine · {sentenceLength(justiceFile.due - adult.week)}</button>
            <p className="hint">Les semaines, les dépenses et les changements dans ta vie continuent pendant la peine.</p>
          </div>}
          {canAdvanceQuietly(life, event) && <div className="life-fast-forward">
            <button type="button" className="button outline" disabled={pending} onClick={fastForward}>Passer les semaines calmes</button>
            <p className="hint">Arrêt au bilan du mois, à un événement ou si tes jauges demandent de l’attention.</p>
          </div>}
          {life.journal[0]?.age < life.age && (life.age === 30 || life.age === retirementAge) &&
            <button type="button" className="button outline" onClick={() => openPanel("recap")}>Voir ma rétrospective à {life.age} ans</button>}
          {last && <details className="game-last-choice">
            <summary>Conséquence du dernier choix</summary>
            <p>{eventText(last.note, life)}</p>
          </details>}
        </> : <>
          <p>{ending}</p>
          {adventure && <AdventureStatus adventure={adventure} active={false}/>}
          <p><strong>{life.age} ans</strong> · Solde final {money(life.cash)}{long.children.length ? " · Enfants accueillis " + long.children.length : ""}</p>
          {adult.ended === "adventure" && adventure && adventure.vitality > 0 && <button className="button primary" onClick={() => save(resumeAfterAdventure(life, adult))}>Continuer ma vie</button>}
          <div className="actions"><button className="button outline" onClick={() => openPanel("recap")}>Voir ma rétrospective</button><button className="button primary" disabled={pending} onClick={beginCreation}>Jouer une nouvelle vie</button><Link className="button outline" href="/budget">Tester mon propre budget ↗</Link></div>
        </>}
        </div>
      </dialog>
    </div>
    <nav className="game-dock" aria-label="Commandes de jeu">
      {dailyActions && <button type="button" aria-haspopup="dialog" onClick={() => showOutings({ group: "all" })}><span aria-hidden="true">♠</span>Activités</button>}
      <button id="game-tour-profile" type="button" aria-haspopup="dialog" onClick={() => openTab("profile")}><span aria-hidden="true">◉</span>Profil <NewItemsBadge count={unreadInventory.size}/></button>
      <button id="game-tour-budget" type="button" aria-haspopup="dialog" onClick={() => openTab("budget")}><span aria-hidden="true">€</span>Budget</button>
      <button id="game-tour-training" type="button" aria-haspopup="dialog" onClick={() => openTab("training")}><span aria-hidden="true">✦</span>Compétences</button>
      <button id="game-tour-journal" type="button" aria-haspopup="dialog" onClick={() => openTab("journal")}><span aria-hidden="true">≡</span>Journal</button>
      <button id="game-tour-tools" type="button" aria-haspopup="dialog" onClick={() => openTab("tools")}><span aria-hidden="true">⊞</span>Outils</button>
      {player && <MessageButton unread={inbox.unread} onClick={() => openSms()} dock/>}
    </nav>
    {creator}
    {noticesReady && !bankingAlert && !openAccount && !showResult && !healthNotice
      && !incomingMessage && !birthdayNotice && !contactBirthday && smsPopup}
    {smsPanel}
    {saveMessage && <p className="game-feedback card" role="status">{saveMessage} <Link href="/compte">Ouvrir Mon espace</Link></p>}
    {panel === "quit" && <GamePanel title="Quitter la partie ?" onClose={closePanel}>
      <p>En quittant sans sauvegarder, tu retrouveras ta partie telle qu’elle était à son ouverture ou à ta dernière sauvegarde manuelle.</p>
      {quitError && <p role="alert">{quitError}</p>}
      <div className="actions">
        <button type="button" className="button primary" onClick={() => {
          if (player) openPanel("save-and-quit");
          else if (save(life)) router.push("/");
          else setQuitError("Impossible d’enregistrer la partie dans ce navigateur.");
        }}>Sauvegarder et quitter</button>
        <button type="button" className="button outline" onClick={() => {
          if (storeLife(quitCheckpoint.current ?? null, true)) router.push("/");
          else setQuitError("Impossible de restaurer la partie précédente dans ce navigateur.");
        }}>Quitter sans sauvegarder</button>
        <button type="button" className="text-button" onClick={closePanel}>Continuer à jouer</button>
      </div>
    </GamePanel>}
    {panel === "save-and-quit" && player && <GamePanel title="Choisir un emplacement avant de quitter" onClose={closePanel}>
      <PlayerSaveSlots player={player} life={life} saveOnly onSaved={() => router.push("/")}/>
    </GamePanel>}
    {panel === "saves" && player && <GamePanel title="Sauvegarder ou reprendre une partie" onClose={closePanel}>
      <PlayerSaveSlots player={player} life={life} onResume={resumeSlot} onSaved={snapshot => { quitCheckpoint.current = snapshot; }}/>
    </GamePanel>}
    {panel === "profile" && <GamePanel title="Profil du personnage" onClose={closePanel}>
      <div className="character-profile">
        <header className="character-identity"><LifePortrait seed={life.seed} gender={gender} avatar={life.avatar}/>
          <div><h2>{life.name}</h2><p>{life.age} ans · <CountryFlag country={life.countryCode ?? "FR"}/> {life.city}, {origin.country}</p></div>
          {player && <MessageButton unread={inbox.unread} onClick={() => openSms()}/>}
        </header>
        <section className="character-overview" aria-label="Identité et caractère">
          <SelfProfile person={life} country={life.countryCode}/>
        </section>
        <CharacterDevelopmentProfile development={adult.development}/>
        <ProfileSection title="Projets de vie">
          <LifePlanner life={life} adult={adult} actions={dailyActions ? {
            onEdit: (kind, patch) => {
              const current = latestLife.current ?? life;
              const next = updatePlan(current, kind, patch);
              if (next !== current) save(next);
            },
            onReserve: (kind, amount) => {
              const current = latestLife.current ?? life;
              const next = movePlanReserve(current, adultState(current), kind, amount);
              return next !== current && save(next);
            },
            onDepart: kind => {
              const current = latestLife.current ?? life;
              const next = startPlannedTrip(current, adultState(current), kind);
              if (next !== current) {
                save(next);
                setBudgetMessage("Le départ a été enregistré. Les frais du séjour figurent au budget.");
                closeAllPanels();
              }
            },
            onWedding: () => {
              const current = latestLife.current ?? life;
              const state = adultState(current);
              const next = celebrateWedding(current, state);
              if (next !== current) {
                save(next);
                setBudgetMessage("Le mariage est célébré et ses dépenses figurent au budget.");
                setCoupleCelebration(state.social?.partner?.person.name);
                closeAllPanels();
              }
            },
            onGoal: kind => save(trackGoal(latestLife.current ?? life, kind)),
            onRenew: kind => {
              const current = latestLife.current ?? life;
              const next = renewPlan(current, adultState(current), kind);
              if (next !== current) save(next);
            },
            onLegacyDepart: () => {
              const current = latestLife.current ?? life;
              if (adultState(current).trip || travelRestricted(adultState(current))) return;
              const next = startYearAbroad(current);
              if (next !== current) {
                save(next);
                setBudgetMessage("Ton séjour commence. Les frais d’installation sont inscrits au budget.");
              }
            },
            onTool: openPanel,
          } : undefined}/>
        </ProfileSection>
        <ProfileSection title="Famille">
      <LifeFamily life={life} week={adult.week} linked={linkedFamily} onGift={dailyActions ? giveGift : undefined} onOuting={outingAvailable ? contact => showOutings({ group: "family", contact }) : undefined}/>
        </ProfileSection>
        <ProfileSection title="Logement" unread={unreadInventory.size}>
          <LifeHousingProfile life={long} rent={life.rent} startsAtMotel={life.startsAtMotel} unread={inventoryCounts}
            onInventory={() => openPanel("inventory")} onFurniture={() => openPanel("owned-furniture")}
            onClothing={() => openPanel("wardrobe")} onProperty={dailyActions ? () => openPanel("property") : undefined}/>
        </ProfileSection>
        <ProfileSection title="Couple, enfants, amis et relations de travail">
      <SocialPanel country={life.countryCode} playerSeed={life.seed} week={adult.week} stored={adult.social}
        onOuting={outingAvailable ? showOutings : undefined}
        onGift={dailyActions ? giveGift : undefined}
        onEnd={dailyActions ? seed => save(endContactRelationship(life, adult, seed)) : undefined}
        onApproach={dailyActions ? (seed, kind) => {
            const next = queueApproach(life, adult, seed, kind);
            if (next === life) return;
            save(next);
            closeAllPanels();
          } : undefined}>
        <LifeChildren life={long} week={adult.week} seed={life.seed} country={life.countryCode}
          onGift={dailyActions ? giveGift : undefined}
          onChildOuting={outingAvailable ? contact => showOutings({ group: "family", contact }) : undefined}
          onChildClub={dailyActions ? (child, club) => save(changeChildClub(life, adult, child.born, club)) : undefined}
          onNameChild={onAdventure ? undefined : child => { setNameDialog({
            title: "Modifier le prénom de l’enfant", label: "Prénom de l’enfant", initial: child.name,
            onSave: name => save({ ...life, adult: { ...adult, long: {
              ...long, children: long.children.map(item => item.born === child.born ? { ...item, name } : item),
            } } }),
          }); }}/>
      </SocialPanel>
      <PlayerConnections life={life} played={adult.playedOutings} onMessage={player ? openSms : undefined} onSocialAction={player ? openSms : undefined} onLinkedProfiles={setLinkedFamily} onPlay={dailyActions && !adult.outing ? (id, guest, outing) => {
        const next = planSharedOuting(life, adult, id, guest, outing);
        if (next !== life) { save(next); closeAllPanels(); }
      } : undefined}/>
        </ProfileSection>
        <ProfileSection title="Animaux">
          <LifePets pet={adult.pet} memorial={adult.petMemorial} seed={life.seed} week={adult.week}
            onPlacePet={dailyActions ? () => openPanel("pet") : undefined}
            onNamePet={onAdventure ? undefined : pet => { setNameDialog({
              title: petNamePrompt(pet.kind), label: "Nom de l’animal", initial: pet.name,
              onSave: name => save({ ...life, adult: { ...adult, pet: { ...pet, name } } }),
            }); }}/>
        </ProfileSection>
        <ProfileSection title="Travail, santé et quotidien">
      <LifeDailyHabits life={long}/>
      <section className="card">
        <h3>Parcours professionnel</h3>
        {retired || adult.work.status === "looking"
          ? <p>{retired ? "À la retraite" : "En recherche d’emploi"} · Dernier poste : {life.job}</p>
          : <>
            <p><strong>{life.job}</strong></p>
            <p>En poste depuis le {birthdayLabel(birthDateAtWeek(adult.jobStartedWeek ?? 0))} · {durationLabel(adult.week - (adult.jobStartedWeek ?? 0))}</p>
            <p><CommuteOverview life={life} state={adult}/></p>
            {dailyActions && <button type="button" className="button outline" onClick={() => openPanel("commute")}>Choisir mon trajet</button>}
          </>}
        {dailyActions && !retired && <button type="button" className="button outline" onClick={() => openPanel("career")}>Métiers et formations</button>}
      </section>
      <ProfileTransport transport={long.transport} week={adult.week} onMarket={dailyActions ? () => openPanel("vehicles") : undefined}/>
      {long.phone && <section className="card"><h3>Mon téléphone</h3><LifeArt sheet="telephones" index={long.phone.model} size="tile"/><p>{phoneCatalog[long.phone.model]?.[0]}{long.phone.broken ? " · en panne" : ""}</p>
        {dailyActions && <button className="text-button" onClick={() => openPanel("phones")}>Boutique et réparations</button>}</section>}
      {adult.justice?.criminalPath && <p>Statut · Vie criminelle</p>}
      {travelRestricted(adult) && <p>Bracelet électronique · {adult.justice!.restrictedUntil! - adult.week} semaine(s) avant la fin de la restriction de voyages.</p>}
      <KarmaRecord adult={adult}/>
      <div className="game-meter">
        <label htmlFor="game-health">Santé<span>{needs.food} / 100</span></label>
        <meter id="game-health" min={0} max={100} value={needs.food}>{needs.food} / 100</meter>
      </div>
      {meters.map(([label, key]) => <div className="game-meter" key={key}>
        <label htmlFor={"game-" + key}>{label}<span>{life[key]} / 100</span></label>
        <meter id={"game-" + key} min={0} max={100} value={life[key]}>{life[key]} / 100</meter>
      </div>)}
      {detained && <p>Les visites aux enfants sont suspendues pendant la détention.</p>}
        </ProfileSection>
        <ProfileSection title="Courriers et repères personnels">
      <CorrespondenceArchive records={adult.correspondence ?? []}/>
      {!!adult.mystery?.completed?.length && <section className="card">
        <h3>Artefacts du contact mystère</h3>
        <ul>{adult.mystery.completed.map(id => {
          const mission = missionFor(id);
          return mission && <li key={id}>{mission.artifact} · {missionArtifactEffect(mission)} à l’obtention</li>;
        })}</ul>
      </section>}
      <dl className="game-budget">
        <div><dt>Date de naissance</dt><dd>{birthdayLabel(birth)}</dd></div>
        <div><dt>Chance</dt><dd>{hasLuck(life) ? "Chanceux" : "Malchanceux"}</dd></div>
      </dl>
      <button className="button outline" type="button" aria-haspopup="dialog" onClick={() => openPanel("birthdays")}>Calendrier des anniversaires</button>
      {life.startsAtMotel && <details className="card">
        <summary>Mon histoire avant 18 ans</summary>
        {lifeBackstory(life).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </details>}
        </ProfileSection>
        <ProfileSection title="Réglages et nouvelle partie">
      <fieldset className="life-audio-settings" disabled={!audio.ready}>
        <legend>Audio du jeu</legend>
        <label><span>♫ <strong>Musique d’ambiance</strong></span><input type="checkbox" role="switch" checked={audio.music} onChange={event => audio.setMusic(event.target.checked)}/></label>
        <label><span>♪ <strong>Effets sonores</strong></span><input type="checkbox" role="switch" checked={audio.effects} onChange={event => audio.setEffects(event.target.checked)}/></label>
      </fieldset>
      <section className="profile-restart" aria-label="Recommencer ou rejouer">
        <h3>Recommencer ou rejouer</h3>
        <button type="button" className="button primary" disabled={pending} onClick={beginCreation}>
          {pending ? "Création du personnage…" : "Nouvelle partie"}
        </button>
        <p className="hint">Tire un nouveau personnage et démarre une nouvelle vie.</p>
        <button type="button" className="button outline" disabled={pending || !life.opening || adult.week === 0} onClick={sameStart}>
          Rejouer avec les mêmes conditions
        </button>
        <p className="hint">{!life.opening ? "Les conditions de départ de cette ancienne partie sont indisponibles."
          : adult.week === 0 ? "Disponible après ta première décision."
          : "Repars avec le même personnage, le même logement et le même budget de départ. Ton parcours actuel sert de référence."}</p>
      </section>
        </ProfileSection>
        <footer className="character-save">
          {player ? <button className="button primary" type="button" onClick={() => openPanel("saves")}>Sauvegarder ou reprendre</button>
            : <Link className="button primary" href="/inscription">Créer un compte pour sauvegarder</Link>}
          {!player && <Link className="button outline" href="/compte">Me connecter</Link>}
        </footer>
      </div>
    </GamePanel>}
    {panel === "karma" && <GamePanel title="Mes choix et leurs conséquences" onClose={closePanel}>
      {long.phone && <section className="card"><h3>Mon téléphone</h3><LifeArt sheet="telephones" index={long.phone.model} size="tile"/><p>{phoneCatalog[long.phone.model]?.[0]}{long.phone.broken ? " · en panne" : ""}</p>
        {dailyActions && <button className="text-button" onClick={() => openPanel("phones")}>Boutique et réparations</button>}</section>}
      {adult.justice?.criminalPath && <p>Statut · Vie criminelle</p>}
      {travelRestricted(adult) && <p>Bracelet électronique · {adult.justice!.restrictedUntil! - adult.week} semaine(s) avant la fin de la restriction de voyages.</p>}
      <KarmaRecord adult={adult}/>
      <PlayerConnections life={life} played={adult.playedOutings} onMessage={player ? openSms : undefined} onSocialAction={player ? openSms : undefined} onPlay={dailyActions && !adult.outing ? (id, guest, outing) => {
        const next = planSharedOuting(life, adult, id, guest, outing);
        if (next !== life) { save(next); closeAllPanels(); }
      } : undefined}/>
    </GamePanel>}
    {panel === "gifts" && event?.giftOptions && <GiftChoices key={adult.week} event={event} life={life} onChoose={index => {
      closePanel();
      choose(index);
    }} onClose={closePanel} disabled={pending}/>}
    {panel === "cards" && <CardTables life={life} guests={outingGuests(life, adult)} preferred={cardGuest}
      player={player} contacts={inbox.contacts} onClose={closePanel} saved={life.cardRound}
      onRound={(cardRound, amount = 0) => {
        const current = latestLife.current ?? life;
        if (amount < 0 && current.cash < -amount) return false;
        const state = adultState(current);
        save({ ...current, cardRound, cash: Math.round((current.cash + amount) * 100) / 100,
          adult: amount ? { ...state, spend: [...state.spend, { label: amount < 0 ? "Mise · Club de cartes" : "Gain ou restitution · Club de cartes", amount }] } : state });
        return true;
      }}/>}
    {panel === "outings" && <OutingCatalog life={life} state={adult} target={outingTarget} onClose={closePanel} onCards={guest => { setCardGuest(guest); openPanel("cards"); }} onPlan={(guest, outing) => {
      const next = planOuting(life, adult, guest, outing);
      if (next !== life) { save(next); closeAllPanels(); setBudgetMessage("Activité proposée. Ta décision de sortie apparaîtra au fil des semaines."); }
    }}/>}
    {panel === "birthdays" && <LifeBirthdays life={life} state={adult} onClose={closePanel}/>}
    {panel === "budget" && <GamePanel title="Budget du foyer" onClose={closePanel}>
      {detained && <p>Le compte est gelé pendant la détention. Les dépenses et revenus reprennent après la sortie.</p>}
      <BankPortrait life={life} state={adult}/>
      {dailyActions && !adult.banking && <button className="button outline" onClick={() => openPanel("account")}>Choisir ma banque</button>}
      <dl className="game-budget">
        <div><dt>{life.cash < 0 ? "Déficit cumulé" : "Réserve"}</dt><dd>{money(life.cash)}</dd></div>
        {long.savings && <div><dt>Épargne disponible</dt><dd>{money(savingsKinds.reduce((total, kind) => total + (long.savings?.[kind] ?? emptySavings).balance, 0) / 100)}</dd></div>}
        <div><dt>Situation</dt><dd>{onAdventure ? "Budget de la vie quotidienne suspendu" : detained ? "En prison" : retired ? "À la retraite" : adult.work.status === "working" ? life.job : "En recherche d’emploi"}</dd></div>
        {!retired && !detained && adult.work.status === "working" && <div><dt>Trajet domicile-travail</dt><dd><CommuteOverview life={life} state={adult}/></dd></div>}
        {!detained && !retired && reentryPenalty(adult) > 0 && <div><dt>Emploi</dt><dd>Réinsertion en cours</dd></div>}
        {retired && <div><dt>Pension simulée</dt><dd>{money(Math.round(life.pay * 0.7))} / mois</dd></div>}
        {!detained && !retired && adult.work.status === "working" && <div><dt>Salaire net simulé</dt><dd>{money(life.pay + skillBonus(life.skills))} / mois</dd></div>}
        {adult.career?.training && <div><dt>Formation en cours</dt><dd>{occupationById.get(adult.career.training.occupation)?.title} · {durationLabel(adult.career.training.completeWeek - adult.week)}</dd></div>}
        {adult.career?.application && <div><dt>Candidature</dt><dd>Réponse en attente</dd></div>}
        {!retired && adult.work.status === "working" && <div><dt>Congés payés</dt><dd>{Math.floor(leaveBalance(adult))} j. disponibles · {annualLeave(life.jobId)} j./an dans cet emploi</dd></div>}
        {adult.leaveThisMonth && (adult.leaveThisMonth.paid > 0 || adult.leaveThisMonth.unpaid > 0) && <div><dt>Congés pris ce mois</dt>
          <dd>{adult.leaveThisMonth.paid} j. payés · {adult.leaveThisMonth.unpaid} j. sans solde</dd></div>}
        <div><dt>Revenus acquis ce mois</dt><dd>{money(adult.wages + adult.benefits + (adult.partnerContribution ?? adult.partnerWages ?? 0) + (adult.pension ?? 0))}</dd></div>
        {long.care === "residence" ? <div><dt>Résidence</dt><dd>{money(1750)} / mois</dd></div>
          : long.home ? <div><dt>Logement</dt><dd>Propriétaire</dd></div>
          : <div><dt>{long.rental ?? (life.startsAtMotel ? starterMotel.title : "Loyer")}</dt><dd>{money(life.rent)} / mois</dd></div>}
        {long.home && <div><dt>Entretien du logement</dt><dd>{money(long.home.upkeep ?? 95)} / mois</dd></div>}
        {Boolean(long.home?.remaining) && <div><dt>Crédit immobilier</dt><dd>{long.home?.remaining} mensualités restantes · {money(long.home?.payment ?? 0)}/mois</dd></div>}
        {Boolean(long.transport?.remaining) && <div><dt>{long.transport?.lease ? "Leasing véhicule" : "Crédit véhicule"}</dt><dd>{long.transport?.remaining} mensualités restantes</dd></div>}
        {long.personalLoans?.map(loan => <div key={loan.id}><dt>Prêt de {loan.lender}</dt><dd>{loan.remaining} mensualités · {money(loan.payment)}/mois</dd></div>)}
        {Boolean(long.investments?.length) && <div><dt>Loyers attendus</dt><dd>{money(long.investments?.reduce((sum, item) => sum + (item.tenant?.rent ?? 0), 0) ?? 0)} / mois</dd></div>}
        {Boolean(long.taxes?.bills.length) && <div><dt>Impôts simulés en attente</dt><dd>{money(long.taxes?.bills.reduce((sum, bill) => sum + bill.amount, 0) ?? 0)}</dd></div>}
        {trip && <div><dt>{trip.returns === undefined ? "Vacances prévues · mois " + trip.due : "Vacances en cours"}</dt>
          <dd>{trip.name} · {trip.returns === undefined ? durationLabel(tripWeeks(trip)) + " · " + money(tripTotal(trip)) : durationLabel(vacationWeeks ?? 0) + " avant le retour"}</dd></div>}
      </dl>
      <FamilyBudget life={life} state={adult} onRequest={dailyActions ? () => {
        const next = requestFamilyAllowance(life, adult);
        if (next !== life) save(next);
      } : undefined}/>
      <p>Addiction au shopping · {long.shopping ?? 0}/100</p>
      <div className="actions">
        {dailyActions && <button className="button outline" disabled={pending} onClick={() => openPanel("review")}>Réviser mes dépenses</button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("loans")}>Emprunter à un proche</button>}
        {mealAccess && <button className="button outline" onClick={() => openPanel("meals")}>Courses et repas</button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("insurance")}>Assurances et épargne</button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("banks")}>Demander un crédit à la banque</button>}
        {dailyActions && bankingAlert && <>
          <button className="button outline" onClick={() => openPanel("savings")}>Retirer de mon épargne</button>
          <button className="button outline" onClick={() => openPanel("inventory")}>Revendre des objets</button>
          <button className="button outline" onClick={() => openPanel("vehicles")}>Gérer mon véhicule</button>
          <button className="button outline" onClick={() => openPanel("property")}>Gérer mes biens immobiliers</button>
        </>}
        {statement && <button className="button outline" onClick={() => openPanel("statement")}>Revoir le dernier bilan</button>}
      </div>
      <HouseholdBudgetPanel life={life} state={adult} onChange={dailyActions ? mode => save(changeHouseholdBudget(life, adult, mode)) : undefined}/>
      <LiveExpenseSummary life={life}/>
    </GamePanel>}
    {(panel === "insurance" || panel === "savings") && <InsuranceAndSavings key={panel} initial={panel === "savings" ? "savings" : "insurance"} life={life} state={adult} onSave={save} onClose={closePanel}/>}
    {panel === "hobbies" && <LeisurePanel life={life} state={adult} onSave={save} onClose={closePanel}/>}
    {panel === "sports" && <SportShop life={life} state={adult} onSave={save} onClose={closePanel}/>}
    {panel === "adventures" && <GamePanel title="Espace aventures" onClose={closePanel}>
      <p>Pars quand tu veux. Ton budget courant est mis en pause pendant la quête. Tes jauges évoluent à chaque étape.</p>
      <div className="game-vehicle-list">{adventureCatalog.map(quest => <article className="card" key={quest.id}>
        <LifeArt sheet="aventures" index={quest.id}/>
        <h3>{quest.title}</h3>
        <p>{quest.arrival}</p><p>Objectif · rejoindre {quest.goal} · {durationLabel(quest.weeks)}.</p>
        <div className="actions">{(["guided", "expedition"] as const).map(route => <button key={route} className="button outline" onClick={() => {
          const next = startAdventure(life, adult, quest.id, route);
          if (next !== life) { save(next); closeAllPanels(); }
        }}>{route === "guided" ? "Partir avec des provisions" : "Tenter l’expédition"}</button>)}</div>
      </article>)}</div>
    </GamePanel>}
    {panel === "banks" && <BankMarket life={life} state={adult} onClose={closePanel} onSave={changed => {
      if (changed !== life) { save(changed); closePanel(); }
    }}/>}
    {showResult && <WeekNotice title={resultEvent.title} onClose={() => { setResultWeek(undefined); setDismissedCareerResultWeek(adult.week); }}>
      {resultEvent.recruiter && <RecruiterBadge recruiter={resultEvent.recruiter}/>}
      <p>{resultEvent.story}</p>
      <div className="week-notice-actions">{resultEvent.options.map((option, index) =>
        <button key={option.label} className="button outline" onClick={() => { setResultWeek(undefined); commitChoice(index); }}>
          {resultEvent.id === "license-result" ? "Enregistrer le résultat" : option.label}
        </button>)}</div>
    </WeekNotice>}
    {panel === "needs" && <GamePanel title="Santé, sommeil, énergie et stress" onClose={closePanel}>
      <LifeArt sheet="sport" index={4} size="tile"/>
      <NeedsPanel yogaRemaining={Math.max(0, (adult.yogaUntil ?? 0) - adult.week)} focusCare={focusCare} needs={needs} week={adult.week} stress={adult.stress} locked={!dailyActions} onTravel={() => openPanel("travel")}
        onCare={action => save(careAction(life, adult, action))}/>
    </GamePanel>}
    {panel === "training" && <GamePanel title="Salle d’entraînement" onClose={closePanel}>
      <LifeArt sheet="outils" index={4}/>
      <TrainingPanel adult={adult} skills={life.skills} locked={!dailyActions} onTrain={kind => save(trainingFocus(life, adult, kind))}/>
    </GamePanel>}
    {panel === "training" && skillGuideReady && !skillGuideSeen && <WeekNotice title="Comment fonctionnent les compétences ?" onClose={() => saveSkillGuide(true)}>
      <SkillGuide/>
      <button type="button" className="button primary" onClick={() => saveSkillGuide(true)}>Compris</button>
    </WeekNotice>}
    {panel === "tools" && <GamePanel title="Outils" onClose={closePanel}>
      <div className="life-tools-grid">
        {dailyActions && <button type="button" className="button outline" onClick={() => openPanel("exploration")}>
          <MysteryPortrait/><span>{life.exploration ? "Reprendre les enquêtes" : "Explorer les enquêtes"}</span>
        </button>}
        {dailyActions && !retired && adult.work.status === "working" && <button className="button outline" onClick={() => openPanel("commute")}><LifeArt sheet="outils" index={0} size="tile"/><span>Trajet domicile-travail</span></button>}
        {dailyActions && !retired && <button className="button outline" disabled={pending} onClick={() => openPanel("career")}><LifeArt sheet="outils" index={1} size="tile"/><span>Métiers et formations</span></button>}
        {dailyActions && <button className="button outline" disabled={pending} onClick={() => openPanel("property")}><LifeArt sheet="outils" index={2} size="tile"/><span>Annonces immobilières</span></button>}
        {dailyActions && <button className="button outline" disabled={pending} onClick={() => openPanel("vehicles")}><LifeArt sheet="outils" index={3} size="tile"/><span>Véhicules, permis et CACES</span></button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("training")}><LifeArt sheet="outils" index={4} size="tile"/><span>Compétences et entraînement</span></button>}
        {adult.pet && dailyActions && <button className="button outline" onClick={() => openPanel("pet")}><LifeArt sheet="outils" index={5} size="tile"/><span>Gérer mon animal</span></button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("travel")}><LifeArt sheet="outils" index={6} size="tile"/><span>Agence de voyages</span></button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("phones")}><LifeArt sheet="outils" index={7} size="tile"/><span>Téléphones et réparations</span></button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("furniture")}><LifeArt sheet="outils" index={8} size="tile"/><span>Magasin de la maison</span></button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("clothing")}><LifeArt sheet="outils" index={9} size="tile"/><span>Boutique de vêtements</span></button>}
        {dailyActions && <button type="button" className="button outline" aria-haspopup="dialog"
          onClick={() => showOutings({ group: "all" })}><LifeArt sheet="loisirs" index={2} size="tile"/><span>Proposer une activité</span></button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("hobbies")}><LifeArt sheet="outils" index={10} size="tile"/><span>Loisirs et abonnements</span></button>}
        {dailyActions && <button className="button outline" onClick={() => openPanel("sports")}><LifeArt sheet="outils" index={11} size="tile"/><span>Boutique sportive</span></button>}
        {dailyActions && adult.week > 0 && !adult.investigation && trip?.returns === undefined && <button className="button outline" onClick={() => openPanel("adventures")}><LifeArt sheet="outils" index={12} size="tile"/><span>Espace aventures</span></button>}
        {dailyActions && canPlayMystery(adult) && <button className="button outline" onClick={() => openPanel("mystery")}><MysteryPortrait/><span>{adult.mystery?.active ? "Reprendre la mission mystère" : "Missions du contact mystère"}</span></button>}
        {mealAccess && <button className="button outline" onClick={() => openPanel("meals")}><LifeArt sheet="outils" index={13} size="tile"/><span>Courses et repas</span></button>}
        <Link className="button outline" href="/scenarios"><LifeArt sheet="outils" index={14} size="tile"/><span>Scénarios courts</span></Link>
        <Link className="button outline" href="/guide-du-jeu"><LifeArt sheet="outils" index={15} size="tile"/><span>Guide du jeu et des mini-jeux</span></Link>
      </div>
      <button type="button" className="text-button" onClick={() => { closeAllPanels(); setTourStep(0); }}>Revoir le tutoriel du jeu</button>
    </GamePanel>}
    {panel === "loans" && <GamePanel title="Emprunter à un proche" onClose={closePanel}>
      <CloseOneLoans life={life} state={adult} onBorrow={(id, amount) => {
        const next = borrowFromCloseOne(life, adult, id, amount);
        if (next === life) return;
        save(next);
        setBudgetMessage("Tu reçois " + money(amount) + ". Les remboursements apparaîtront au bilan.");
        closePanel();
      }}/>
    </GamePanel>}
    {panel === "commute" && <GamePanel title="Trajet domicile-travail" onClose={closePanel}>
      <CommutePanel life={life} state={adult} onMarket={() => openPanel("vehicles")} onSelect={mode => {
        const next = selectCommute(life, adult, mode);
        if (next === life) return;
        save(next);
        setBudgetMessage("Trajet domicile-travail mis à jour.");
        closePanel();
      }}/>
    </GamePanel>}
    {panel === "vehicles" && <GamePanel title="Véhicules, permis et CACES" onClose={closePanel}>
      <VehicleMarket life={life} state={adult} onBuy={(id, financed) => {
        const next = changeVehicle(life, adult, id, financed);
        if (next === life) return;
        save(next);
        audio.play("confirm");
        setBudgetMessage("Véhicule acheté. L’assurance et l’entretien entrent dans le budget.");
        closePanel();
      }} onExam={kind => {
        const next = startLicense(life, adult, kind);
        if (next !== life) save(next);
      }} onSell={() => {
        const next = sellVehicle(life, adult);
        if (next !== life) {
          save(next);
          setBudgetMessage("Véhicule revendu. Le montant net est inscrit dans le budget.");
        }
      }} onTransit={kind => {
        const next = selectTransit(life, adult, kind);
        if (next !== life) save(next);
      }}/>
    </GamePanel>}
    {panel === "recap" && <RecapPanel life={life} state={adult} onClose={closePanel} onReplay={sameStart}/>}
    {panel === "journal" && <GamePanel title="Journal de la partie" onClose={closePanel}>
      {rememberedChoice && <article className="card">
        <h3>Le souvenir qui refait surface</h3>
        <p><strong>{rememberedChoice.age} ans · {rememberedChoice.event}</strong></p>
        <p>{eventText(rememberedChoice.note, life)}</p>
      </article>}
      <button type="button" className="button outline" onClick={() => openPanel("recap")}>Ma rétrospective</button>
      {!last && <p>Les conséquences de tes décisions apparaîtront ici.</p>}
      {life.replay && <LifeComparison replay={life.replay}/>}
      {last && <section className="card game-feedback" aria-label="Conséquence du dernier choix">
        <p><strong>{last.week === undefined ? last.age + " ans" : calendarMonthLabel(calendar(last.week).month) + " · Semaine " + calendar(last.week).weekInMonth} · {last.event}</strong></p><p>{eventText(last.note, life)}</p>
        <p className="hint">Variation du solde · {last.change > 0 ? "+" : ""}{money(last.change)}</p>
      </section>}
      {life.journal.length > 1 && <details className="card"><summary>Journal de {life.name} · {Math.min(life.journal.length, journalLimit)} décisions récentes</summary>
        <ol className="game-journal">{life.journal.slice(0, journalLimit).map((entry, index) => <li key={index}><strong>{entry.age} ans · {entry.event}</strong><p>{eventText(entry.note, life)} Variation de la réserve · {entry.change > 0 ? "+" : ""}{money(entry.change)}.</p></li>)}</ol>
        {life.journal.length > journalLimit && <button type="button" className="button outline" onClick={() => setJournalLimit(journalLimit + 24)}>Voir les décisions précédentes</button>}
      </details>}
    </GamePanel>}
    {panel === "pet" && adult.pet && <GamePanel title="Gérer mon animal" onClose={closePanel}>
      <PetPlacementMenu pet={adult.pet} social={adult.social} onPlace={action => {
        const result = placePet(life, adult, action);
        if (!result) return;
        save(result.life);
        setBudgetMessage(result.message);
        closeAllPanels();
      }}/>
    </GamePanel>}
    {panel === "phones" && <GamePanel title="Téléphones et réparations" onClose={closePanel}>
      {long.phone?.broken && <button className="button outline" disabled={!dailyActions}
        onClick={() => save(repairPhone(life, adult))}>Réparer mon téléphone · {money(repairPrice(phoneCatalog[long.phone.model], long.phone.broken === "screen"))}</button>}
      <div className="game-vehicle-list">{phoneCatalog.map((model, id) => <article className="card" key={model[0]}>
        <LifeArt sheet="telephones" index={id}/>
        <h3>{model[0]}</h3><p>{model[1]} · {money(model[2])}</p>
        <p>Réparation · batterie {money(repairPrice(model, false))} · écran {money(repairPrice(model, true))}</p>
        <button className="button outline" disabled={!dailyActions || long.phone?.model === id && !long.phone.broken}
          onClick={() => save(buyPhone(life, adult, id))}>{long.phone ? "Remplacer mon téléphone" : "Acheter"}</button>
      </article>)}</div>
    </GamePanel>}
    {panel === "travel" && travelRestricted(adult) && <GamePanel title="Voyages suspendus" onClose={closePanel}>
      <p>Le bracelet électronique empêche le départ en vacances jusqu’à la fin de la mesure.</p>
    </GamePanel>}
    {panel === "travel" && !travelRestricted(adult) && <TravelMarket cash={life.cash} booked={trip?.name} travelling={trip?.returns !== undefined}
      onClose={closePanel} onReserve={id => {
        const next = reserveTrip(life, adult, id, when.month);
        if (next === life) return;
        save(next);
        setBudgetMessage("Séjour réservé. Tu peux confirmer le départ dans la fenêtre de la semaine.");
        closePanel();
      }}/>}
    {(panel === "furniture" || panel === "clothing" || initialInventory) && <FurnitureMarket key={panel} cash={life.cash} owned={long.furniture ?? []} loans={long.personalLoans}
      onVehicles={initialInventory && ownsVehicle(long.transport) ? () => openPanel("vehicles") : undefined}
      onRepair={dailyActions ? () => {
        const next = payWardrobeRepair(life, adult);
        if (next !== life) { audio.play("confirm"); save(next); }
      } : undefined}
      wardrobe={long} clothing={panel === "clothing"} received={initialInventory ? adult.receivedGifts : undefined}
      unread={unreadInventory} counts={inventoryCounts} onConsult={key => {
        const current = latestLife.current;
        if (!current?.unreadInventory?.includes(key)) return;
        save({ ...current, unreadInventory: current.unreadInventory.filter(item => item !== key) });
      }}
      onSellGift={dailyActions && initialInventory ? key => {
        const next = sellReceivedGift(life, adult, key);
        if (next !== life) save(next);
      } : undefined}
      initialSection={initialInventory} onShop={dailyActions && initialInventory ? () => openPanel("furniture") : undefined}
      onClothingShop={dailyActions && initialInventory ? () => openPanel("clothing") : undefined}
      onClose={closePanel} onTrade={dailyActions ? (id, mode) => {
        const next = tradeFurniture(life, adult, id, mode);
        if (next !== life) {
          audio.play("confirm");
          save(next, mode === "sell" ? undefined : equipmentKey(id));
        }
      } : undefined}/>}
    {(openAccount || panel === "account") && <ChooseBank life={life} state={adult} onChoose={id => {
      save(chooseBank(life, adult, id));
      if (panel === "account") closePanel();
    }}/>}
    {showBank && <BankMessage key={showBank} life={life} state={adult} notice={showBank}
      onRespond={action => {
        const next = resolveBankNotice(life, adult, action);
        if (next !== life) save(next);
        if (action === "review") openPanel(showBank === "investment" ? "savings" : "budget");
      }} onRescue={() => save(resolveDebtRescue(life, adult, true))}/>}
    {noticesReady && adult.ended === "debt" && !adult.banking?.endingSeen && <WeekNotice title="Fin de partie · Sans logement" mandatory>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="bank-ending-art" src="/images/pixel/fin-sans-logement.webp" alt="Un personnage avec sa valise devant la porte fermée de son logement"/>
      <p>{ending}</p><p>Solde final · {money(life.cash)}</p>
      <button className="button outline" onClick={() => save({ ...life, adult: { ...adult, banking: { bank: "tilleuls", ...adult.banking, endingSeen: true } } })}>Voir le bilan de ma partie</button>
    </WeekNotice>}
    {healthNotice && <WeekNotice title="Attention, tu dois récupérer" onClose={() => setDismissedHealthNotice(marker)}>
      <p className="hint">Santé {needs.food}/100 · Sommeil {needs.sleep}/100 · Énergie {needs.energy}/100 · Stress {adult.stress}/100</p>
      <RecoveryChoices needs={needs} week={adult.week} stress={adult.stress} zones={critical}
        onCare={action => save(careAction(life, adult, action))}/>
      {critical.includes("stress") && <button type="button" className="button outline immediate-break" disabled={!eligibleEmergencyHoliday(adult)} onClick={() => {
        const next = startEmergencyHoliday(life, adult);
        if (next !== life) save(next);
      }}>
        <span>Partir maintenant · {money(emergencyHolidayCost)}
          <small className="game-choice-hint">Une semaine{!retired && adult.work.status === "working" ? " sans solde" : ""} · −{emergencyStressRelief} stress au départ · Récupération au retour</small>
        </span>
      </button>}
      <div className="week-notice-actions"><button type="button" className="button outline" onClick={() => setDismissedHealthNotice(marker)}>Continuer quand même</button></div>
    </WeekNotice>}
    {incomingMessage && <WeekNotice key={messageKey} title={incomingMessage.channel === "SMS" ? "Nouveau SMS" : "Nouvel e-mail"}
      onOpen={audio.ready ? () => audio.play("message") : undefined} onClose={acknowledgeMessage}>
      <p><strong>{incomingMessage.sender}</strong> · {incomingMessage.subject}</p>
      <button className="button primary" onClick={acknowledgeMessage}>Lire le message</button>
    </WeekNotice>}
    {contactBirthday && <WeekNotice title={contactBirthday.title} onClose={() => setContactBirthdayWeek(adult.week)}>
      <GiftRecipientCard recipient={contactBirthday.recipient} country={life.countryCode}/>
      <div className="actions gift-alternatives">
        <button className="button primary" onClick={() => { setContactBirthdayWeek(adult.week); openPanel("gifts"); }}>Choisir un cadeau</button>
        <button className="button outline" onClick={() => setContactBirthdayWeek(adult.week)}>Revenir à la semaine</button>
      </div>
    </WeekNotice>}
    {birthdayNotice && <WeekNotice title={"Anniversaire de " + life.name} onClose={closeBirthdayNotice}>
      <p>Joyeux anniversaire, {life.name} ! Tu fêtes tes {life.age} ans.</p>
      {birthdayItems.length ? <ul className="birthday-relationships">{birthdayItems.map((gift, index) =>
        <li key={index} className="gift-preview">
          {(gift.kind === "gift" || gift.kind === "equipment") && <ReceivedGiftThumbnail kind={gift.kind} id={gift.id}/>}
          <span><strong>{giftLabel(gift)}</strong><br/>De la part de {gift.from}</span>
        </li>)}</ul> : <p>Aucun cadeau cette année.</p>}
      <button className="button primary" onClick={closeBirthdayNotice}>{birthdayItems.length && adult.birthdayReceived?.week !== adult.week
        ? "Ouvrir mes cadeaux" : "Continuer"}</button>
    </WeekNotice>}
    {tourActive && <LifeTour index={tourStep ?? 0} onNext={setTourStep} onExit={() => {
      saveTour(true);
      setTourStep(undefined);
      if (!arrival) turnHeading.current?.focus({ preventScroll: true });
    }}/>}
    {arrival && !tourActive && <LifeArrival life={life} onClose={() => {
      focusTurn.current = true;
      save({ ...life, introPending: false });
    }}/>}
    {error && <p className="game-save-error" role="status">La sauvegarde locale est indisponible sur ce navigateur.</p>}
    {statement && <MonthStatement statement={statement} open={Boolean(!coupleCelebration && (unreadStatement || replayStatement))} onReview={dailyActions ? () => openPanel("review") : undefined} onClose={() => {
      if (panel === "statement") closePanel();
      if (unreadStatement) save({ ...life, adult: { ...adult, acknowledgedMonth: statement.month } });
    }}/>}
    {panel === "meals" && <MealPlanner state={adult} target={foodBudget(life)}
      onSave={(style, months) => {
        const planned = saveFoodPlan(life, adult, style, months, foodBudget(life));
        if (planned !== life) { save(planned); closePanel(); }
      }}
      onCancelPlan={() => { save({ ...life, adult: { ...adult, foodPlan: undefined } }); closePanel(); }}
      onClose={closePanel}/>}
    {panel === "career" && <CareerCenter life={life} onClose={closePanel} onSave={(changed, message) => {
      save(changed);
      setBudgetMessage(message);
      closePanel();
    }}/>}
    {panel === "side-jobs" && event?.id === "debt" && <SideJobPanel onClose={closePanel}
      onDay={job => {
        const updated = takeDayJob(life, adult, job);
        if (updated === life) return;
        save(updated);
        setBudgetMessage(job.title + " · " + money(job.pay) + " crédités.");
        audio.play("confirm");
        closeAllPanels();
      }}
      onNight={() => { closeAllPanels(); commitChoice(2); }}
      onMystery={() => openPanel("mystery")}/>}
    {panel === "exploration" && <LifeExploration progress={life.exploration} onClose={closePanel} onSave={(exploration: Exploration) => {
      const eventId = "exploration-" + explorations[exploration.chapter].id;
      const journal = exploration.completed && !life.journal.some(entry => entry.eventId === eventId)
        ? [{ age: life.age, week: adult.week, eventId, event: explorations[exploration.chapter].title,
          note: explorations[exploration.chapter].discovery, change: 0 }, ...life.journal]
        : life.journal;
      save({ ...life, exploration, journal });
    }}/>}
    {panel === "mystery" && <MysteryBoard life={life} state={adult} onSave={updated => {
      if (!adult.mystery?.active && updated.adult?.mystery?.active) audio.setMusicTheme("mystery");
      save(updated);
    }} onClose={closePanel} onReturn={closeAllPanels}/>}
    {panel === "review" && <ExpenseReview life={life} onClose={closePanel} onSave={changed => {
      save(event?.id === "debt"
        ? { ...changed, adult: { ...adultState(changed), debtHandledWeek: adult.week } }
        : changed);
      setBudgetMessage("Dépenses mises à jour pour le prochain bilan.");
      closePanel();
    }}/>}
    {letterOption !== undefined && event?.options[letterOption]?.letterPrompt && <LifeLetterDialog
      recipient={event.options[letterOption].letterPrompt} onClose={() => setLetterOption(undefined)} onSend={text => {
        setLetterOption(undefined);
        commitChoice(letterOption, text);
      }}/>}
    {gossipOption !== undefined && event?.conversation && <ConversationPanel
      conversation={event.conversation} person={event.person} country={life.countryCode} playerSeed={life.seed} week={adult.week}
      labels={event.conversation.staged ? event.options.map(item => item.label + (item.cost ? " · " + money(item.cost) : "")) : undefined}
      onClose={() => setGossipOption(undefined)} onFinish={(index, asked) => {
        setGossipOption(undefined);
        if (event.conversation?.staged) commitChoice(index, asked ? "avis" : undefined);
        else commitChoice(gossipOption, (asked ? "avis:" : "") + index);
      }}/>}
    {gossipOption !== undefined && event?.dialogue && event.person && <GossipPanel
      dialogue={event.dialogue} person={event.person} player={life.name} country={life.countryCode} playerSeed={life.seed} week={adult.week} onClose={() => setGossipOption(undefined)}
      onFinish={input => {
        setGossipOption(undefined);
        commitChoice(gossipOption, input);
      }}/>}
    {lottery && !coupleCelebration && !unreadStatement && !replayStatement && <LotteryResultDialog {...lottery} onClose={() => commitChoice(0)}/>}
    {lotteryOption !== undefined && <LotteryDialog onClose={() => setLotteryOption(undefined)} onSave={numbers => {
      commitChoice(lotteryOption, numbers.join(","));
      setLotteryOption(undefined);
    }}/>}
    {nameDialog && <LifeNameDialog title={nameDialog.title} label={nameDialog.label} initial={nameDialog.initial}
      onCancel={() => setNameDialog(undefined)} onSave={name => {
        setNameDialog(undefined);
        nameDialog.onSave(name);
      }}/>}
    {panel === "property" && <PropertyMarket life={life} onClose={closePanel} onTenant={(id, index) => {
      const next = assignTenant(life, adult, long, id, index);
      if (next !== life) save(next);
    }} onTrade={action => {
      const next = tradeProperty(life, adult, long, action);
      if (next === life) return;
      save(next);
      if (action.kind === "let-home" || action.kind === "occupy" || action.kind === "sell-investment" || "investment" in action && action.investment) return;
      closePanel();
      setBudgetMessage(action.kind === "sell" ? "Bien vendu. Tu peux choisir un autre logement."
        : action.kind === "rent" ? "Location signée. Le nouveau loyer figure dans ton budget." : "Achat enregistré. Ton bien figure dans ta fiche personnage.");
    }}/>}
  </div>;
}

function LiveExpenseSummary({ life }: { life: Life }) {
  const { charges, posted, trip } = previewExpenses(life);
  const planned = trip ? [...charges, { label: "Vacances · à débiter au départ", amount: -tripTotal(trip) }] : charges;
  const total = [...posted, ...planned].reduce((sum, entry) => sum - entry.amount, 0);
  return <section aria-label="Résumé des dépenses du mois">
    <h3>Dépenses du mois en cours · {money(total)}</h3>
    <p className="hint">Le total réunit les dépenses déjà payées et celles estimées d’ici au prochain bilan.</p>
    <dl className="game-budget">
      {posted.map(({ label, amount }, index) => <div key={"posted-" + index}><dt>{label} · payé</dt><dd>{money(-amount)}</dd></div>)}
      {planned.map(({ label, amount }, index) => <div key={"planned-" + index}><dt>{label} · à venir</dt><dd>{money(-amount)}</dd></div>)}
    </dl>
  </section>;
}
