import Link from "next/link";
import { faqGroups } from "../lib/site-faq";

type Topic = (typeof faqGroups)[number]["id"];

export function SiteFaq({ topic }: { topic?: Topic }) {
  return <div className="faq-groups">
    {faqGroups.filter(group => !topic || group.id === topic).map(group => <section key={group.id} id={group.id} aria-labelledby={"faq-" + group.id}>
      <h2 id={"faq-" + group.id}>{group.title}</h2>
      {group.entries.map(entry => <details className="card faq-item" key={entry.question}>
        <summary>{entry.question}</summary>
        <p>{entry.answer}</p>
        <Link href={entry.link[1]}>{entry.link[0]}</Link>
      </details>)}
    </section>)}
  </div>;
}
