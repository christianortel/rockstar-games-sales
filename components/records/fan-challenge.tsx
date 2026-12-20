"use client";

import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, RotateCcw, Star, X } from "lucide-react";
import { launchRecords, type LaunchRecord } from "@/data/normalized/launch-records";
import "./challenge.css";

function record(game: string, metric: LaunchRecord["metric"], period: LaunchRecord["window"], market = "Worldwide") {
  return launchRecords.find(r => r.gameId === game && r.metric === metric && r.window === period && r.territory === market)!;
}

const questions = [
  {
    prompt: "How fast did Red Dead Redemption 2 beat the original’s eight years of shipments?",
    options: ["8 hours", "8 days", "8 weeks"], answer: 1,
    source: record("red_dead_redemption_2", "shipped", "early_report")
  },
  {
    prompt: "Which game sold half a million copies in the UK on day one, on PS2 alone?",
    options: ["San Andreas", "GTA IV", "GTA V"], answer: 0,
    source: record("san_andreas", "sold_through", "day_one", "United Kingdom")
  },
  {
    prompt: "By May 31, 2008, over 11 million copies of GTA IV had shipped. How many had players bought?",
    options: ["About 3.6M", "About 6M", "About 8.5M"], answer: 2,
    source: record("gta_iv", "sold_through", "early_report")
  },
  {
    prompt: "Which game sold 11.21 million copies worldwide in its first 24 hours?",
    options: ["GTA IV", "GTA V", "Max Payne 3"], answer: 1,
    source: record("gta_v", "sold_through", "day_one")
  },
  {
    prompt: "GTA VI sold over a million copies in Spain in its debut week. Roughly how many came in a box?",
    options: ["323,000", "565,000", "808,000"], answer: 0,
    source: record("gta_vi", "sold_through", "early_report", "Spain")
  }
];

export function FanChallenge() {
  const [round, setRound] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const item = questions[round];
  const picked = picks[round];
  const revealed = picked !== undefined;
  const last = round === questions.length - 1;
  const score = picks.filter((answer,i) => questions[i].answer === answer).length;
  return <section className="rs-panel challenge" id="challenge" aria-labelledby="challenge-heading">
    <div className="challenge-caption">
      <span className="rs-label">Rockstar trivia</span>
      <h2 id="challenge-heading" className="rs-title">Five-star challenge</h2>
      <div className="challenge-score" role="img" aria-label={score + " stars earned"}>
        {questions.map((_,i) => <Star key={i} size={22} strokeWidth={1.6} fill={i < score ? "currentColor" : "none"}/>)}
      </div>
    </div>
    <div aria-live="polite">
      <span className="text-sm text-zinc-400">Question {round+1} of {questions.length}</span>
      <h3 className="mt-2 text-xl font-semibold leading-snug">{item.prompt}</h3>
      <div className="challenge-options">
        {item.options.map((option,i) => <button key={option} type="button" disabled={revealed}
          data-result={revealed ? i === item.answer ? "right" : i === picked ? "wrong" : undefined : undefined}
          onClick={() => setPicks([...picks,i])}>
          {revealed && (i === item.answer ? <Check size={18}/> : i === picked && <X size={18}/>)}{option}
        </button>)}
      </div>
      {revealed && <>
        <p className="text-sm leading-6 text-zinc-300"><strong className="text-white">{picked === item.answer ? "Correct. " : "The answer is " + item.options[item.answer] + ". "}</strong>{item.source.note}</p>
        <div className="rs-actions mt-4 justify-between">
          <a className="rs-link" href={item.source.sourceUrl} target="_blank" rel="noreferrer">Check the source <ArrowUpRight size={16}/></a>
          {last && <strong>Final score {score}/{questions.length}</strong>}
          <button className="rs-btn" onClick={() => {
            if (last) { setPicks([]); setRound(0); } else setRound(round+1);
          }}>{last ? <>Play again <RotateCcw size={17}/></> : <>Next question <ArrowRight size={17}/></>}</button>
        </div>
      </>}
    </div>
  </section>;
}
