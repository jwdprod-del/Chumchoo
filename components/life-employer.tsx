import { LifeArt } from "./life-art";
import { employerFor, type recruiterFor } from "../lib/life-employers";

export function EmployerBadge({ occupation }: { occupation: string }) {
  const employer = employerFor(occupation);
  if (!employer) return null;
  return <span className="game-employer">
    {employer.logo === 16
      ? <span aria-hidden="true" className="life-art life-art-tile civic-logo"/>
      : <LifeArt sheet="employeurs" index={employer.logo} size="tile"/>}
    <span>{employer.name}</span>
  </span>;
}

export function RecruiterBadge({ recruiter }: { recruiter: NonNullable<ReturnType<typeof recruiterFor>> }) {
  return <div className="game-recruiter">
    <LifeArt sheet="recruteurs" index={recruiter.portrait} size="tile"/>
    <div><strong>{recruiter.employer.name}</strong><small>Équipe de recrutement</small></div>
  </div>;
}
