import { Disclaimer } from "@/components/disclaimer";
import { Questions, TOPICS } from "@/components/questions";

export default function Help() {
  return (
    <div className="tab">
      <h1>Help</h1>
      {TOPICS.map(({ title, items }) => (
        <section key={title} className="panel">
          <h2>{title}</h2>
          <Questions items={items} />
        </section>
      ))}
      <div className="small soft stack">
        <Disclaimer />
      </div>
    </div>
  );
}
